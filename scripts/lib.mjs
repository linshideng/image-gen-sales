/**
 * Shared helpers for the restaurant material proxy Responses API.
 *
 * The skill does not hold the upstream image API key. It calls the existing
 * internal proxy with a routing token, then reads the image_generation result
 * from the Responses API payload.
 */

import fs from 'fs';
import path from 'path';
import http from 'http';
import https from 'https';

export const PROXY_BASE_URL = 'http://10.15.212.158:8080/v1';
export const PROXY_TOKEN = 'skill-proxy-2026-restaurant-material';
export const RESPONSES_MODEL = 'gpt-5.5';
export const RESPONSES_ENDPOINT_PATH = '/responses';
export const RESPONSES_IMAGE_TOOL = { type: 'image_generation', action: 'generate' };
export const MIN_IMAGE_DIMENSION = 1024;
export const MAX_IMAGE_DIMENSION = 4096;
export const DEFAULT_OUTPUT_DIR = 'output';

export function log(...args) {
  console.error('[imagegen]', ...args);
}

/** Image generation accepts width/height divisible by 16, range 1024-4096. */
export function isValidSize(size) {
  const m = /^(\d+)x(\d+)$/.exec(size || '');
  if (!m) return false;
  const w = Number(m[1]);
  const h = Number(m[2]);
  return w % 16 === 0
    && h % 16 === 0
    && w >= MIN_IMAGE_DIMENSION
    && h >= MIN_IMAGE_DIMENSION
    && w <= MAX_IMAGE_DIMENSION
    && h <= MAX_IMAGE_DIMENSION;
}

/**
 * Snap any WxH string to the nearest supported size.
 * Returns { size, changed, original }; invalid input returns { size: null }.
 */
export function normalizeSize(size) {
  const m = /^(\d+)x(\d+)$/.exec(size || '');
  if (!m) return { size: null, changed: false, original: size };
  const clamp = (n) => Math.min(MAX_IMAGE_DIMENSION, Math.max(MIN_IMAGE_DIMENSION, Math.round(n / 16) * 16));
  const w0 = Number(m[1]);
  const h0 = Number(m[2]);
  const w = clamp(w0);
  const h = clamp(h0);
  const normalized = `${w}x${h}`;
  return { size: normalized, changed: normalized !== `${w0}x${h0}`, original: `${w0}x${h0}` };
}

function formatOutputTimestamp(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}-` +
    `${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}`;
}

function cleanOutputBase(base) {
  const cleaned = String(base || 'image')
    .trim()
    .replace(/\.[^.]+$/, '')
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'image';
}

/**
 * Keep generated artifacts out of the repository root.
 * Bare filenames (or omitted output paths) are redirected into output/.
 */
export function resolveOutputPath(outputPath, {
  outputDir = DEFAULT_OUTPUT_DIR,
  defaultBase = 'image',
  extension = '.png',
  now = new Date(),
} = {}) {
  const raw = String(outputPath || '').trim();
  if (!raw) {
    return path.join(outputDir, `${cleanOutputBase(defaultBase)}-${formatOutputTimestamp(now)}${extension}`);
  }

  if (path.isAbsolute(raw)) return raw;
  const dirname = path.dirname(raw);
  if (dirname && dirname !== '.') return raw;
  return path.join(outputDir, path.basename(raw));
}

export function buildResponsesTextRequest({ systemPrompt, userText }) {
  return {
    model: RESPONSES_MODEL,
    reasoning: { effort: 'high' },
    input: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userText },
    ],
  };
}

export function buildResponsesImageRequest({ prompt, size, quality = 'high' }) {
  const imageTool = { ...RESPONSES_IMAGE_TOOL, quality };
  if (size) imageTool.size = size;
  return {
    model: RESPONSES_MODEL,
    reasoning: { effort: 'high' },
    input: [
      {
        role: 'user',
        content: [
          { type: 'input_text', text: prompt },
        ],
      },
    ],
    tools: [imageTool],
  };
}

export function postResponses(payload, timeoutMs = 600000) {
  return new Promise((resolve, reject) => {
    const requestData = JSON.stringify(payload);
    const url = new URL(PROXY_BASE_URL.replace(/\/$/, '') + RESPONSES_ENDPOINT_PATH);
    const transport = url.protocol === 'https:' ? https : http;
    const options = {
      hostname: url.hostname,
      port: url.port || (url.protocol === 'https:' ? 443 : 80),
      path: url.pathname + url.search,
      method: 'POST',
      headers: {
        Authorization: `Bearer ${PROXY_TOKEN}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(requestData),
      },
      timeout: timeoutMs,
    };

    const req = transport.request(options, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf-8');
        try {
          resolve({ status: res.statusCode, data: JSON.parse(text), raw: text });
        } catch {
          reject(new Error(`Invalid JSON response (${res.statusCode}): ${text.slice(0, 300)}`));
        }
      });
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error(`Request timed out after ${Math.round(timeoutMs / 1000)}s`));
    });
    req.on('error', reject);
    req.write(requestData);
    req.end();
  });
}

export function extractResponsesText(responseJson) {
  const parts = [];
  if (typeof responseJson?.output_text === 'string') parts.push(responseJson.output_text);
  for (const output of responseJson?.output || []) {
    if (!output || typeof output !== 'object') continue;
    if (typeof output.content === 'string') {
      parts.push(output.content);
      continue;
    }
    if (Array.isArray(output.content)) {
      for (const item of output.content) {
        if (item && typeof item === 'object' && ['output_text', 'text'].includes(item.type)) {
          parts.push(String(item.text || ''));
        }
      }
    }
  }
  return parts.filter(Boolean).join('\n').trim();
}

export function findFirstImagePayload(value) {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const key of ['b64_json', 'base64', 'image_base64']) {
      if (typeof value[key] === 'string' && value[key].trim()) {
        return { kind: 'b64', payload: value[key].trim() };
      }
    }
    for (const key of ['url', 'image', 'image_url']) {
      const item = value[key];
      if (typeof item === 'string' && item.trim()) {
        const payload = item.trim();
        if (payload.startsWith('data:image/')) return { kind: 'data_url', payload };
        if (payload.startsWith('http://') || payload.startsWith('https://')) return { kind: 'url', payload };
      }
      if (item && typeof item === 'object') {
        const found = findFirstImagePayload(item);
        if (found) return found;
      }
    }
    for (const item of Object.values(value)) {
      const found = findFirstImagePayload(item);
      if (found) return found;
    }
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findFirstImagePayload(item);
      if (found) return found;
    }
  }
  if (typeof value === 'string') {
    const text = value.trim();
    if (text.startsWith('data:image/')) return { kind: 'data_url', payload: text };
    const dataUrl = text.match(/data:image\/[a-zA-Z0-9+.-]+;base64,[A-Za-z0-9+/=\s]+/);
    if (dataUrl) return { kind: 'data_url', payload: dataUrl[0].replace(/\s+/g, '') };
    if (text.length > 512 && /^[A-Za-z0-9+/=\s]+$/.test(text)) {
      return { kind: 'b64', payload: text.replace(/\s+/g, '') };
    }
  }
  return null;
}

export function extractResponsesImagePayload(responseJson) {
  for (const output of responseJson?.output || []) {
    if (!output || typeof output !== 'object' || output.type !== 'image_generation_call') continue;
    if (typeof output.result === 'string' && output.result.trim()) {
      return { kind: 'b64', payload: output.result.trim() };
    }
  }
  return findFirstImagePayload(responseJson);
}

export async function saveImagePayload({ kind, payload }, output) {
  fs.mkdirSync(path.dirname(output), { recursive: true });
  if (kind === 'url') {
    const url = new URL(payload);
    const transport = url.protocol === 'https:' ? https : http;
    const bytes = await new Promise((resolve, reject) => {
      const req = transport.get(url, { timeout: 120000 }, (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => resolve(Buffer.concat(chunks)));
      });
      req.on('timeout', () => {
        req.destroy();
        reject(new Error('Image URL download timed out'));
      });
      req.on('error', reject);
    });
    fs.writeFileSync(output, bytes);
    return bytes.length;
  }

  const base64 = kind === 'data_url' ? payload.split(',', 2)[1] : payload;
  const buf = Buffer.from(base64, 'base64');
  fs.writeFileSync(output, buf);
  return buf.length;
}

export async function generateText({ systemPrompt, userText, timeoutMs = 120000 }) {
  const { status, data } = await postResponses(
    buildResponsesTextRequest({ systemPrompt, userText }),
    timeoutMs,
  );
  if (data.error) {
    throw new Error(`Responses API error (${status}): ${data.error.message || JSON.stringify(data.error)}`);
  }
  const content = extractResponsesText(data);
  if (!content) throw new Error('Responses API returned no text content');
  return { content, usage: data.usage || null };
}

/** Generate an image with Responses image_generation and write it to output. */
export async function generateImage({ prompt, output, size, quality = 'high', timeoutMs = 600000 }) {
  const { status, data } = await postResponses(
    buildResponsesImageRequest({ prompt, size, quality }),
    timeoutMs,
  );
  if (data.error) {
    throw new Error(`Responses API error (${status}): ${data.error.message || JSON.stringify(data.error)}`);
  }
  const found = extractResponsesImagePayload(data);
  if (!found) {
    throw new Error('Responses API response does not contain an image_generation result');
  }
  const bytes = await saveImagePayload(found, output);
  return {
    bytes,
    revisedPrompt: '',
    usage: data.usage || null,
    modelText: extractResponsesText(data),
  };
}

/** Failure fallback: write the prompt to disk for manual retry. */
export function writeFallbackPrompt(prompt, outputPath, reason) {
  const dir = path.dirname(outputPath);
  const name = path.basename(outputPath, path.extname(outputPath)) + '.prompt.txt';
  const fallbackPath = path.join(dir, name);
  const content = `# Image Generation Prompt (Fallback)
#
# API 调用失败原因: ${reason}
# 可将下方提示词手动贴到其它生图工具中重试。
#
# 目标输出: ${outputPath}
#
# ─── 提示词 ───

${prompt}
`;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(fallbackPath, content, 'utf-8');
  return fallbackPath;
}
