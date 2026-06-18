import test from 'node:test';
import assert from 'node:assert/strict';

import {
  getActiveBackend,
  BACKENDS,
  normalizeSize,
  resolveOutputPath,
} from '../scripts/lib.mjs';

test('getActiveBackend returns openai by default', () => {
  const backend = getActiveBackend();
  assert.equal(backend.name, 'OpenAI GPT Image 2');
});

test('BACKENDS.openai has required methods', () => {
  const backend = BACKENDS.openai;
  const imgReq = backend.buildImageRequest({ prompt: 'test', size: '1024x1024', quality: 'high' });
  assert.equal(imgReq.model, 'gpt-image-2');
  assert.equal(imgReq.prompt, 'test');
  assert.equal(imgReq.n, 1);
  assert.equal(imgReq.size, '1024x1024');
  assert.equal(imgReq.output_format, 'b64_json');

  const textReq = backend.buildTextRequest({ systemPrompt: 'sys', userText: 'hello' });
  assert.equal(textReq.model, 'gpt-4o');
  assert.equal(textReq.messages[0].content, 'sys');
  assert.equal(textReq.messages[1].content, 'hello');
});

test('BACKENDS.openai.extractImagePayload reads b64_json', () => {
  const found = BACKENDS.openai.extractImagePayload({
    data: [{ b64_json: 'abc123==' }],
  });
  assert.deepEqual(found, { kind: 'b64', payload: 'abc123==' });

  const notFound = BACKENDS.openai.extractImagePayload({});
  assert.equal(notFound, null);
});

test('BACKENDS.seedance has required methods', () => {
  const backend = BACKENDS.seedance;
  const imgReq = backend.buildImageRequest({ prompt: 'test', size: '1024x1024' });
  assert.equal(imgReq.model, 'seedance-2.0');
  assert.equal(imgReq.prompt, 'test');
});

test('normalizeSize clamps tiny images to the minimum', () => {
  assert.deepEqual(normalizeSize('256x256'), {
    size: '1024x1024',
    changed: true,
    original: '256x256',
  });
});

test('resolveOutputPath keeps generated artifacts in output by default', () => {
  assert.equal(resolveOutputPath('sales-flow.png'), 'output/sales-flow.png');
  assert.equal(resolveOutputPath('./sales-flow.svg'), 'output/sales-flow.svg');
  assert.equal(resolveOutputPath('output/funnel.png'), 'output/funnel.png');
  assert.equal(resolveOutputPath('reports/funnel.png'), 'reports/funnel.png');
  assert.equal(resolveOutputPath('/tmp/funnel.png'), '/tmp/funnel.png');
});

test('resolveOutputPath creates a deterministic auto path when output is omitted', () => {
  const resolved = resolveOutputPath('', { defaultBase: 'stage-gate', now: new Date('2026-06-04T04:05:06Z') });
  assert.equal(resolved, 'output/stage-gate-20260604-040506.png');
});
