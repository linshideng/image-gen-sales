import test from 'node:test';
import assert from 'node:assert/strict';

import { getHtmlSystemPrompt } from '../scripts/html-templates.mjs';

const SALES_HTML_SCENES = [
  ['sales-funnel', /funnel layers|conversion|loss reason/i],
  ['geo-battle-map', /trade-area|heat map|BD coverage|priority/i],
  ['stage-gate', /entry criteria|exit criteria|decision gates/i],
  ['account-plan', /account plan|decision makers|influence map/i],
  ['customer-journey', /customer journey|touchpoint|decision blocker/i],
  ['segmentation', /segmentation matrix|quadrant|resource level/i],
  ['strategy-house', /strategy house|strategic pillars|foundation/i],
  ['business-process', /business process|swimlanes|feedback loop/i],
  ['fishbone', /fishbone|major bones|validation signals/i],
  ['business-dashboard', /KPI summary cards|recommendations\/actions/i],
  ['metrics-dag', /metrics DAG|causal arrows|driver metrics/i],
  ['merchant-negotiation', /negotiation|objection|concession|closing path/i],
  ['profit-model', /profit model|margin|subsidy|break-even/i],
  ['pricing-analysis', /pricing analysis|package ladder|price anchor/i],
  ['sales-proposal', /sales proposal|merchant value|proof points|next step/i],
];

test('HTML fallback has sales-specific templates for every sales operating scene', () => {
  for (const [scene, expectedPattern] of SALES_HTML_SCENES) {
    const prompt = getHtmlSystemPrompt(scene, 1536, 1024, 'consulting');

    assert.match(prompt, expectedPattern, `${scene} should include scene-specific layout rules`);
    assert.doesNotMatch(
      prompt,
      /visually appealing informational graphic/i,
      `${scene} should not fall back to the generic HTML prompt`,
    );
  }
});

test('unknown HTML scene uses the generic fallback explicitly', () => {
  const prompt = getHtmlSystemPrompt('not-a-real-scene', 1536, 1024, 'consulting');

  assert.match(prompt, /visually appealing informational graphic/i);
  assert.match(prompt, /Target canvas: 1536px × 1024px/i);
});
