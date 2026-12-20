// A result over 12 MB is stored gzipped (a terrain coverage map with its
// grids), and S3 serves it with Content-Encoding: gzip. The client's own
// fetch must decode it: this serves one from a real local server, so it is
// the runtime's decoding that is tested, not a scripted response.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { gzipSync } from 'node:zlib';
import { RftoolsApi } from '../src/api.ts';

test('a gzip-encoded result is read as JSON', async () => {
  const payload = { mode: 'coverage', summary: { coveredShare_pct: 79.785 }, heavy: ['coverage.receivedPower.data'] };
  const body = gzipSync(JSON.stringify(payload));
  const server = createServer((_req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Encoding': 'gzip', 'Content-Length': body.length });
    res.end(body);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const { port } = server.address();
    const api = new RftoolsApi({ baseUrl: 'https://api.test/py' });
    assert.deepEqual(await api.fetchResult(`http://127.0.0.1:${port}/result.json`), payload);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
