import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { initialSnapshot, RevisionConflict } from '../src/model.ts';
import { InvalidRegistry, Registry, RegistryLocked, UnsafeRegistryPath } from '../src/repository.ts';
import { feature, packet, seed, stage } from './fixture.ts';

async function project(t: TestContext) {
  const root = await fs.mkdtemp(join(process.cwd(), '.progress-test-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const dir = join(root, '.pi', 'progress');
  return { root, dir, file: join(dir, 'state.json'), lock: join(dir, 'state.lock'), registry: new Registry(root) };
}

test('approved storage seed is explicit and never overwrites a registry', async t => {
  const { registry, root } = await project(t);
  await assert.rejects(registry.read(), { code: 'ENOENT' });
  await assert.rejects(registry.update(packet(0, [stage('in_progress')])), { code: 'ENOENT' });
  assert.deepEqual(await fs.readdir(root), []);
  assert.equal((await registry.create(seed(feature()))).revision, 0);
  await assert.rejects(registry.create(seed(feature('other'))), /already exists/);
  assert.equal((await registry.read()).items[0]?.id, 'F');
});

test('revision conflict and invalid full delta leave the file byte-identical', async t => {
  const { registry, file, dir } = await project(t);
  await registry.create(seed(feature(), feature('G')));
  await registry.update(packet(0, [stage('in_progress')]));
  const original = await fs.readFile(file);
  await assert.rejects(registry.update(packet(0, [stage('in_progress', 'G')], 'late')), RevisionConflict);
  await assert.rejects(registry.update(packet(1, [stage('in_progress', 'G'),
    { op: 'update', id: 'F', dependsOn: ['not-found'] }])), /missing ID/);
  assert.deepEqual(await fs.readFile(file), original);
  assert.deepEqual(await fs.readdir(dir), ['state.json']);
});

test('overlapping writers cannot commit on the same revision; readers see the previous snapshot during the write', async t => {
  const { registry, root } = await project(t);
  await registry.create(seed(feature(), feature('G')));
  const rename = fs.rename;
  const reachedRename = Promise.withResolvers<void>();
  const resume = Promise.withResolvers<void>();
  t.mock.method(fs, 'rename', async (from: string, to: string) => {
    reachedRename.resolve();
    await resume.promise;
    await rename(from, to);
  });
  const first = registry.update(packet(0, [stage('in_progress')], 'first'));
  const second = packet(0, [stage('in_progress', 'G')], 'second');
  const other = new Registry(root);
  try {
    await Promise.race([reachedRename.promise, first.then(() => assert.fail('write finished before rename barrier'))]);
    await assert.rejects(other.update(second), RegistryLocked);
    assert.equal((await other.read()).revision, 0);
  } finally {
    resume.resolve();
    assert.deepEqual(await first, { revision: 1, changedIds: ['F'] });
  }
  await assert.rejects(other.update(second), RevisionConflict);
  assert.deepEqual((await other.read()).items.map(i => i.status), ['in_progress', 'planned']);
});

for (const swaps of [1, 2]) for (const linked of [false, true]) test(`read retries ${swaps} replacements; hardlink=${linked}`, async t => {
  const { registry, file, dir } = await project(t);
  await registry.create(seed(feature()));
  const replacement = join(dir, 'replacement.json');
  const intermediate = join(dir, 'intermediate.json');
  if (swaps === 2) await fs.writeFile(intermediate, JSON.stringify(initialSnapshot(seed(feature('H')))));
  await fs.writeFile(replacement, JSON.stringify(initialSnapshot(seed(feature('G')))));
  if (linked) await fs.link(replacement, join(dir, 'extra-link.json'));
  const open = fs.open;
  let replaced = false;
  let oldHandleClosed = false;
  t.mock.method(fs, 'open', async (...args: Parameters<typeof fs.open>) => {
    if (args[0] === file && !replaced && swaps === 2) await fs.rename(intermediate, file);
    const handle = await open(...args);
    if (args[0] === file && !replaced) {
      replaced = true;
      const stat = handle.stat.bind(handle);
      const close = handle.close.bind(handle);
      let released = false;
      t.mock.method(handle, 'close', async () => { oldHandleClosed = true; if (!released) await close(); });
      t.mock.method(handle, 'stat', async () => {
        const old = await stat({ bigint: true });
        // Windows forbids replacing an open file; release it to simulate POSIX's unlinked handle.
        if (process.platform === 'win32') { await close(); released = true; }
        await fs.rename(replacement, file);
        return Object.assign(Object.create(Object.getPrototypeOf(old)), old, { nlink: 0n });
      });
    }
    return handle;
  });
  if (linked) await assert.rejects(registry.read(), UnsafeRegistryPath);
  else assert.equal((await registry.read()).items[0]?.id, 'G');
  assert.ok(oldHandleClosed);
});

test('exact replay returns the original receipt without rewriting; reused ID with different payload is rejected', async t => {
  const { registry, file } = await project(t);
  await registry.create(seed(feature(), feature('G')));
  const p = packet(0, [stage('in_progress')]);
  const receipt = await registry.update(p);
  await registry.update(packet(1, [stage('in_progress', 'G')]));
  const original = await fs.readFile(file);
  const rename = t.mock.method(fs, 'rename');
  assert.deepEqual(await registry.update({ summary: p.summary, changes: p.changes, origin: p.origin,
    expectedRevision: p.expectedRevision, id: p.id }), receipt);
  await assert.rejects(registry.update({ ...p, summary: 'Different content' }), /reused with a different payload/);
  assert.equal(rename.mock.callCount(), 0);
  assert.deepEqual(await fs.readFile(file), original);
  assert.equal((await registry.read()).history.length, 2);
});

for (const [label, raw] of [
  ['malformed JSON', '{"revision":'],
  ['unsupported schema', '{"schemaVersion":2}'],
  ['malformed UTF-8', Buffer.from([0x22, 0xc3, 0x22])],
] as const) test(`${label} is rejected, not reset or overwritten`, async t => {
  const { registry, file, dir } = await project(t);
  await registry.create(seed(feature()));
  await fs.writeFile(file, raw);
  const original = await fs.readFile(file);
  await assert.rejects(registry.read(), InvalidRegistry);
  await assert.rejects(registry.update(packet(0, [stage('in_progress')])), InvalidRegistry);
  await assert.rejects(registry.create(seed(feature())), /already exists/);
  assert.deepEqual(await fs.readFile(file), original);
  assert.deepEqual(await fs.readdir(dir), ['state.json']);
});

test('interruption before rename preserves the original and cleans only its own temporary file', async t => {
  const { registry, file, dir } = await project(t);
  await registry.create(seed(feature()));
  const original = await fs.readFile(file);
  const unrelated = join(dir, 'state.json.unrelated.tmp');
  await fs.writeFile(unrelated, 'do not clean');
  t.mock.method(fs, 'rename', async (from: string, to: string) => {
    assert.equal(to, file);
    assert.match(from, /^.*state\.json\.[a-f0-9-]+\.tmp$/u);
    assert.equal(JSON.parse(await fs.readFile(from, 'utf8')).revision, 1);
    throw new Error('injected interruption before rename');
  });
  await assert.rejects(registry.update(packet(0, [stage('in_progress')])), /injected interruption/);
  assert.deepEqual(await fs.readFile(file), original);
  assert.equal(await fs.readFile(unrelated, 'utf8'), 'do not clean');
  assert.deepEqual((await fs.readdir(dir)).sort(), ['state.json', 'state.json.unrelated.tmp']);
});

test('a retained old lock is never reclaimed by time, even with no recognizable owner metadata', async t => {
  const { registry, file, lock, dir } = await project(t);
  await registry.create(seed(feature()));
  const original = await fs.readFile(file);
  await fs.writeFile(lock, 'partial metadata from interrupted writer');
  const old = new Date('2001-01-01T00:00:00Z');
  await fs.utimes(lock, old, old);
  const prior = await fs.stat(lock);
  await assert.rejects(registry.update(packet(0, [stage('in_progress')])), RegistryLocked);
  await assert.rejects(registry.create(seed(feature())), RegistryLocked);
  assert.equal((await registry.read()).revision, 0);
  assert.equal(await fs.readFile(lock, 'utf8'), 'partial metadata from interrupted writer');
  assert.equal((await fs.stat(lock)).mtimeMs, prior.mtimeMs);
  assert.deepEqual(await fs.readFile(file), original);
  assert.deepEqual((await fs.readdir(dir)).sort(), ['state.json', 'state.lock']);
});

for (const component of ['.pi', 'progress'] as const) test(`refuses an escaped registry through ${component}`, async t => {
  const { root, registry } = await project(t);
  const outside = await project(t);
  await outside.registry.create(seed(feature('external')));
  if (component === 'progress') await fs.mkdir(join(root, '.pi'));
  const suffix = component === '.pi' ? ['.pi'] : ['.pi', 'progress'];
  await fs.symlink(join(outside.root, ...suffix), join(root, ...suffix), 'junction');
  await assert.rejects(registry.read(), UnsafeRegistryPath);
  await assert.rejects(registry.create(seed(feature())), UnsafeRegistryPath);
  await assert.rejects(registry.update(packet(0, [stage('in_progress', 'external')])), UnsafeRegistryPath);
  assert.equal((await outside.registry.read()).revision, 0);
});

test('refuses to read or replace a linked state file', async t => {
  const local = await project(t);
  const outside = await project(t);
  await outside.registry.create(seed(feature()));
  await fs.mkdir(local.dir, { recursive: true });
  await fs.link(outside.file, local.file);
  await assert.rejects(local.registry.read(), UnsafeRegistryPath);
  await assert.rejects(local.registry.update(packet(0, [stage('in_progress')])), UnsafeRegistryPath);
  await fs.unlink(local.file);
  assert.equal((await outside.registry.read()).revision, 0);
});
