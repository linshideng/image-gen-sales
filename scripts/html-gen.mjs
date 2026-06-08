#!/usr/bin/env node
/**
 * HTML+SVG 兜底生图入口。
 *
 * 当主生图 API 不可用时的替代方案：用大模型生成 HTML 代码 → 浏览器截图 → PNG。
 * 优势：文字 100% 正确、布局完全可控、对强结构图效果甚至优于扩散模型。
 * 劣势：风格偏设计稿/扁平化，不如扩散模型有手绘质感和艺术表现力。
 *
 * 用法：
 *   node html-gen.mjs --task "解释 RAG 检索增强流程" --scene tech-flow -o output/rag.png
 *   node html-gen.mjs --html-file page.html -o output/page.png     # 已有 HTML 直接截图
 *
 * 两种模式：
 *   1. --task（两阶段）：先让大模型根据 task 生成 HTML 代码，再截图
 *   2. --html-file（单阶段）：直接对已有 HTML 截图
 *
 * 环境变量：无。文本生成走内部 Responses 代理。
 */

import fs from 'fs';
import path from 'path';
import { generateText, RESPONSES_MODEL, resolveOutputPath } from './lib.mjs';
import { getScene } from './scene-presets.mjs';
import { getHtmlSystemPrompt, VISUAL_STYLES, DEFAULT_STYLE, listStyles } from './html-templates.mjs';
import { htmlToPng, detectRenderer } from './html-to-png.mjs';

function log(...args) {
  console.error('[html-gen]', ...args);
}

function parseArgs(argv) {
  const args = {
    task: '', taskFile: '',
    htmlFile: '',
    output: '', scene: '',
    style: '',
    width: 0, height: 0,
    wait: 2500,
    renderer: '',
    context: '',
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    switch (a) {
      case '--task': args.task = argv[++i] || ''; break;
      case '--task-file': args.taskFile = argv[++i] || ''; break;
      case '--html-file': args.htmlFile = argv[++i] || ''; break;
      case '--output': case '-o': args.output = argv[++i] || ''; break;
      case '--scene': args.scene = argv[++i] || ''; break;
      case '--width': case '-w': args.width = parseInt(argv[++i] || '0', 10); break;
      case '--height': case '-H': args.height = parseInt(argv[++i] || '0', 10); break;
      case '--wait': args.wait = parseInt(argv[++i] || '2500', 10); break;
      case '--style': args.style = argv[++i] || ''; break;
      case '--renderer': args.renderer = argv[++i] || ''; break;
      case '--context': args.context = argv[++i] || ''; break;
      case '--list-styles': {
        console.log(JSON.stringify(listStyles(), null, 2));
        process.exit(0);
      }
      case '--check': {
        const r = detectRenderer();
        console.log(JSON.stringify({ available: !!r, renderer: r }));
        process.exit(r ? 0 : 1);
      }
      case '--help': case '-h':
        printHelp();
        process.exit(0);
    }
  }
  return args;
}

function printHelp() {
  console.log(`
HTML+SVG 兜底生图（浏览器截图）

用法:
  node html-gen.mjs --task "意图描述" --scene infographic -o output/result.png
  node html-gen.mjs --html-file page.html -o output/result.png

选项:
  --task          意图描述（走两阶段：大模型生成 HTML → 截图）
  --task-file     意图文件
  --html-file     已有 HTML 文件（走单阶段：直接截图）
  --output, -o    输出 PNG 路径（可选；裸文件名会自动放入 output/）
  --scene         场景预设（影响 HTML 风格模板）
  --width, -w     画布宽度（默认从 scene 取）
  --height, -H    画布高度（默认从 scene 取）
  --wait          渲染等待 ms（默认 2500，给 Tailwind CDN 加载）
  --renderer      强制: catdesk | puppeteer
  --style         视觉风格 (consulting|bauhaus|dark-tech|sketch|zen-oriental|data-dashboard|generic)
  --context       额外上下文
  --list-styles   列出所有可用风格并退出
  --check         仅检测截图能力并退出
  --help, -h      帮助

环境: 内部 Responses 代理（用于大模型调用）, CatDesk 或 Puppeteer (用于截图)
`);
}

function readMaybeFile(inline, file) {
  if (file) {
    if (!fs.existsSync(file)) { log(`❌ 文件不存在: ${file}`); process.exit(1); }
    return fs.readFileSync(file, 'utf-8').trim();
  }
  if (inline && inline.endsWith('.md') && fs.existsSync(inline)) {
    return fs.readFileSync(inline, 'utf-8').trim();
  }
  return (inline || '').trim();
}

/** 用 Responses 纯文本请求生成 HTML 代码 */
async function generateHtml(task, systemPrompt) {
  log(`生成 HTML 代码 (${RESPONSES_MODEL})...`);
  const { content: rawContent, usage } = await generateText({
    systemPrompt,
    userText: task,
    timeoutMs: 120000,
  });
  let content = rawContent;
  content = content.trim();

  // 去除 markdown 代码围栏
  if (content.startsWith('```')) {
    content = content.replace(/^```(?:html|HTML)?\n?/, '').replace(/\n?```$/, '').trim();
  }

  // 验证是合法 HTML
  if (!content.includes('<html') && !content.includes('<!DOCTYPE') && !content.includes('<body')) {
    throw new Error('模型返回的内容不是有效的 HTML');
  }

  return { html: content, usage };
}

async function main() {
  const args = parseArgs(process.argv);
  args.output = resolveOutputPath(args.output, { defaultBase: args.scene || 'html-image' });
  log(`输出路径: ${args.output}`);

  // 检测截图能力
  const renderer = args.renderer || detectRenderer();
  if (!renderer) {
    log('❌ 未检测到可用的截图后端（需要 CatDesk 或 Puppeteer）');
    log('   CatDesk: 确保 catdesk CLI 在 PATH 中');
    log('   Puppeteer: npm install puppeteer 或 npx puppeteer');
    process.exit(1);
  }
  log(`截图后端: ${renderer}`);

  // 获取场景配置决定尺寸
  const scene = getScene(args.scene);
  let width = args.width, height = args.height;
  if (!width || !height) {
    const defaultSize = scene?.defaultSize || '1536x1024';
    const m = /^(\d+)x(\d+)$/.exec(defaultSize);
    if (!width) width = m ? Number(m[1]) : 1536;
    if (!height) height = m ? Number(m[2]) : 1024;
  }

  const start = Date.now();
  let htmlPath = args.htmlFile;
  let generatedHtml = false;

  // 如果没有现成 HTML，用大模型生成
  if (!htmlPath) {
    const task = readMaybeFile(args.task, args.taskFile);
    if (!task) {
      log('❌ 请提供 --task/--task-file（生成 HTML）或 --html-file（直接截图）');
      process.exit(1);
    }

    // 组装 task（追加上下文）
    let fullTask = task;
    if (args.context) fullTask += '\n\n## 额外上下文\n' + args.context;

    // 获取场景对应的 HTML 系统提示词（含风格注入）
    const styleName = args.style || DEFAULT_STYLE;
    log(`视觉风格: ${styleName} (${VISUAL_STYLES[styleName]?.label || '通用'})`);
    const systemPrompt = getHtmlSystemPrompt(args.scene || 'generic', width, height, styleName);

    const { html, usage } = await generateHtml(fullTask, systemPrompt);
    log(`✅ HTML 生成完成 (${html.length} 字符, ${usage?.total_tokens || '?'} tokens)`);

    // 写入临时 HTML 文件
    htmlPath = args.output.replace(/\.\w+$/, '.html');
    fs.mkdirSync(path.dirname(htmlPath), { recursive: true });
    fs.writeFileSync(htmlPath, html, 'utf-8');
    log(`   HTML 已保存: ${htmlPath}`);
    generatedHtml = true;
  }

  // 截图
  log(`截图中 (${width}x${height}, wait=${args.wait}ms)...`);
  const result = await htmlToPng({
    input: htmlPath,
    output: args.output,
    width,
    height,
    wait: args.wait,
    renderer: args.renderer || undefined,
  });

  if (!result.success) {
    log(`❌ 截图失败: ${result.error}`);
    if (generatedHtml) {
      log(`   HTML 文件已保留: ${htmlPath}（可手动在浏览器中打开查看）`);
    }
    process.exit(1);
  }

  const elapsed = ((Date.now() - start) / 1000).toFixed(1);
  log(`✅ PNG 已保存: ${args.output} (${(result.bytes / 1024).toFixed(0)} KB, ${elapsed}s)`);

  // 输出结构化结果
  console.log(JSON.stringify({
    success: true,
    output: args.output,
    html_file: htmlPath,
    backend: 'responses-proxy',
    model: RESPONSES_MODEL,
    renderer: result.renderer,
    scene: args.scene || null,
    style: args.style || DEFAULT_STYLE,
    size: `${width}x${height}`,
    bytes: result.bytes,
    elapsed_seconds: parseFloat(elapsed),
    mode: 'html-fallback',
  }));

  // 注意：不删除 HTML 文件，保留供用户查看/调整
}

main().catch(err => {
  log(`❌ 未知错误: ${err.message}`);
  process.exit(1);
});
