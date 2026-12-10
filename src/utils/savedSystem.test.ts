import test from 'node:test';
import assert from 'node:assert/strict';
import type { BundleConfig, SavedSystem } from '../../shared/types.js';
import {
  getDefaultActiveVariants,
  parseSavedSystem,
  resolveSavedSystem,
  restoreActiveVariants,
} from './savedSystem.js';

const config = {
  products: [
    {
      id: 'cam',
      variants: [
        { id: 'white', label: 'White' },
        { id: 'black', label: 'Black' },
      ],
    },
    { id: 'doorbell' },
  ],
} as unknown as BundleConfig;

function system(savedAt: string, quantities: Record<string, number>): SavedSystem {
  return { version: 1, savedAt, quantities, activeVariants: {} };
}

test('parseSavedSystem rejects malformed input', () => {
  assert.equal(parseSavedSystem(null), null);
  assert.equal(parseSavedSystem('nope'), null);
  assert.equal(parseSavedSystem([]), null);
  assert.equal(parseSavedSystem({ quantities: [] }), null);
});

test('parseSavedSystem keeps only positive integer quantities and string variants', () => {
  const parsed = parseSavedSystem({
    savedAt: '2026-01-01T00:00:00.000Z',
    quantities: { a: 2, b: 0, c: -1, d: 1.5, e: '3' },
    activeVariants: { cam: 'black', bad: 5 },
  });
  assert.deepEqual(parsed, {
    version: 1,
    savedAt: '2026-01-01T00:00:00.000Z',
    quantities: { a: 2 },
    activeVariants: { cam: 'black' },
  });
});

test('parseSavedSystem treats a missing timestamp as the oldest possible save', () => {
  const parsed = parseSavedSystem({ quantities: { a: 1 } });
  assert.equal(parsed?.savedAt, new Date(0).toISOString());
});

test('resolveSavedSystem picks the newer save; a stale backend never overrides local', () => {
  const olderRemote = system('2026-01-01T00:00:00.000Z', { old: 1 });
  const newerLocal = system('2026-01-02T00:00:00.000Z', { new: 1 });
  assert.equal(resolveSavedSystem(newerLocal, olderRemote), newerLocal);

  const newerRemote = system('2026-01-03T00:00:00.000Z', { remote: 1 });
  assert.equal(resolveSavedSystem(newerLocal, newerRemote), newerRemote);

  assert.equal(resolveSavedSystem(null, olderRemote), olderRemote);
  assert.equal(resolveSavedSystem(newerLocal, null), newerLocal);
  assert.equal(resolveSavedSystem(null, null), null);
});

test('resolveSavedSystem prefers local on a timestamp tie', () => {
  const local = system('2026-01-01T00:00:00.000Z', { local: 1 });
  const remote = system('2026-01-01T00:00:00.000Z', { remote: 1 });
  assert.equal(resolveSavedSystem(local, remote), local);
});

test('active variants restore valid saved choices and fall back to defaults', () => {
  assert.deepEqual(getDefaultActiveVariants(config), { cam: 'white' });
  assert.deepEqual(restoreActiveVariants(config, { cam: 'black' }), { cam: 'black' });
  assert.deepEqual(restoreActiveVariants(config, { cam: 'purple', ghost: 'x' }), { cam: 'white' });
  assert.deepEqual(restoreActiveVariants(config, undefined), { cam: 'white' });
});
