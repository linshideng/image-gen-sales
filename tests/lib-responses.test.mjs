import test from 'node:test';
import assert from 'node:assert/strict';

import {
  RESPONSES_MODEL,
  buildResponsesImageRequest,
  extractResponsesImagePayload,
  normalizeSize,
  resolveOutputPath,
} from '../scripts/lib.mjs';

test('buildResponsesImageRequest creates a gpt-5.5 image_generation payload', () => {
  const payload = buildResponsesImageRequest({
    prompt: 'Make a clean editorial cover',
    size: '1824x1024',
    quality: 'high',
  });

  assert.equal(RESPONSES_MODEL, 'gpt-5.5');
  assert.deepEqual(payload, {
    model: 'gpt-5.5',
    reasoning: { effort: 'high' },
    input: [
      {
        role: 'user',
        content: [
          { type: 'input_text', text: 'Make a clean editorial cover' },
        ],
      },
    ],
    tools: [
      {
        type: 'image_generation',
        action: 'generate',
        quality: 'high',
        size: '1824x1024',
      },
    ],
  });
});

test('extractResponsesImagePayload reads image_generation_call result', () => {
  const found = extractResponsesImagePayload({
    output: [
      { type: 'message', content: [{ type: 'output_text', text: 'done' }] },
      { type: 'image_generation_call', result: 'abc123==' },
    ],
  });

  assert.deepEqual(found, { kind: 'b64', payload: 'abc123==' });
});

test('normalizeSize clamps tiny images to the proxy image_generation minimum', () => {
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
