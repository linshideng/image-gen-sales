/**
 * HTML+SVG 兜底方案的模板提示词 + 多风格体系。
 *
 * 当主生图 API 不可用时的替代方案：用大模型生成 HTML 代码，再用浏览器截图转 PNG。
 * 文字 100% 正确、布局完全可控。
 *
 * 风格体系（6 种 + 1 通用兜底）：
 *   consulting    — 咨询智库风（麦肯锡蓝皮书、BCG矩阵、罗兰贝格行业分析）[默认]
 *   bauhaus       — 包豪斯几何风（康定斯基点线面、Dieter Rams 设计十诫视觉化）
 *   dark-tech     — SaaS深色科技风（Vercel官网、Linear产品图、Stripe文档配图）
 *   sketch        — 手绘故事板风（Google Design Sprint、XPLANE 视觉思考）
 *   zen-oriental  — 极简东方风（原研哉「空」、故宫文创视觉、日本和纸品牌年报）
 *   data-dashboard — 动态数据风（Tableau优化版、Notion数据库视图、Grafana监控面板）
 *   generic       — 通用明亮风（中性、适合任何场景打印）
 *
 * 默认风格：consulting（明亮、清晰、适合打印和高层汇报）
 */

// ═══════════════════════════════════════════════════════════════════════════════
// 风格定义
// ═══════════════════════════════════════════════════════════════════════════════

export const VISUAL_STYLES = {

  consulting: {
    name: 'consulting',
    label: '咨询智库风',
    description: 'B2B大客户/高层汇报。借鉴麦肯锡蓝皮书、BCG矩阵报告、罗兰贝格行业分析。默认风格。',
    printFriendly: true,
    cssVars: {
      '--bg': '#FFFFFF',
      '--bg-secondary': '#F7F8FA',
      '--fg': '#1A2332',
      '--fg-secondary': '#4A5568',
      '--accent': '#003D7A',
      '--accent-light': '#E8F0FE',
      '--secondary': '#0066B3',
      '--secondary-light': '#DBEAFE',
      '--tertiary': '#2D6A4F',
      '--tertiary-light': '#D1FAE5',
      '--warning': '#B45309',
      '--warning-light': '#FEF3C7',
      '--danger': '#B91C1C',
      '--danger-light': '#FEE2E2',
      '--border': '#E2E8F0',
      '--border-strong': '#CBD5E1',
      '--card-bg': '#FFFFFF',
      '--card-shadow': '0 1px 3px rgba(0,0,0,0.08)',
    },
    fontStack: '"Source Han Serif SC", "Noto Serif SC", "SimSun", serif',
    headingFont: '"Source Han Sans SC", "Noto Sans SC", "PingFang SC", sans-serif',
    styleGuide: [
      'STYLE: McKinsey/BCG consulting report — authoritative, print-ready, executive-friendly.',
      '- Background: pure white #FFFFFF, secondary panels #F7F8FA',
      '- Primary accent: McKinsey navy #003D7A, secondary BCG blue #0066B3, positive green #2D6A4F',
      '- Typography: clean sans-serif headings for clarity; tabular-nums for all data',
      '- Cards: white with 1px #E2E8F0 border, subtle shadow, max 8px border-radius',
      '- Section structure: clear left-aligned headers with navy bottom rule, structured grid below',
      '- Data visualization: solid navy/blue/teal fills, no gradients on bars, clear axis labels',
      '- Key numbers: large bold navy (#003D7A), units in smaller gray text beside',
      '- Print-optimized: high contrast, clean at 300dpi, no background images/textures',
      '- Absolutely NO: rounded bubbles, playful icons, dark backgrounds, neon colors, decorative gradients',
    ].join('\n'),
  },

  bauhaus: {
    name: 'bauhaus',
    label: '包豪斯几何风',
    description: '设计敏感型客户。借鉴康定斯基点线面、Dieter Rams设计十诫视觉化。',
    printFriendly: true,
    cssVars: {
      '--bg': '#FAFAFA',
      '--bg-secondary': '#F0F0F0',
      '--fg': '#1A1A1A',
      '--fg-secondary': '#555555',
      '--accent': '#E63946',
      '--accent-light': '#FDE8EA',
      '--secondary': '#1D3557',
      '--secondary-light': '#E3EAF3',
      '--tertiary': '#F4A261',
      '--tertiary-light': '#FEF0DC',
      '--warning': '#264653',
      '--warning-light': '#E0EAED',
      '--danger': '#E63946',
      '--danger-light': '#FDE8EA',
      '--border': '#DADADA',
      '--border-strong': '#1A1A1A',
      '--card-bg': '#FFFFFF',
      '--card-shadow': 'none',
    },
    fontStack: '"DM Sans", "Helvetica Neue", "PingFang SC", sans-serif',
    headingFont: '"Space Grotesk", "DM Sans", "PingFang SC", sans-serif',
    styleGuide: [
      'STYLE: Bauhaus geometric / Dieter Rams functionalism — form follows function, bold geometry.',
      '- Background: near-white #FAFAFA, flat, no texture',
      '- Primary: Bauhaus red #E63946, secondary: deep navy #1D3557, tertiary: amber #F4A261',
      '- Typography: geometric sans-serif (Space Grotesk/DM Sans), bold uppercase headings, wide letter-spacing',
      '- Layout: grid-based, asymmetric, deliberate tension, golden-ratio proportions',
      '- Cards: zero or 4px border-radius, 2px black borders on key elements, no shadows',
      '- Decorative: primary-colored geometric shapes as section markers (circles for status, squares for categories, triangles for direction)',
      '- Data viz: solid flat color bars, no 3D, no gradients; geometric precision',
      '- Connectors: straight lines only, 90° angles, no curves',
      '- Whitespace is a design element — asymmetric margins create visual rhythm',
      '- Print-optimized: strong contrast, geometric clarity survives monochrome printing',
    ].join('\n'),
  },

  'dark-tech': {
    name: 'dark-tech',
    label: 'SaaS深色科技风',
    description: '技术产品介绍、开发者/IT决策者沟通。借鉴Vercel官网、Linear产品图、Stripe文档配图。',
    printFriendly: false,
    cssVars: {
      '--bg': '#0A0A0F',
      '--bg-secondary': '#141419',
      '--fg': '#EAEAEA',
      '--fg-secondary': '#888888',
      '--accent': '#00D4AA',
      '--accent-light': 'rgba(0,212,170,0.12)',
      '--secondary': '#7C5CFC',
      '--secondary-light': 'rgba(124,92,252,0.12)',
      '--tertiary': '#FF6B35',
      '--tertiary-light': 'rgba(255,107,53,0.12)',
      '--warning': '#FBBF24',
      '--warning-light': 'rgba(251,191,36,0.12)',
      '--danger': '#F87171',
      '--danger-light': 'rgba(248,113,113,0.12)',
      '--border': 'rgba(255,255,255,0.08)',
      '--border-strong': 'rgba(255,255,255,0.15)',
      '--card-bg': 'rgba(255,255,255,0.03)',
      '--card-shadow': '0 0 0 1px rgba(255,255,255,0.06)',
    },
    fontStack: '"Inter", "SF Pro Text", "PingFang SC", system-ui, sans-serif',
    headingFont: '"Inter", "SF Pro Display", "PingFang SC", system-ui, sans-serif',
    styleGuide: [
      'STYLE: Vercel/Linear/Stripe dark SaaS — developer-facing, premium tech product.',
      '- Background: near-black #0A0A0F, subtle radial gradient glows (accent color at 5-8% opacity)',
      '- Text: #EAEAEA primary, #888888 secondary, never pure #FFFFFF',
      '- Accent: electric teal #00D4AA, secondary: violet #7C5CFC, tertiary: orange #FF6B35',
      '- Cards: glass-morphism — rgba(255,255,255,0.03) bg, 1px rgba(255,255,255,0.08) border, 16px radius',
      '- Card top-edge: 1px gradient line (transparent → accent → transparent) for subtle glow',
      '- Typography: Inter, tight letter-spacing (-0.02em), medium weight body, semibold headings',
      '- KPI numbers: large white font-weight 700, monospace/tabular for data alignment',
      '- Decorative: subtle dot-grid patterns at 3% opacity, radial glow behind key sections',
      '- NOT print-friendly (dark bg), optimized for screen/presentation/demo slides',
      '- NO: cheesy glow effects, lens flares, circuit patterns, Matrix-style, gaming aesthetics',
    ].join('\n'),
  },

  sketch: {
    name: 'sketch',
    label: '手绘故事板风',
    description: '关系型销售/破冰/培训。借鉴Google Design Sprint手绘板、XPLANE视觉思考。',
    printFriendly: true,
    cssVars: {
      '--bg': '#FFFEF9',
      '--bg-secondary': '#FFF8E7',
      '--fg': '#2D2D2D',
      '--fg-secondary': '#6B6560',
      '--accent': '#D97757',
      '--accent-light': '#F5DDD3',
      '--secondary': '#3D7AB5',
      '--secondary-light': '#D3E4F5',
      '--tertiary': '#2D7A61',
      '--tertiary-light': '#D4E9E2',
      '--warning': '#B8860B',
      '--warning-light': '#FFF4D6',
      '--danger': '#C0392B',
      '--danger-light': '#FADBD8',
      '--border': '#C8C0B4',
      '--border-strong': '#8B8178',
      '--card-bg': '#FFFFFF',
      '--card-shadow': '2px 3px 0px #E8E4DF',
    },
    fontStack: '-apple-system, "Noto Sans SC", "PingFang SC", "Hiragino Sans GB", sans-serif',
    headingFont: '"Caveat", "ZCOOL KuaiLe", "PingFang SC", cursive, sans-serif',
    styleGuide: [
      'STYLE: Google Design Sprint / XPLANE sketch-board — hand-drawn, warm, approachable.',
      '- Background: warm cream/off-white #FFFEF9, slightly textured paper feel',
      '- Line work: charcoal-gray strokes, dashed borders, slightly imperfect/organic edges',
      '- Accent: terracotta-orange #D97757, slate-blue #3D7AB5, forest-green #2D7A61',
      '- Typography: handwriting-style fonts for headings (Caveat), clean sans for body/data',
      '- Cards: white with dashed 2px border and offset shadow (2px 3px), 12px border-radius',
      '- Icons: simple sketched symbols via SVG — stick figures, speech bubbles, lightbulbs',
      '- Connectors: dashed arrows with round stroke-linecap, organic curved paths',
      '- Annotations: sticky-note yellow (#FFF4D6) call-out boxes for key insights',
      '- Numbered step dots: circles with hand-drawn borders, bold number inside',
      '- Print-friendly: light background, high contrast line work, reads well at any size',
    ].join('\n'),
  },

  'zen-oriental': {
    name: 'zen-oriental',
    label: '极简东方风',
    description: '金融/保险/高端服务业。借鉴原研哉「空」的设计、故宫文创视觉、日本高端和纸品牌年报。',
    printFriendly: true,
    cssVars: {
      '--bg': '#FAF9F7',
      '--bg-secondary': '#F3F1ED',
      '--fg': '#2C2C2C',
      '--fg-secondary': '#6E6E6E',
      '--accent': '#8B4513',
      '--accent-light': '#F5EBE0',
      '--secondary': '#2F4F4F',
      '--secondary-light': '#E8EEEE',
      '--tertiary': '#704214',
      '--tertiary-light': '#F5ECD7',
      '--warning': '#8B6914',
      '--warning-light': '#FBF5E6',
      '--danger': '#8B0000',
      '--danger-light': '#FDE8E8',
      '--border': '#D4CFC7',
      '--border-strong': '#A09890',
      '--card-bg': '#FFFFFF',
      '--card-shadow': '0 2px 8px rgba(0,0,0,0.04)',
    },
    fontStack: '"Noto Serif SC", "Source Han Serif SC", "SimSun", "Hiragino Mincho ProN", serif',
    headingFont: '"Noto Serif SC", "Source Han Serif SC", "SimSun", serif',
    styleGuide: [
      'STYLE: Kenya Hara "emptiness" / Palace Museum — serene, luxurious restraint, oriental zen.',
      '- Background: warm rice-paper #FAF9F7, washi texture feel',
      '- Color: ink black #2C2C2C, burnt umber #8B4513, dark slate #2F4F4F, cinnabar #8B0000 (sparingly)',
      '- Typography: elegant serif (Noto Serif SC), generous line-height (1.8+), wide letter-spacing (0.06em+)',
      '- Layout: extreme asymmetry, 50-60% whitespace, content breathes like a scroll painting',
      '- Cards: barely-there borders, no heavy shadows, paper texture feel',
      '- Decorative: single thin ink-stroke dividers (gradient opacity), small seal/chop marks at section ends',
      '- Data: minimal — one key number per block, calligraphic weight contrast (thin label + bold number)',
      '- Color discipline: 90% monochrome + ONE accent color per section, never more',
      '- Evokes: contemplation, authority, timelessness, understated luxury',
      '- Print-optimized: exquisite on premium paper, minimal ink, elegant at 600dpi',
    ].join('\n'),
  },

  'data-dashboard': {
    name: 'data-dashboard',
    label: '动态数据风',
    description: '销售漏斗/业绩复盘/数据驱动型管理。借鉴Tableau默认主题优化版、Notion数据库视图、Grafana监控面板。',
    printFriendly: true,
    cssVars: {
      '--bg': '#FFFFFF',
      '--bg-secondary': '#F8FAFC',
      '--fg': '#1E293B',
      '--fg-secondary': '#64748B',
      '--accent': '#3B82F6',
      '--accent-light': '#EFF6FF',
      '--secondary': '#10B981',
      '--secondary-light': '#ECFDF5',
      '--tertiary': '#F59E0B',
      '--tertiary-light': '#FFFBEB',
      '--warning': '#F59E0B',
      '--warning-light': '#FFFBEB',
      '--danger': '#EF4444',
      '--danger-light': '#FEF2F2',
      '--border': '#E2E8F0',
      '--border-strong': '#CBD5E1',
      '--card-bg': '#FFFFFF',
      '--card-shadow': '0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
    },
    fontStack: '"Inter", "SF Pro Text", "PingFang SC", system-ui, sans-serif',
    headingFont: '"Inter", "SF Pro Display", "PingFang SC", system-ui, sans-serif',
    styleGuide: [
      'STYLE: Tableau/Notion/Grafana data dashboard — clean, scannable, data-dense but organized.',
      '- Background: white #FFFFFF, section panels #F8FAFC',
      '- Semantic colors: blue #3B82F6 primary, green #10B981 positive, amber #F59E0B warning, red #EF4444 negative',
      '- Typography: Inter/system-ui, font-variant-numeric: tabular-nums for all numbers',
      '- Layout: 12-column grid, KPI cards row at top, detail charts/tables below, section dividers',
      '- Cards: white bg, subtle shadow, 12px radius, optional 2px colored top-border for category',
      '- KPI cards: large bold number (28-36px), small label above, trend pill badge (▲▼ with color) below',
      '- Data tables: zebra-stripe #F8FAFC, compact rows, left-align text, right-align numbers',
      '- Progress bars: 8px height, rounded, solid semantic color fills',
      '- Charts: solid fills, no 3D, clear gridlines at 50% opacity, data labels on key points',
      '- Print-optimized: white bg, high contrast, tables remain readable at small sizes',
    ].join('\n'),
  },

  generic: {
    name: 'generic',
    label: '通用明亮风',
    description: '中性默认，明亮清晰，适合打印。白色底、清晰层次、专业中性。',
    printFriendly: true,
    cssVars: {
      '--bg': '#FFFFFF',
      '--bg-secondary': '#F9FAFB',
      '--fg': '#1F2937',
      '--fg-secondary': '#6B7280',
      '--accent': '#2563EB',
      '--accent-light': '#EFF6FF',
      '--secondary': '#059669',
      '--secondary-light': '#D1FAE5',
      '--tertiary': '#7C3AED',
      '--tertiary-light': '#EDE9FE',
      '--warning': '#D97706',
      '--warning-light': '#FFFBEB',
      '--danger': '#DC2626',
      '--danger-light': '#FEF2F2',
      '--border': '#E5E7EB',
      '--border-strong': '#D1D5DB',
      '--card-bg': '#FFFFFF',
      '--card-shadow': '0 1px 3px rgba(0,0,0,0.08)',
    },
    fontStack: '-apple-system, "Noto Sans SC", "PingFang SC", "Helvetica Neue", sans-serif',
    headingFont: '-apple-system, "Noto Sans SC", "PingFang SC", "Helvetica Neue", sans-serif',
    styleGuide: [
      'STYLE: Clean professional — universally appropriate, print-friendly.',
      '- Background: white #FFFFFF, section panels #F9FAFB',
      '- Colors: blue #2563EB accent, green #059669 positive, amber #D97706 warning, red #DC2626 negative',
      '- Typography: system sans-serif, clean weights, standard sizing hierarchy',
      '- Cards: white with #E5E7EB border, 12px radius, subtle shadow',
      '- Layout: standard card grid, clear hierarchy, generous padding',
      '- Print-optimized: white bg, universal readability',
    ].join('\n'),
  },
};

/** 默认风格 */
export const DEFAULT_STYLE = 'consulting';

// ═══════════════════════════════════════════════════════════════════════════════
// CSS 生成工具
// ═══════════════════════════════════════════════════════════════════════════════

export function getStyleCssVars(styleName) {
  const style = VISUAL_STYLES[styleName] || VISUAL_STYLES[DEFAULT_STYLE];
  return Object.entries(style.cssVars)
    .map(([k, v]) => `    ${k}: ${v};`)
    .join('\n');
}

export function getStyleFonts(styleName) {
  const style = VISUAL_STYLES[styleName] || VISUAL_STYLES[DEFAULT_STYLE];
  return { body: style.fontStack, heading: style.headingFont };
}

// ═══════════════════════════════════════════════════════════════════════════════
// HTML Boilerplate（基于风格动态生成）
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * 获取完整的 HTML 骨架模板（带风格注入）。
 * 兼容旧接口：可传 (width, height, content, styleName) 或 ({width, height, style, content})
 */
export function getHtmlBoilerplate(widthOrOpts = 1536, height = 1024, content = '', styleName = DEFAULT_STYLE) {
  let width, style;
  if (typeof widthOrOpts === 'object') {
    ({ width = 1536, height = 1024, style = DEFAULT_STYLE, content = '' } = widthOrOpts);
    styleName = style;
  } else {
    width = widthOrOpts;
  }

  const cssVars = getStyleCssVars(styleName);
  const fonts = getStyleFonts(styleName);

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=${width}, initial-scale=1.0">
<script src="https://cdn.tailwindcss.com"><\/script>
<style>
  :root {
${cssVars}
  }
  body {
    background: var(--bg);
    color: var(--fg);
    font-family: ${fonts.body};
    margin: 0; padding: 0;
    width: ${width}px;
    min-height: ${height}px;
    -webkit-font-smoothing: antialiased;
  }
  h1, h2, h3, h4, h5, h6 {
    font-family: ${fonts.heading};
  }
  .card {
    background: var(--card-bg);
    border-radius: 12px;
    border: 1px solid var(--border);
    box-shadow: var(--card-shadow);
    padding: 24px;
  }
</style>
</head>
<body>
${content}
</body>
</html>`;
}

// ═══════════════════════════════════════════════════════════════════════════════
// 场景系统提示词模板（风格无关的结构性要求）
// ═══════════════════════════════════════════════════════════════════════════════

const HTML_COMMON_REQUIREMENTS = [
  '- Output ONLY the complete HTML code, no explanation, no markdown fences',
  '- Use Tailwind CSS (CDN) + inline SVG for icons, arrows, connectors, and simple charts',
  '- All visible labels, headings, numbers, and captions must be real HTML text, not rasterized text',
  '- Preserve user-provided Chinese labels exactly; do not translate visible Chinese text',
  '- Use CSS Grid or Flexbox for precise alignment; use inline SVG only for connectors/decorative shapes',
  '- Keep labels short and readable; prevent overflow, clipping, overlaps, and crowded edges',
  '- NO external images, NO JavaScript interactivity, purely static visual layout',
  '- Target canvas: __WIDTH__px × __HEIGHT__px',
].join('\n');

const HTML_SALES_COMMON = [
  HTML_COMMON_REQUIREMENTS,
  '- Business context: Meituan local-commerce field sales, BD, KA, city manager, regional manager, merchant owner, store manager, platform operations',
  '- Emphasize people, money, resources, opportunity status, decision authority, risk, sales action, and operating cadence',
  '- Do not invent fake merchant names, districts, metrics, or internal labels when the user did not provide them',
  '- Prefer boardroom-ready operating-review graphics over engineering architecture diagrams',
  '- Include a compact bottom note or action strip only when it helps clarify the next management action',
].join('\n');

const HTML_SCENE_PROMPTS = {
  infographic: [
    'You are an expert frontend developer creating a visually stunning infographic as a single HTML page.',
    '',
    'REQUIREMENTS:',
    '- Output ONLY the complete HTML code, no explanation, no markdown fences',
    '- Use Tailwind CSS (CDN: <script src="https://cdn.tailwindcss.com"></script>)',
    '- Use inline SVG for icons and decorative elements (no external image dependencies)',
    '- All text must be rendered as real HTML text (100% accurate, no typos)',
    '- Chinese text must use proper CJK font stack',
    '- Design should be __WIDTH__px wide, content flows vertically',
    '- Structure: title section → key insight cards (3-5) → optional decision flow → conclusion',
    '- Each card has a colored icon (inline SVG), a bold label, and 1-2 line description',
    '- Use subtle borders, generous padding, and visual breathing room',
    '- NO external images, NO JavaScript interactivity, purely static visual layout',
  ].join('\n'),

  architecture: [
    'You are an expert frontend developer creating a technical architecture diagram as a single HTML page.',
    '',
    'REQUIREMENTS:',
    '- Output ONLY the complete HTML code, no explanation, no markdown fences',
    '- Use Tailwind CSS (CDN) + inline SVG for arrows/connectors',
    '- The diagram shows system components as boxes, grouped into layers/zones',
    '- Arrows between components show data/control flow direction',
    '- All labels must be rendered as real HTML text (100% accurate)',
    '- Layout: components arranged in clear spatial hierarchy',
    '- Use CSS Grid or Flexbox for precise component positioning',
    '- Arrows/connectors rendered as SVG with proper arrowheads',
    '- Color-code different layers/zones',
    '- Target canvas: __WIDTH__px × __HEIGHT__px',
  ].join('\n'),

  'tech-flow': [
    'You are an expert frontend developer creating a technical flow/sequence diagram as a single HTML page.',
    '',
    'REQUIREMENTS:',
    '- Output ONLY the complete HTML code, no explanation, no markdown fences',
    '- Use Tailwind CSS (CDN) + inline SVG for arrows and connectors',
    '- Show ordered steps connected by directional arrows',
    '- Branch/decision points shown as diamond shapes or colored forks',
    '- Reading order: top-to-bottom (vertical flow preferred)',
    '- All step labels must be real HTML text (100% accurate)',
    '- Target canvas: __WIDTH__px × __HEIGHT__px',
  ].join('\n'),

  'product-flow': [
    'You are an expert frontend developer creating a product/user-journey flow diagram as a single HTML page.',
    '',
    'REQUIREMENTS:',
    '- Output ONLY the complete HTML code, no explanation, no markdown fences',
    '- Use Tailwind CSS (CDN) + inline SVG for arrows and icons',
    '- Show user-facing steps as a journey, optionally with swimlanes (user vs system)',
    '- All text must be real HTML text (100% accurate)',
    '- Target canvas: __WIDTH__px × __HEIGHT__px',
  ].join('\n'),

  'sales-funnel': [
    'You are an expert frontend developer creating a sales funnel operating graphic as a single HTML page.',
    '',
    'REQUIREMENTS:',
    HTML_SALES_COMMON,
    '- Structure: title/header → 4-6 funnel layers → leakage/bottleneck callouts → manager action strip',
    '- Funnel layers should show stage name, volume or ratio when provided, conversion, loss reason, owner action, and management checkpoint',
    '- Use a true funnel or stepped pipeline shape; make narrowing and leakage visually obvious',
    '- Show bottlenecks with small side callouts, not with dense paragraphs inside the funnel',
    '- Reading order: top-to-bottom for funnel progression, then left/right callouts for diagnosis',
  ].join('\n'),

  'geo-battle-map': [
    'You are an expert frontend developer creating a regional battle map / trade-area heat map as a single HTML page.',
    '',
    'REQUIREMENTS:',
    HTML_SALES_COMMON,
    '- Structure: header → abstract map canvas → legend/resource panel → priority action list',
    '- Use abstract trade-area zones, heat intensity, target merchant clusters, competitor pressure, BD coverage, visit routes, and priority flags',
    '- Do not draw real administrative boundaries or exact maps unless the user provides them',
    '- Include a clear legend for attack/defend/cultivate/monitor areas and resource allocation bands',
    '- Routes and arrows must be directional and visually separated from heat layers',
  ].join('\n'),

  'stage-gate': [
    'You are an expert frontend developer creating a sales opportunity stage-gate diagram as a single HTML page.',
    '',
    'REQUIREMENTS:',
    HTML_SALES_COMMON,
    '- Structure: title/header → horizontal stage cards or swimlanes → decision gates → risk/action footer',
    '- Each stage card must include entry criteria, exit criteria, key evidence, responsible role, risk signal, and next action',
    '- Decision gates between stages should be visually distinct and labeled with pass/block/rework logic',
    '- Use compact badges for evidence, role, and risk; avoid turning each stage into a long paragraph',
    '- The diagram should help a sales manager decide whether an opportunity can advance or must be blocked',
  ].join('\n'),

  'account-plan': [
    'You are an expert frontend developer creating a one-page key-account plan / account war-room graphic as a single HTML page.',
    '',
    'REQUIREMENTS:',
    HTML_SALES_COMMON,
    '- Structure: account objective header → current status/KPI strip → decision maker influence map → value proposition and pain points → action timeline/risk panel',
    '- Show decision makers, influence strength, budget or money flow, pain points, breakthrough path, owner, and next meeting/action',
    '- Use a compact war-room layout with clear zones; do not use a technical architecture layout',
    '- If no named stakeholders are provided, use role labels only, such as owner, operator, finance, store manager, regional lead',
  ].join('\n'),

  'customer-journey': [
    'You are an expert frontend developer creating a customer journey map for merchants or key accounts as a single HTML page.',
    '',
    'REQUIREMENTS:',
    HTML_SALES_COMMON,
    '- Structure: stage timeline → rows for customer emotion/pain point, sales action, platform touchpoint, decision blocker, success signal',
    '- Stages should cover awareness/contact, diagnosis, proposal, negotiation, signing, launch, operation, renewal or expansion when relevant',
    '- Use horizontal columns for stages and swimlane rows for signals/actions',
    '- Make blockers and success signals easy to scan with color-coded badges',
  ].join('\n'),

  segmentation: [
    'You are an expert frontend developer creating a customer segmentation matrix / quadrant map as a single HTML page.',
    '',
    'REQUIREMENTS:',
    HTML_SALES_COMMON,
    '- Structure: two-axis segmentation matrix → quadrant/segment cards → resource strategy legend → action recommendations',
    '- Use clear axes such as value vs potential, willingness vs operational capability, revenue vs risk, or strategic importance vs win probability',
    '- Each segment should show segment label, resource level, owner action, management attention, and risk/next move',
    '- Do not invent account names; use anonymous segment cards unless names are provided',
    '- Axis labels, quadrant titles, and cards must align precisely',
  ].join('\n'),

  'strategy-house': [
    'You are an expert frontend developer creating a strategy house / business battle map as a single HTML page.',
    '',
    'REQUIREMENTS:',
    HTML_SALES_COMMON,
    '- Structure: roof with north-star goal → 3-5 strategic pillars → operating levers → foundation with resources/mechanisms/cadence',
    '- Strategic pillars should connect targets to BD actions, merchant operations, budget use, review cadence, and safeguards',
    '- Use an actual house metaphor with balanced columns and a strong foundation, but keep it businesslike and readable',
    '- Include owner/action badges under each pillar when the user provides responsibility details',
  ].join('\n'),

  'business-process': [
    'You are an expert frontend developer creating a high-level sales and local-commerce business process diagram as a single HTML page.',
    '',
    'REQUIREMENTS:',
    HTML_SALES_COMMON,
    '- Structure: swimlanes for merchant, BD/KA, platform operations, and management → end-to-end process steps → feedback loop',
    '- Show people, money, goods/services, stores, platform actions, contracts, verification, settlement, review, and growth actions when relevant',
    '- Use directional arrows for the main flow and lighter arrows for feedback loop or escalation',
    '- Make handoffs and decision points visually explicit; avoid making it look like software system architecture',
  ].join('\n'),

  fishbone: [
    'You are an expert frontend developer creating a fishbone cause-analysis diagram for sales or operating performance as a single HTML page.',
    '',
    'REQUIREMENTS:',
    HTML_SALES_COMMON,
    '- Structure: core issue at the fish head → 4-6 major bones → concrete causes and validation signals on each branch → action summary',
    '- Major bones can include customer, product/package, BD execution, pricing/subsidy, competition, operations, data/process, or management cadence',
    '- Each branch should separate cause from evidence/validation signal; avoid vague blame statements',
    '- Use clean diagonal bones with readable horizontal text labels, not rotated tiny text',
  ].join('\n'),

  'claude-cover': [
    'You are an expert frontend developer creating a Claude.com/Anthropic-style editorial cover card as a single HTML page.',
    '',
    'REQUIREMENTS:',
    '- Output ONLY the complete HTML code, no explanation, no markdown fences',
    '- Use Tailwind CSS (CDN)',
    '- Warm cream background, white rounded cards',
    '- A centered main title (bold, large) with optional subtitle',
    '- A horizontal row of 3 white rounded info cards',
    '- Thin light-gray connectors between cards',
    '- All text is real HTML (100% accurate Chinese + English)',
    '- Target canvas: __WIDTH__px × __HEIGHT__px',
  ].join('\n'),

  'business-dashboard': [
    'You are an expert frontend developer creating a business data dashboard / operating analysis graphic as a single HTML page.',
    '',
    'REQUIREMENTS:',
    HTML_SALES_COMMON,
    '- Structure: header with title → KPI summary cards row → detailed analysis panels → recommendations/actions section',
    '- KPI cards: large bold number, small label, trend indicator (▲/▼ with color)',
    '- Charts: use HTML+CSS bars, progress indicators, or inline SVG for data visualization',
    '- All text and numbers must be rendered as real HTML text (100% accurate)',
    '- Layout should tell a story: situation → insight → action',
  ].join('\n'),

  'metrics-dag': [
    'You are an expert frontend developer creating a metrics DAG / indicator causality chain as a single HTML page.',
    '',
    'REQUIREMENTS:',
    HTML_SALES_COMMON,
    '- Structure: north-star result metric → upstream driver metrics → constraint metrics → leading/lagging indicators → action levers',
    '- Use directed causal arrows; distinguish strong/weak, positive/negative, and controllable/uncontrollable links when provided',
    '- Include BD actions, merchant quality, budget, conversion, verification, GMV, ROI, and retention only when relevant to the user task',
    '- Make the graph layered from left-to-right or top-to-bottom so causal direction is unambiguous',
    '- Avoid dense graph hairballs; group metrics into clear clusters with legends',
  ].join('\n'),

  'merchant-negotiation': [
    'You are an expert frontend developer creating a merchant negotiation map as a single HTML page.',
    '',
    'REQUIREMENTS:',
    HTML_SALES_COMMON,
    '- Structure: negotiation objective header → merchant pain/value proof panel → objection map → concession boundary → closing path and follow-up commitments',
    '- Show objections, decision owner, interest conflict, acceptable concession, non-negotiable boundary, risk, and next closing path',
    '- Use two-sided layout: merchant concerns on one side, BD/KA response and value proof on the other',
    '- Keep concession and subsidy logic clearly bounded; do not imply unlimited discounting',
    '- Include a final action row with owner, deadline, evidence needed, and next meeting when provided',
  ].join('\n'),

  'profit-model': [
    'You are an expert frontend developer creating a profit model / margin calculation graphic as a single HTML page.',
    '',
    'REQUIREMENTS:',
    HTML_SALES_COMMON,
    '- Structure: input assumptions → revenue/cost bridge → commission/subsidy/discount waterfall → margin and break-even result → sensitivity/risk panel',
    '- Show margin, subsidy, discount, commission, ROI, break-even point, unit economics, and sensitivity ranges when provided',
    '- Use calculation cards and simple bridge/waterfall bars; avoid fake precise numbers not supplied by the user',
    '- Separate assumptions, calculation path, and management conclusion so the money logic is auditable',
  ].join('\n'),

  'pricing-analysis': [
    'You are an expert frontend developer creating a package pricing analysis graphic as a single HTML page.',
    '',
    'REQUIREMENTS:',
    HTML_SALES_COMMON,
    '- Structure: package ladder → package composition comparison → price anchor and perceived value → merchant margin/subsidy logic → recommended package strategy',
    '- Show price anchor, package ladder, SKU or meal-set composition, customer perceived value, conversion expectation, merchant margin, and risk',
    '- Use side-by-side offer cards or ladder rows for low/mid/high packages; highlight the recommended package clearly',
    '- Keep all prices, discounts, and margin assumptions exactly as provided; do not invent restaurant dishes or package names',
  ].join('\n'),

  'sales-proposal': [
    'You are an expert frontend developer creating a sales proposal / merchant persuasion one-pager as a single HTML page.',
    '',
    'REQUIREMENTS:',
    HTML_SALES_COMMON,
    '- Structure: merchant value proposition → customer demand proof → platform resources → offer/package plan → proof points → objection handling → next step',
    '- Use a proposal deck one-page layout that a BD can use in a visit,招商方案, or group-buying persuasion conversation',
    '- Show expected business lift, cooperation model, owner responsibility, timeline, and concrete next step when provided',
    '- Make proof points prominent and evidence-based; do not overstate results or invent benchmark data',
  ].join('\n'),

  generic: [
    'You are an expert frontend developer creating a visually appealing informational graphic as a single HTML page.',
    '',
    'REQUIREMENTS:',
    '- Output ONLY the complete HTML code, no explanation, no markdown fences',
    '- Use Tailwind CSS (CDN: <script src="https://cdn.tailwindcss.com"></script>)',
    '- Use inline SVG for any icons or decorative elements',
    '- All text must be rendered as real HTML text (100% accurate)',
    '- Chinese text: use CJK font stack',
    '- Target canvas: __WIDTH__px × __HEIGHT__px',
    '- Clean, professional style with generous whitespace',
  ].join('\n'),
};

// ═══════════════════════════════════════════════════════════════════════════════
// 系统提示词组装（场景模板 + 风格指令合并）
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * 获取指定场景 + 风格的 HTML 系统提示词。
 *
 * @param {string} sceneName - 场景名称
 * @param {number} width - 画布宽度
 * @param {number} height - 画布高度
 * @param {string} styleName - 风格名称（默认 consulting）
 * @returns {string} 完整的系统提示词
 */
export function getHtmlSystemPrompt(sceneName, width = 1536, height = 1024, styleName = DEFAULT_STYLE) {
  const sceneTemplate = HTML_SCENE_PROMPTS[sceneName] || HTML_SCENE_PROMPTS.generic;
  const style = VISUAL_STYLES[styleName] || VISUAL_STYLES[DEFAULT_STYLE];

  const prompt = sceneTemplate
    .replace(/__WIDTH__/g, String(width))
    .replace(/__HEIGHT__/g, String(height));

  const styleBlock = [
    '',
    'VISUAL STYLE (MANDATORY — follow precisely):',
    style.styleGuide,
    '',
    'CSS VARIABLES REFERENCE (use these values in your inline styles):',
    ...Object.entries(style.cssVars).slice(0, 8).map(([k, v]) => `  ${k}: ${v}`),
    '',
    'FONT STACK:',
    `  Body: ${style.fontStack}`,
    `  Headings: ${style.headingFont}`,
  ].join('\n');

  return prompt + '\n' + styleBlock;
}

/**
 * 列出所有可用风格。
 */
export function listStyles() {
  return Object.values(VISUAL_STYLES).map(s => ({
    name: s.name,
    label: s.label,
    description: s.description,
    printFriendly: s.printFriendly,
  }));
}
