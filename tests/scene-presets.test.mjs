import test from 'node:test';
import assert from 'node:assert/strict';

import { getScene, listScenes } from '../scripts/scene-presets.mjs';

const SALES_SCENES = [
  'sales-funnel',
  'geo-battle-map',
  'stage-gate',
  'account-plan',
  'customer-journey',
  'segmentation',
  'strategy-house',
  'business-process',
  'fishbone',
  'business-dashboard',
  'metrics-dag',
  'merchant-negotiation',
  'profit-model',
  'pricing-analysis',
  'sales-proposal',
];

test('sales and business scenes are available from listScenes', () => {
  const keys = new Set(listScenes().map((scene) => scene.key));
  for (const key of SALES_SCENES) {
    assert.equal(keys.has(key), true, `${key} should be listed`);
  }
});

test('sales and business scenes are exact-text high-risk diagrams', () => {
  for (const key of SALES_SCENES) {
    const scene = getScene(key);
    assert.equal(scene.needsExactText, true, `${key} should require text checks`);
    assert.equal(scene.highRisk, true, `${key} should be high risk`);
    assert.equal(scene.defaultSize, '1536x1024', `${key} should default to landscape business layout`);
  }
});

test('sales and business prompts use Meituan field-sales business logic', () => {
  for (const key of SALES_SCENES) {
    const prompt = getScene(key).systemPrompt;
    assert.match(prompt, /Meituan|美团/i, `${key} should mention Meituan context`);
    assert.match(prompt, /BD|KA|sales|field/i, `${key} should mention sales roles`);
    assert.match(prompt, /money|decision|resource|商机|决策|资源/i, `${key} should focus on business flow`);
  }
});
