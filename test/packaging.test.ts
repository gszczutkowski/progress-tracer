import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Registry, initialSnapshot, applyDelta, validateSnapshot } from '../src/index.ts';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'));

test('package metadata is publishable and matches the lockfile', () => {
  assert.equal(pkg.name, '@gszczutkowski/progress-tracker');
  assert.notEqual(pkg.private, true);
  assert.equal(pkg.publishConfig.registry, 'https://npm.pkg.github.com');
  assert.deepEqual(pkg.files, ['dist']);
  assert.equal(pkg.exports['.'].default, './dist/index.js');
  assert.equal(pkg.exports['.'].types, './dist/index.d.ts');
  assert.equal(lock.name, pkg.name);
  assert.equal(lock.packages[''].name, pkg.name);
  assert.equal(lock.version, pkg.version);
  assert.equal(lock.packages[''].version, pkg.version);
});

test('public entry point exposes the core API', () => {
  for (const entry of [Registry, initialSnapshot, applyDelta, validateSnapshot]) {
    assert.equal(typeof entry, 'function');
  }
});
