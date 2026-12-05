import { randomUUID } from 'node:crypto';
import { constants } from 'node:fs';
import type { BigIntStats } from 'node:fs';
import fs from 'node:fs/promises';
import type { FileHandle } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { applyDelta, initialSnapshot, validateSnapshot } from './model.ts';
import type { Receipt, Snapshot, TrustedUpdate } from './model.ts';

export class RegistryLocked extends Error {}
export class UnsafeRegistryPath extends Error {}
export class InvalidRegistry extends Error {}

function hasCode(error: unknown, code: string): boolean {
  return error instanceof Error && 'code' in error && error.code === code;
}

async function statIfPresent(path: string): Promise<BigIntStats | undefined> {
  try { return await fs.lstat(path, { bigint: true }); } catch (error) {
    if (!hasCode(error, 'ENOENT')) throw error;
  }
}

function regular(path: string, stat: BigIntStats): void {
  if (!stat.isFile() || stat.nlink !== 1n) throw new UnsafeRegistryPath(`not a single-link regular file: ${path}`);
}

function sameFile(a: BigIntStats, b: BigIntStats): boolean {
  return a.dev === b.dev && a.ino === b.ino;
}

async function readFile(path: string): Promise<Buffer> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const expected = await fs.lstat(path, { bigint: true });
    regular(path, expected);
    const handle = await fs.open(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
    try {
      const actual = await handle.stat({ bigint: true });
      if (actual.isFile() && actual.nlink === 0n) {
        // POSIX rename can unlink the old snapshot after open but before fstat.
        const current = await fs.lstat(path, { bigint: true });
        regular(path, current);
        if (!sameFile(actual, current)) continue;
      }
      regular(path, actual);
      if (!sameFile(actual, expected)) {
        const current = await fs.lstat(path, { bigint: true });
        regular(path, current);
        if (!sameFile(actual, current)) continue;
      }
      return await handle.readFile();
    } finally {
      await handle.close();
    }
  }
  throw new UnsafeRegistryPath(`file repeatedly changed during open: ${path}`);
}

async function readRegistry(path: string): Promise<Snapshot> {
  const raw = await readFile(path);
  try {
    return validateSnapshot(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(raw)));
  } catch (error) {
    throw new InvalidRegistry(`invalid registry: ${path}: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error });
  }
}

async function removeOwned(path: string, owner: BigIntStats): Promise<void> {
  const current = await fs.lstat(path, { bigint: true });
  regular(path, current);
  if (!sameFile(current, owner)) throw new UnsafeRegistryPath(`refusing to remove a replaced file: ${path}`);
  await fs.unlink(path);
}

async function atomicallyWrite(statePath: string, state: Snapshot): Promise<void> {
  const tmp = `${statePath}.${randomUUID()}.tmp`;
  const handle = await fs.open(tmp, 'wx', 0o600);
  let owner: BigIntStats | undefined;
  let renamed = false;
  try {
    try {
      owner = await handle.stat({ bigint: true });
      await handle.writeFile(`${JSON.stringify(state, null, 2)}\n`, 'utf8');
      await handle.sync();
    } finally {
      await handle.close();
    }
    const current = await statIfPresent(statePath);
    if (current) regular(statePath, current);
    await fs.rename(tmp, statePath);
    renamed = true;
  } finally {
    if (owner && !renamed) await removeOwned(tmp, owner);
  }
}

export class Registry {
  readonly #project: string;

  constructor(projectDirectory: string) {
    this.#project = resolve(projectDirectory);
  }

  async #directory(create = false): Promise<string> {
    const project = await fs.lstat(this.#project);
    if (!project.isDirectory() || project.isSymbolicLink()) throw new UnsafeRegistryPath('project must be a real directory');
    let path = await fs.realpath(this.#project);
    for (const component of ['.pi', 'progress']) {
      path = join(path, component);
      if (create && !await statIfPresent(path)) {
        try { await fs.mkdir(path, { mode: 0o700 }); } catch (error) {
          if (!hasCode(error, 'EEXIST')) throw error;
        }
      }
      const stat = await fs.lstat(path);
      if (!stat.isDirectory() || stat.isSymbolicLink() || relative(path, await fs.realpath(path)) !== '') {
        throw new UnsafeRegistryPath(`not a real project directory: ${path}`);
      }
    }
    return path;
  }

  async #locked<T>(dir: string, action: () => Promise<T>): Promise<T> {
    const lockPath = join(dir, 'state.lock');
    let lock: FileHandle;
    try { lock = await fs.open(lockPath, 'wx', 0o600); } catch (error) {
      if (!await statIfPresent(lockPath) && !hasCode(error, 'EEXIST')) throw error;
      throw new RegistryLocked(`registry locked at ${lockPath}; retry after the writer exits, or use offline recovery`);
    }
    let owner: BigIntStats | undefined;
    try {
      owner = await lock.stat({ bigint: true });
      await lock.writeFile(`${JSON.stringify({ pid: process.pid, token: randomUUID() })}\n`);
      return await action();
    } finally {
      await lock.close();
      if (owner) await removeOwned(lockPath, owner);
    }
  }

  async read(): Promise<Snapshot> {
    const dir = await this.#directory();
    return readRegistry(join(dir, 'state.json'));
  }

  // Storage bootstrap for an already-approved seed, not documentation discovery or initialization UX.
  async create(seed: unknown): Promise<Snapshot> {
    const state = initialSnapshot(seed);
    const dir = await this.#directory(true);
    const path = join(dir, 'state.json');
    return this.#locked(dir, async () => {
      if (await statIfPresent(path)) throw new Error(`registry already exists: ${path}`);
      await atomicallyWrite(path, state);
      return state;
    });
  }

  async update(delta: unknown, trusted: TrustedUpdate = {}): Promise<Receipt> {
    const dir = await this.#directory();
    const path = join(dir, 'state.json');
    return this.#locked(dir, async () => {
      const result = applyDelta(await readRegistry(path), delta, trusted);
      if (!result.replay) await atomicallyWrite(path, result.state);
      return result.receipt;
    });
  }
}
