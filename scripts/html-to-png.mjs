#!/usr/bin/env node
/**
 * HTML → PNG 截图工具。
 *
 * 把一个本地 HTML 文件在浏览器中渲染，然后截图保存为 PNG。
 * 自动检测运行环境：
 *   1. CatDesk（优先）：通过 `catdesk browser-action` 截图
 *   2. Puppeteer：通过 npx puppeteer 或全局安装的 puppeteer
 *
 * 用法：
 *   node html-to-png.mjs --input page.html --output output/page.png [--width 1536] [--height 1024] [--wait 1000]
 *
 * 也可作为模块导入：
 *   import { htmlToPng, detectRenderer } from './html-to-png.mjs';
 */

import fs from 'fs';
import path from 'path';
import { execSync, exec } from 'child_process';
import { resolveOutputPath } from './lib.mjs';

export function log(...args) {
  console.error('[html-to-png]', ...args);
}

/**
 * 检测可用的渲染后端。返回 'catdesk' | 'puppeteer' | null。
 */
export function detectRenderer() {
  // 1. 尝试 catdesk browser-action
  try {
    const result = execSync('which catdesk 2>/dev/null || where catdesk 2>nul', {
      encoding: 'utf-8',
      timeout: 5000,
    }).trim();
    if (result) return 'catdesk';
  } catch { /* not found */ }

  // 也检查常见安装路径
  const catdeskPaths = [
    path.join(process.env.HOME || '', '.catdesk', 'bin', 'catdesk'),
    path.join(process.env.HOME || '', '.catpaw', 'bin', 'catdesk'),
  ];
  for (const p of catdeskPaths) {
    if (fs.existsSync(p)) return 'catdesk';
  }

  // 2. 尝试 puppeteer
  try {
    execSync('node -e "require(\'puppeteer\')" 2>/dev/null', { timeout: 10000 });
    return 'puppeteer';
  } catch { /* not installed */ }

  // 尝试 npx puppeteer（检查是否可用）
  try {
    const result = execSync('npx --yes puppeteer --version 2>/dev/null', {
      encoding: 'utf-8',
      timeout: 30000,
    }).trim();
    if (result) return 'puppeteer';
  } catch { /* not available */ }

  return null;
}

/**
 * 获取 catdesk 可执行路径
 */
function getCatdeskPath() {
  try {
    const result = execSync('which catdesk 2>/dev/null', { encoding: 'utf-8', timeout: 5000 }).trim();
    if (result) return result;
  } catch { /* */ }

  const paths = [
    path.join(process.env.HOME || '', '.catdesk', 'bin', 'catdesk'),
    path.join(process.env.HOME || '', '.catpaw', 'bin', 'catdesk'),
  ];
  for (const p of paths) {
    if (fs.existsSync(p)) return p;
  }
  return 'catdesk'; // fallback to PATH
}

/**
 * 用 CatDesk browser-action 截图
 */
async function screenshotWithCatdesk(htmlPath, outputPath, width, height, waitMs) {
  const catdesk = getCatdeskPath();
  const fileUrl = `file://${path.resolve(htmlPath)}`;

  // 设置 viewport
  const viewportCmd = JSON.stringify({ action: 'viewport', width, height, deviceScaleFactor: 2 });
  execSync(`${catdesk} browser-action '${viewportCmd}'`, { timeout: 15000 });

  // 导航到 HTML 文件
  const navCmd = JSON.stringify({ action: 'navigate', url: fileUrl, waitUntil: 'networkidle' });
  execSync(`${catdesk} browser-action '${navCmd}'`, { timeout: 30000 });

  // 等待渲染（Tailwind CDN 加载 + 渲染）
  if (waitMs > 0) {
    const waitCmd = JSON.stringify({ action: 'wait', timeout: waitMs });
    execSync(`${catdesk} browser-action '${waitCmd}'`, { timeout: waitMs + 5000 });
  }

  // 截图 - fullPage
  const screenshotCmd = JSON.stringify({ action: 'screenshot', fullPage: true });
  const result = execSync(`${catdesk} browser-action '${screenshotCmd}'`, {
    encoding: 'utf-8',
    timeout: 30000,
  });

  // browser-action screenshot 返回的是截图文件路径，解析并移动
  // 输出格式通常包含文件路径信息
  const screenshotMatch = result.match(/["']?([^"'\s]+\.png)["']?/i) ||
    result.match(/path['":\s]+([^\s'"]+\.png)/i);

  if (screenshotMatch) {
    const srcPath = screenshotMatch[1];
    if (fs.existsSync(srcPath) && srcPath !== path.resolve(outputPath)) {
      fs.mkdirSync(path.dirname(outputPath), { recursive: true });
      fs.copyFileSync(srcPath, outputPath);
      fs.unlinkSync(srcPath);
    }
  } else {
    // 如果无法解析路径，尝试用 evaluate 拿截图的 base64 做法
    // 或直接用 pdf 方式 -> 但 screenshot 应该能工作
    // 尝试查找最新的截图文件
    const tmpDir = '/tmp';
    const pngs = fs.readdirSync(tmpDir)
      .filter(f => f.endsWith('.png') && f.includes('screenshot'))
      .map(f => ({ name: f, mtime: fs.statSync(path.join(tmpDir, f)).mtime }))
      .sort((a, b) => b.mtime - a.mtime);

    if (pngs.length > 0) {
      const srcPath = path.join(tmpDir, pngs[0].name);
      fs.mkdirSync(path.dirname(outputPath), { recursive: true });
      fs.copyFileSync(srcPath, outputPath);
    } else {
      throw new Error('无法获取截图文件路径，请检查 catdesk browser-action 输出');
    }
  }

  return fs.existsSync(outputPath);
}

/**
 * 用 Puppeteer 截图
 */
async function screenshotWithPuppeteer(htmlPath, outputPath, width, height, waitMs) {
  // 生成一个临时 Node 脚本来执行 Puppeteer 截图
  const scriptContent = `
const puppeteer = require('puppeteer');
(async () => {
  const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: ${width}, height: ${height}, deviceScaleFactor: 2 });
  await page.goto('file://${path.resolve(htmlPath).replace(/'/g, "\\'")}', { waitUntil: 'networkidle0' });
  ${waitMs > 0 ? `await new Promise(r => setTimeout(r, ${waitMs}));` : ''}
  await page.screenshot({ path: '${path.resolve(outputPath).replace(/'/g, "\\'")}', fullPage: true });
  await browser.close();
})();
`;
  const tmpScript = path.join(path.dirname(outputPath), '.puppeteer-screenshot.cjs');
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(tmpScript, scriptContent);

  try {
    execSync(`node "${tmpScript}"`, { timeout: 60000 });
  } finally {
    if (fs.existsSync(tmpScript)) fs.unlinkSync(tmpScript);
  }

  return fs.existsSync(outputPath);
}

/**
 * 核心入口：HTML → PNG
 *
 * @param {object} opts
 * @param {string} opts.input - HTML 文件路径
 * @param {string} opts.output - 输出 PNG 路径
 * @param {number} [opts.width=1536] - 视口宽度
 * @param {number} [opts.height=1024] - 视口高度
 * @param {number} [opts.wait=2000] - 等待渲染时间(ms)
 * @param {string} [opts.renderer] - 强制指定渲染器 'catdesk' | 'puppeteer'
 * @returns {{ success: boolean, renderer: string, bytes: number, error?: string }}
 */
export async function htmlToPng(opts) {
  const {
    input,
    output: rawOutput,
    width = 1536,
    height = 1024,
    wait = 2000,
    renderer: forceRenderer,
  } = opts;
  const output = resolveOutputPath(rawOutput, { defaultBase: 'html-to-png' });

  if (!input || !fs.existsSync(input)) {
    return { success: false, renderer: 'none', bytes: 0, error: `HTML 文件不存在: ${input}` };
  }

  const renderer = forceRenderer || detectRenderer();
  if (!renderer) {
    return {
      success: false,
      renderer: 'none',
      bytes: 0,
      error: '未检测到可用的截图后端（需要 CatDesk 或 Puppeteer）',
    };
  }

  log(`使用 ${renderer} 渲染 ${input} → ${output} (${width}x${height})`);

  try {
    if (renderer === 'catdesk') {
      await screenshotWithCatdesk(input, output, width, height, wait);
    } else {
      await screenshotWithPuppeteer(input, output, width, height, wait);
    }

    if (!fs.existsSync(output)) {
      return { success: false, renderer, bytes: 0, error: '截图完成但文件未生成' };
    }

    const bytes = fs.statSync(output).size;
    log(`✅ 截图完成: ${output} (${(bytes / 1024).toFixed(0)} KB)`);
    return { success: true, renderer, bytes };
  } catch (err) {
    return { success: false, renderer, bytes: 0, error: err.message || String(err) };
  }
}

// CLI 模式
async function main() {
  const args = {
    input: '', output: '', width: 1536, height: 1024, wait: 2000, renderer: '',
  };

  for (let i = 2; i < process.argv.length; i++) {
    const a = process.argv[i];
    switch (a) {
      case '--input': case '-i': args.input = process.argv[++i] || ''; break;
      case '--output': case '-o': args.output = process.argv[++i] || ''; break;
      case '--width': case '-w': args.width = parseInt(process.argv[++i] || '1536', 10); break;
      case '--height': case '-H': args.height = parseInt(process.argv[++i] || '1024', 10); break;
      case '--wait': args.wait = parseInt(process.argv[++i] || '2000', 10); break;
      case '--renderer': args.renderer = process.argv[++i] || ''; break;
      case '--detect': {
        const r = detectRenderer();
        console.log(JSON.stringify({ renderer: r }));
        process.exit(r ? 0 : 1);
      }
      case '--help': case '-h':
        console.log(`
HTML → PNG 截图工具

用法: node html-to-png.mjs --input page.html --output output/result.png [选项]

选项:
  --input, -i     输入 HTML 文件路径（必填）
  --output, -o    输出 PNG 路径（可选；裸文件名会自动放入 output/）
  --width, -w     视口宽度（默认 1536）
  --height, -H    视口高度（默认 1024）
  --wait          等待渲染时间 ms（默认 2000，Tailwind CDN 需要加载）
  --renderer      强制指定: catdesk | puppeteer
  --detect        仅检测可用渲染器并退出
  --help, -h      帮助
`);
        process.exit(0);
    }
  }

  if (!args.input) {
    log('❌ 缺少 --input 参数');
    process.exit(1);
  }

  const result = await htmlToPng(args);
  console.log(JSON.stringify(result));
  process.exit(result.success ? 0 : 1);
}

// 判断是 CLI 调用还是模块导入
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isMain) main();
