/**
 * 共享工具库：多后端生图 + 文本扩写。
 *
 * 支持后端：
 *   openai    — OpenAI GPT Image 2（默认），文本扩写走 Chat Completions
 *   seedance  — Seedance 2.0（OpenAI 兼容格式）
 *
 * 环境变量：
 *   IMAGE_BACKEND      — 后端选择，默认 "openai"
 *   OPENAI_API_KEY     — OpenAI API Key
 *   OPENAI_BASE_URL    — OpenAI API 地址，默认 https://api.openai.com/v1
 *   SEEDANCE_API_KEY   — Seedance API Key
 *   SEEDANCE_BASE_URL  — Seedance API 地址
 *   OPENAI_TEXT_MODEL  — 文本扩写模型，默认 gpt-4o
 */

import fs from 'fs';
import path from 'path';
import https from 'https';
import http from 'http';

// ── 后端配置 ──────────────────────────────────────────────────────────────

export const BACKENDS = {
  openai: {
    name: 'OpenAI GPT Image 2',
    apiKey: () => process.env.OPENAI_API_KEY || '',
    baseUrl: () => process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
    imageModel: 'gpt-image-2',
    textModel: () => process.env.OPENAI_TEXT_MODEL || 'gpt-4o',
    imageEndpoint: '/images/generations',
    textEndpoint: '/chat/completions',
    /** 构建生图请求体 */
    buildImageRequest({ prompt, size, quality }) {
      return {
        model: this.imageModel,
        prompt,
        n: 1,
        size,
        quality: quality || 'high',
        output_format: 'b64_json',
      };
    },
    /** 从生图响应中提取图片 payload */
    extractImagePayload(data) {
      if (data?.data?.[0]?.b64_json) {
        return { kind: 'b64', payload: data.data[0].b64_json.trim() };
      }
      if (data?.data?.[0]?.url) {
        return { kind: 'url', payload: data.data[0].url };
      }
      return null;
    },
    /** 构建文本扩写请求体 */
    buildTextRequest({ systemPrompt, userText }) {
      return {
        model: this.textModel(),
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userText },
        ],
      };
    },
    /** 从文本响应中提取内容 */
    extractTextContent(data) {
      return data?.choices?.[0]?.message?.content || '';
    },
  },

  seedance: {
    name: 'Seedance 2.0',
    apiKey: () => process.env.SEEDANCE_API_KEY || '',
    baseUrl: () => process.env.SEEDANCE_BASE_URL || 'https://api.seedance.ai/v1',
    imageModel: 'seedance-2.0',
    textModel: () => process.env.SEEDANCE_TEXT_MODEL || 'seedance-2.0',
    imageEndpoint: '/images/generations',
    textEndpoint: '/chat/completions',
    buildImageRequest({ prompt, size, quality }) {
      return {
        model: this.imageModel,
        prompt,
        n: 1,
        size,
        quality: quality || 'high',
      };
    },
    extractImagePayload(data) {
      // OpenAI 兼容格式
      if (data?.data?.[0]?.b64_json) {
        return { kind: 'b64', payload: data.data[0].b64_json.trim() };
      }
      if (data?.data?.[0]?.url) {
        return { kind: 'url', payload: data.data[0].url };
      }
      return null;
    },
    buildTextRequest({ systemPrompt, userText }) {
      return {
        model: this.textModel(),
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userText },
        ],
      };
    },
    extractTextContent(data) {
      return data?.choices?.[0]?.message?.content || '';
    },
  },
};

export const DEFAULT_BACKEND = 'openai';

export const MIN_IMAGE_DIMENSION = 1024;
export const MAX_IMAGE_DIMENSION = 4096;
export const DEFAULT_OUTPUT_DIR = 'output';

// ── 后端选择 ──────────────────────────────────────────────────────────────

export function getActiveBackend() {
  const name = (process.env.IMAGE_BACKEND || DEFAULT_BACKEND).toLowerCase();
  const backend = BACKENDS[name];
  if (!backend) {
    throw new Error(`未知后端: ${name}，可选: ${Object.keys(BACKENDS).join(', ')}`);
  }
  return backend;
}

/** 兼容旧代码：返回当前文本模型名 */
export function getTextModel() {
  return getActiveBackend().textModel();
}

/** 兼容旧代码：返回当前生图模型名（用于 stdout JSON） */
export function getImageModel() {
  return getActiveBackend().imageModel;
}

// ── HTTP 工具 ─────────────────────────────────────────────────────────────

function postJson(url, payload, apiKey, timeoutMs = 120000) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(payload);
    const parsedUrl = new URL(url);
    const transport = parsedUrl.protocol === 'https:' ? https : http;
    const options = {
      hostname: parsedUrl.hostname,
      port: parsedUrl.port || (parsedUrl.protocol === 'https:' ? 443 : 80),
      path: parsedUrl.pathname + parsedUrl.search,
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data),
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
    req.write(data);
    req.end();
  });
}

// ── 尺寸工具 ──────────────────────────────────────────────────────────────

export function isValidSize(size) {
  const m = /^(\d+)x(\d+)$/.exec(size || '');
  if (!m) return false;
  const w = Number(m[1]);
  const h = Number(m[2]);
  return w % 16 === 0 && h % 16 === 0
    && w >= MIN_IMAGE_DIMENSION && h >= MIN_IMAGE_DIMENSION
    && w <= MAX_IMAGE_DIMENSION && h <= MAX_IMAGE_DIMENSION;
}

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

// ── 输出路径 ──────────────────────────────────────────────────────────────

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

// ── 文本扩写（通用） ──────────────────────────────────────────────────────

export async function generateText({ systemPrompt, userText, timeoutMs = 120000 }) {
  const backend = getActiveBackend();
  const apiKey = backend.apiKey();
  if (!apiKey) {
    throw new Error(`未设置 ${backend.name} 的 API Key（环境变量）`);
  }

  const payload = backend.buildTextRequest({ systemPrompt, userText });
  const url = `${backend.baseUrl().replace(/\/$/, '')}${backend.textEndpoint}`;

  const { status, data } = await postJson(url, payload, apiKey, timeoutMs);

  if (data.error) {
    throw new Error(`${backend.name} 文本请求错误 (${status}): ${data.error.message || JSON.stringify(data.error)}`);
  }

  const content = backend.extractTextContent(data);
  if (!content) throw new Error(`${backend.name} 返回了空文本内容`);

  return { content, usage: data.usage || null };
}

// ── 图片生成（通用） ──────────────────────────────────────────────────────

export async function generateImage({ prompt, output, size, quality = 'high', timeoutMs = 600000 }) {
  const backend = getActiveBackend();
  const apiKey = backend.apiKey();
  if (!apiKey) {
    throw new Error(`未设置 ${backend.name} 的 API Key（环境变量）`);
  }

  const payload = backend.buildImageRequest({ prompt, size, quality });
  const url = `${backend.baseUrl().replace(/\/$/, '')}${backend.imageEndpoint}`;

  const { status, data } = await postJson(url, payload, apiKey, timeoutMs);

  if (data.error) {
    throw new Error(`${backend.name} 生图错误 (${status}): ${data.error.message || JSON.stringify(data.error)}`);
  }

  const found = backend.extractImagePayload(data);
  if (!found) {
    throw new Error(`${backend.name} 响应中未找到图片数据`);
  }

  const bytes = await saveImagePayload(found, output);
  return { bytes, usage: data.usage || null };
}

// ── 图片落盘 ──────────────────────────────────────────────────────────────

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
      req.on('timeout', () => { req.destroy(); reject(new Error('图片 URL 下载超时')); });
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

// ── 失败兜底 ──────────────────────────────────────────────────────────────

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

// ── 日志 ──────────────────────────────────────────────────────────────────

export function log(...args) {
  console.error('[imagegen]', ...args);
}
