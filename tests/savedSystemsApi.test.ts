import assert from 'node:assert/strict';
import { once } from 'node:events';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import express from 'express';

test('saved-system API persists concurrent and retried saves', async (t) => {
  const repoDir = process.cwd();
  const tempRoot = await fs.realpath(os.tmpdir());
  const tempDir = await fs.mkdtemp(path.join(tempRoot, 'bundle-save-test-'));
  const dataDir = path.join(tempDir, 'server', 'data');
  const app = express();
  app.use(express.json());
  const server = app.listen(0, '127.0.0.1');

  t.after(async () => {
    try {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
      });
    } finally {
      const resolvedDir = await fs.realpath(tempDir);
      assert.equal(path.dirname(resolvedDir), tempRoot);
      assert.ok(path.basename(resolvedDir).startsWith('bundle-save-test-'));
      await fs.rm(resolvedDir, { recursive: true, force: true });
    }
  });

  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const baseUrl = `http://127.0.0.1:${address.port}/api/saved-systems`;

  await fs.mkdir(dataDir, { recursive: true });
  await fs.copyFile(
    path.join(repoDir, 'server', 'data', 'bundleData.json'),
    path.join(dataDir, 'bundleData.json')
  );
  // The router resolves its data directory when it loads.
  process.chdir(tempDir);
  try {
    const { bundleRouter } = await import('../server/routes/bundle.js');
    app.use('/api', bundleRouter);
  } finally {
    process.chdir(repoDir);
  }

  function put(id: string, quantities: Record<string, number>, savedAt?: string) {
    return fetch(`${baseUrl}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantities, savedAt }),
    });
  }

  await t.test('concurrent saves remain retrievable and cap plan quantities', async () => {
    const ids = Array.from({ length: 6 }, (_, index) => `session-${index}`);
    const writes = await Promise.all(ids.map(async (id, index) => {
      const response = await put(id, { 'cam-unlimited': 2, 'wyze-cam-v4:white': index + 1 });
      await response.json();
      return response.status;
    }));
    assert.deepEqual(writes, ids.map(() => 200));

    await Promise.all(ids.map(async (id, index) => {
      const response = await fetch(`${baseUrl}/${id}`);
      assert.equal(response.status, 200);
      const saved = await response.json();
      assert.deepEqual(saved.quantities, { 'cam-unlimited': 1, 'wyze-cam-v4:white': index + 1 });
    }));
  });

  await t.test('a delayed older save returns the newer stored record', async () => {
    const sessionId = 'same-session';
    const latest = await put(sessionId, { 'wyze-cam-v4:white': 3 }, '2026-01-02T00:00:00Z');
    assert.equal(latest.status, 200);
    const latestRecord = await latest.json();

    const older = await put(sessionId, { 'wyze-cam-v4:white': 1 }, '2026-01-01T00:00:00Z');
    assert.equal(older.status, 200);
    assert.deepEqual(await older.json(), latestRecord);

    const stored = await fetch(`${baseUrl}/${sessionId}`);
    assert.deepEqual(await stored.json(), latestRecord);
  });

  await t.test('a failed replacement cleans up the temporary file and allows a retry', async (t) => {
    const errorLog = t.mock.method(console, 'error', () => {});
    const rename = t.mock.method(fs, 'rename', async () => {
      throw new Error('Simulated rename failure');
    });
    try {
      const response = await put('retry-session', { 'cam-unlimited': 1 });
      assert.equal(response.status, 500);
      await response.json();
      assert.ok(!((await fs.readdir(dataDir)).some((name) => name.endsWith('.tmp'))));
      assert.equal(errorLog.mock.callCount(), 1);
    } finally {
      rename.mock.restore();
    }

    const retry = await put('retry-session', { 'cam-unlimited': 1 });
    assert.equal(retry.status, 200);
    const retryRecord = await retry.json();
    const stored = await fetch(`${baseUrl}/retry-session`);
    assert.deepEqual(await stored.json(), retryRecord);
  });
});
