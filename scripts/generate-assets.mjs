/**
 * Sinh toàn bộ ảnh SVG tĩnh cho GitHub profile README:
 *  - assets/banner-{dark,light}.svg
 *  - assets/projects/<slug>-{dark,light}.svg
 *
 * Cách chạy (từ thư mục gốc "github decor"):
 *   node scripts/generate-assets.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ASSETS = path.join(ROOT, 'assets');
const PROJECTS_DIR = path.join(ASSETS, 'projects');

const SANS = "'Segoe UI', 'Inter', 'Helvetica Neue', Arial, sans-serif";
const MONO = "'Cascadia Code', 'JetBrains Mono', Consolas, 'Courier New', monospace";

const esc = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/* ------------------------------------------------------------------ */
/*  Hero banner                                                        */
/* ------------------------------------------------------------------ */

const bannerThemes = {
  dark: {
    key: 'dark',
    bg: [
      ['0%', '#070B14'],
      ['55%', '#0D1526'],
      ['100%', '#111B30'],
    ],
    glowA: '#22D3EE',
    glowAOpacity: 0.3,
    glowB: '#8B5CF6',
    glowBOpacity: 0.34,
    dots: '#FFFFFF',
    dotsOpacity: 0.075,
    dotsPattern: 30,
    ring: '#93C5FD',
    ringOpacity: 0.35,
    borderStart: '#FFFFFF',
    borderStartOpacity: 0.28,
    borderEnd: '#8B5CF6',
    borderEndOpacity: 0.38,
    ink: '#F8FAFC',
    inkSoft: '#CBD5E1',
    inkMuted: '#8B9BB4',
    monoAccent: '#67E8F9',
    nameGrad: ['#67E8F9', '#818CF8', '#C084FC'],
    pillFill: '#FFFFFF',
    pillFillOpacity: 0.06,
    pillStroke: '#FFFFFF',
    pillStrokeOpacity: 0.14,
    pillText: '#D7E1F0',
    pillDots: ['#22D3EE', '#A78BFA', '#34D399'],
    winShadow: null,
    winGlow: '#22D3EE',
    winGlowOpacity: 0.2,
    codeFill: '#0B1324',
    codeFillOpacity: 0.84,
    codeStroke: '#FFFFFF',
    codeStrokeOpacity: 0.16,
    codeDivider: '#FFFFFF',
    codeDividerOpacity: 0.1,
    codeTitle: '#94A3B8',
    codeDefault: '#94A3B8',
    codeKeyword: '#C084FC',
    codeVar: '#7DD3FC',
    codeProp: '#67E8F9',
    codeString: '#86EFAC',
    winDots: ['#FB7185', '#FBBF24', '#34D399'],
    sparkle: '#7DD3FC',
    sparkleOpacity: 0.6,
  },
  light: {
    key: 'light',
    bg: [
      ['0%', '#F8FAFF'],
      ['55%', '#EEF4FF'],
      ['100%', '#E9F1FF'],
    ],
    glowA: '#67E8F9',
    glowAOpacity: 0.36,
    glowB: '#C4B5FD',
    glowBOpacity: 0.42,
    dots: '#0F172A',
    dotsOpacity: 0.065,
    dotsPattern: 30,
    ring: '#6366F1',
    ringOpacity: 0.2,
    borderStart: '#0F172A',
    borderStartOpacity: 0.14,
    borderEnd: '#6366F1',
    borderEndOpacity: 0.28,
    ink: '#0F172A',
    inkSoft: '#475569',
    inkMuted: '#64748B',
    monoAccent: '#0891B2',
    nameGrad: ['#0891B2', '#4F46E5', '#9333EA'],
    pillFill: '#FFFFFF',
    pillFillOpacity: 0.8,
    pillStroke: '#0F172A',
    pillStrokeOpacity: 0.1,
    pillText: '#334155',
    pillDots: ['#0891B2', '#7C3AED', '#059669'],
    winShadow: '#1E3A8A',
    winGlowOpacity: 0,
    winGlow: '#22D3EE',
    codeFill: '#FFFFFF',
    codeFillOpacity: 0.94,
    codeStroke: '#0F172A',
    codeStrokeOpacity: 0.12,
    codeDivider: '#0F172A',
    codeDividerOpacity: 0.08,
    codeTitle: '#64748B',
    codeDefault: '#64748B',
    codeKeyword: '#7C3AED',
    codeVar: '#0369A1',
    codeProp: '#0E7490',
    codeString: '#15803D',
    winDots: ['#F87171', '#F59E0B', '#34D399'],
    sparkle: '#4F46E5',
    sparkleOpacity: 0.45,
  },
};

const codeLines = [
  { indent: false, parts: [['const ', 'kw'], ['minh', 'var'], [' = {', 'punct']] },
  { indent: true, parts: [['name', 'prop'], [': ', 'punct'], ['"Quang Minh"', 'str'], [',', 'punct']] },
  { indent: true, parts: [['role', 'prop'], [': ', 'punct'], ['"Web Developer"', 'str'], [',', 'punct']] },
  { indent: true, parts: [['stack', 'prop'], [': [', 'punct'], ['"React"', 'str'], [', ', 'punct'], ['"Node.js"', 'str'], ['],', 'punct']] },
  { indent: true, parts: [['db', 'prop'], [': [', 'punct'], ['"MongoDB"', 'str'], [', ', 'punct'], ['"MySQL"', 'str'], ['],', 'punct']] },
  { indent: true, parts: [['openTo', 'prop'], [': ', 'punct'], ['"collaborate"', 'str'], [',', 'punct']] },
  { indent: false, parts: [['};', 'punct']] },
];

function buildBanner(t) {
  const id = `b-${t.key}`;
  const colorFor = {
    kw: t.codeKeyword,
    var: t.codeVar,
    prop: t.codeProp,
    str: t.codeString,
    punct: t.codeDefault,
  };

  const codeSvg = codeLines
    .map((line, i) => {
      const y = 150 + i * 27;
      const parts = line.parts
        .map(([text, kind]) => `<tspan fill="${colorFor[kind]}">${esc(text)}</tspan>`)
        .join('');
      const dx = line.indent ? ' dx="15"' : '';
      return `<text x="870" y="${y}" font-family="${MONO}" font-size="16"${dx ? '' : ''}>${line.indent ? parts.replace('<tspan ', `<tspan dx="15" `) : parts}</text>`;
    })
    .join('\n    ');

  // Bottom pills (left side)
  const pills = [
    { label: 'Full-stack Web', dot: t.pillDots[0] },
    { label: 'Vietnam · UTC+7', dot: t.pillDots[1] },
    { label: 'Open to collaborate', dot: t.pillDots[2] },
  ];
  let cursor = 64;
  const pillMarkup = pills
    .map((pill) => {
      const width = Math.round(pill.label.length * 13.5 * 0.56 + 48);
      const x = cursor;
      cursor += width + 12;
      return `<g>
      <rect x="${x}" y="320" width="${width}" height="36" rx="18" fill="${t.pillFill}" fill-opacity="${t.pillFillOpacity}" stroke="${t.pillStroke}" stroke-opacity="${t.pillStrokeOpacity}"/>
      <circle cx="${x + 20}" cy="338" r="4" fill="${pill.dot}"/>
      <text x="${x + 33}" y="343.5" font-family="${SANS}" font-size="13.5" font-weight="600" fill="${t.pillText}">${esc(pill.label)}</text>
    </g>`;
    })
    .join('\n    ');

  const winX = 842;
  const winY = 62;
  const winW = 376;
  const winH = 274;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="400" viewBox="0 0 1280 400" role="img" aria-labelledby="${id}-title ${id}-desc">
  <title id="${id}-title">Nguyễn Trần Quang Minh — Web Developer</title>
  <desc id="${id}-desc">Banner giới thiệu Nguyễn Trần Quang Minh (@NgTrQuMinh), Web Developer đến từ Việt Nam, với React, Node.js, MongoDB và MySQL.</desc>
  <defs>
    <linearGradient id="${id}-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${t.bg[0][1]}"/>
      <stop offset="55%" stop-color="${t.bg[1][1]}"/>
      <stop offset="100%" stop-color="${t.bg[2][1]}"/>
    </linearGradient>
    <radialGradient id="${id}-glow-a" cx="15%" cy="10%" r="65%">
      <stop offset="0%" stop-color="${t.glowA}" stop-opacity="${t.glowAOpacity}"/>
      <stop offset="100%" stop-color="${t.glowA}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${id}-glow-b" cx="88%" cy="92%" r="62%">
      <stop offset="0%" stop-color="${t.glowB}" stop-opacity="${t.glowBOpacity}"/>
      <stop offset="100%" stop-color="${t.glowB}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${id}-win-glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${t.winGlow}" stop-opacity="${t.winGlowOpacity}"/>
      <stop offset="100%" stop-color="${t.winGlow}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${id}-name" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${t.nameGrad[0]}"/>
      <stop offset="52%" stop-color="${t.nameGrad[1]}"/>
      <stop offset="100%" stop-color="${t.nameGrad[2]}"/>
    </linearGradient>
    <linearGradient id="${id}-ring" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${t.ring}" stop-opacity="${t.ringOpacity}"/>
      <stop offset="100%" stop-color="${t.ring}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="${id}-border" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${t.borderStart}" stop-opacity="${t.borderStartOpacity}"/>
      <stop offset="55%" stop-color="${t.borderStart}" stop-opacity="${t.borderStartOpacity * 0.45}"/>
      <stop offset="100%" stop-color="${t.borderEnd}" stop-opacity="${t.borderEndOpacity}"/>
    </linearGradient>
    <pattern id="${id}-dots" width="${t.dotsPattern}" height="${t.dotsPattern}" patternUnits="userSpaceOnUse">
      <circle cx="1.4" cy="1.4" r="1.35" fill="${t.dots}" fill-opacity="${t.dotsOpacity}"/>
    </pattern>
    <clipPath id="${id}-clip">
      <rect x="0" y="0" width="1280" height="400" rx="30"/>
    </clipPath>
  </defs>

  <g clip-path="url(#${id}-clip)">
    <rect x="0" y="0" width="1280" height="400" fill="url(#${id}-bg)"/>
    <rect x="0" y="0" width="1280" height="400" fill="url(#${id}-glow-a)"/>
    <rect x="0" y="0" width="1280" height="400" fill="url(#${id}-glow-b)"/>
    <rect x="0" y="0" width="1280" height="400" fill="url(#${id}-dots)"/>

    <!-- Decorative rings behind the code window -->
    <g fill="none">
      <circle cx="1030" cy="200" r="236" stroke="url(#${id}-ring)" stroke-width="1.4"/>
      <circle cx="1030" cy="200" r="176" stroke="url(#${id}-ring)" stroke-width="1.1" stroke-dasharray="2 10"/>
    </g>

    <!-- Sparkles -->
    <g stroke="${t.sparkle}" stroke-opacity="${t.sparkleOpacity}" stroke-width="2" stroke-linecap="round">
      <path d="M804 58v12M798 64h12"/>
      <path d="M1242 320v10M1237 325h10"/>
      <path d="M790 336v8M786 340h8"/>
    </g>

    <!-- Eyebrow pill -->
    <g>
      <rect x="64" y="50" width="228" height="34" rx="17" fill="${t.pillFill}" fill-opacity="${t.pillFillOpacity}" stroke="${t.pillStroke}" stroke-opacity="${t.pillStrokeOpacity}"/>
      <circle cx="86" cy="67" r="4" fill="${t.pillDots[0]}"/>
      <text x="102" y="71.5" font-family="${MONO}" font-size="12" font-weight="600" letter-spacing="2.2" fill="${t.inkSoft}">XIN CHÀO · HELLO</text>
    </g>

    <!-- Name -->
    <text x="62" y="166" font-family="${SANS}" font-size="68" font-weight="800" letter-spacing="-1.5" fill="${t.ink}">Nguyễn Trần</text>
    <text x="62" y="240" font-family="${SANS}" font-size="68" font-weight="800" letter-spacing="-1.5" fill="url(#${id}-name)">Quang Minh</text>

    <!-- Handle + role -->
    <text x="66" y="283" font-family="${MONO}" font-size="19" font-weight="600" fill="${t.monoAccent}">@NgTrQuMinh</text>
    <circle cx="212" cy="276.5" r="3.2" fill="${t.inkMuted}" fill-opacity="0.85"/>
    <text x="228" y="283" font-family="${SANS}" font-size="20.5" font-weight="500" fill="${t.inkSoft}">Web Developer · React × Node.js × MongoDB / MySQL</text>

    <!-- Info pills -->
    ${pillMarkup}

    <!-- Glass code window -->
    <ellipse cx="1030" cy="200" rx="250" ry="168" fill="url(#${id}-win-glow)"/>
    ${t.winShadow ? `<rect x="${winX + 8}" y="${winY + 12}" width="${winW}" height="${winH}" rx="22" fill="${t.winShadow}" fill-opacity="0.12"/>` : ''}
    <rect x="${winX}" y="${winY}" width="${winW}" height="${winH}" rx="22" fill="${t.codeFill}" fill-opacity="${t.codeFillOpacity}" stroke="${t.codeStroke}" stroke-opacity="${t.codeStrokeOpacity}" stroke-width="1.2"/>
    <circle cx="868" cy="89" r="5.5" fill="${t.winDots[0]}"/>
    <circle cx="888" cy="89" r="5.5" fill="${t.winDots[1]}"/>
    <circle cx="908" cy="89" r="5.5" fill="${t.winDots[2]}"/>
    <text x="930" y="94" font-family="${MONO}" font-size="12.5" fill="${t.codeTitle}">minh.ts</text>
    <circle cx="1189" cy="89" r="3.2" fill="${t.winDots[2]}"/>
    <text x="1181" y="94" text-anchor="end" font-family="${MONO}" font-size="11.5" letter-spacing="0.8" fill="${t.codeTitle}">LIVE</text>
    <line x1="${winX}" y1="112" x2="${winX + winW}" y2="112" stroke="${t.codeDivider}" stroke-opacity="${t.codeDividerOpacity}"/>

    ${codeSvg}
  </g>

  <rect x="0.75" y="0.75" width="1278.5" height="398.5" rx="29.5" fill="none" stroke="url(#${id}-border)" stroke-width="1.5"/>
</svg>
`;
}

/* ------------------------------------------------------------------ */
/*  Project cards                                                      */
/* ------------------------------------------------------------------ */

const projects = [
  {
    slug: 'introductoryweb',
    title: 'IntroductoryWeb',
    subtitle: 'Full-stack · Cà phê Nhà Gỗ',
    vi: 'Website cà phê Nhà Gỗ: 6 trang công khai + khu quản trị.',
    en: 'Coffee shop website — React 19, Tailwind 4, Express, MongoDB.',
    tags: ['React 19', 'Tailwind 4', 'Express', 'MongoDB'],
    accent: { dark: '#F59E0B', light: '#D97706' },
    accent2: { dark: '#FB7185', light: '#E11D48' },
    accentText: { dark: '#FCD34D', light: '#B45309' },
    icon: 'coffee',
  },
  {
    slug: 'student-management-system',
    title: 'Student-Management-System',
    subtitle: 'REST API · Express 5 + MongoDB',
    vi: 'REST API quản lý sinh viên, lớp học, môn học và đăng ký môn.',
    en: 'Express 5 · JWT auth · Zod validation · Jest integration tests.',
    tags: ['Node.js', 'Express 5', 'MongoDB', 'JWT', 'Jest'],
    accent: { dark: '#38BDF8', light: '#0284C7' },
    accent2: { dark: '#818CF8', light: '#4F46E5' },
    accentText: { dark: '#7DD3FC', light: '#0369A1' },
    icon: 'server',
  },
  {
    slug: 'aov-hub',
    title: 'AOV_Hub',
    subtitle: 'Web app · Arena of Valor',
    vi: 'Tra cứu tướng, trang bị, build đề xuất và bài viết cộng đồng.',
    en: 'Arena of Valor hub — HTML, CSS, Vanilla JS, Vite, static JSON.',
    tags: ['HTML5', 'CSS3', 'JavaScript', 'Vite'],
    accent: { dark: '#C084FC', light: '#9333EA' },
    accent2: { dark: '#F472B6', light: '#DB2777' },
    accentText: { dark: '#D8B4FE', light: '#7E22CE' },
    icon: 'gamepad',
  },
  {
    slug: 'student-management-mysql2',
    title: 'Student-Management-mysql2',
    subtitle: 'REST API · Express + MySQL',
    vi: 'REST API quản lý sinh viên với Express, MySQL và JWT.',
    en: 'bcrypt & JWT auth · Joi validation · Helmet & rate limiting.',
    tags: ['Node.js', 'Express', 'MySQL', 'JWT', 'Joi'],
    accent: { dark: '#34D399', light: '#059669' },
    accent2: { dark: '#22D3EE', light: '#0891B2' },
    accentText: { dark: '#6EE7B7', light: '#047857' },
    icon: 'database',
  },
];

const cardThemes = {
  dark: {
    key: 'dark',
    bgA: '#111A2E',
    bgB: '#0A1120',
    dots: '#FFFFFF',
    dotsOpacity: 0.055,
    border: '#FFFFFF',
    borderOpacity: 0.12,
    ink: '#F8FAFC',
    inkSoft: '#CBD5E1',
    inkMuted: '#8B9BB4',
    pillFill: '#FFFFFF',
    pillFillOpacity: 0.05,
    pillStroke: '#FFFFFF',
    pillStrokeOpacity: 0.14,
    arrowFill: '#FFFFFF',
    arrowFillOpacity: 0.05,
    arrowStroke: '#FFFFFF',
    arrowStrokeOpacity: 0.18,
    arrowIcon: '#CBD5E1',
    glowOpacity: 0.3,
    tagFillOpacity: 0.12,
    tagStrokeOpacity: 0.45,
  },
  light: {
    key: 'light',
    bgA: '#FFFFFF',
    bgB: '#F7FAFF',
    dots: '#0F172A',
    dotsOpacity: 0.045,
    border: '#0F172A',
    borderOpacity: 0.1,
    ink: '#0F172A',
    inkSoft: '#334155',
    inkMuted: '#64748B',
    pillFill: '#0F172A',
    pillFillOpacity: 0.03,
    pillStroke: '#0F172A',
    pillStrokeOpacity: 0.12,
    arrowFill: '#0F172A',
    arrowFillOpacity: 0.03,
    arrowStroke: '#0F172A',
    arrowStrokeOpacity: 0.14,
    arrowIcon: '#334155',
    glowOpacity: 0.17,
    tagFillOpacity: 0.09,
    tagStrokeOpacity: 0.38,
  },
};

function projectIcon(kind) {
  // Toạ độ vẽ trong tile 48×48, tâm (48, 48) của card 480×204.
  const common = 'fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
  switch (kind) {
    case 'coffee':
      return `<g ${common}>
        <path d="M36 42h19v9.5a7.5 7.5 0 0 1-7.5 7.5h-4A7.5 7.5 0 0 1 36 51.5z"/>
        <path d="M55 45h2.6a4.2 4.2 0 0 1 0 8.4H55"/>
        <path d="M42 37.5c-1.6-2 1.6-3.2 0-5.2"/>
        <path d="M49 37.5c-1.6-2 1.6-3.2 0-5.2"/>
      </g>`;
    case 'server':
      return `<g ${common}>
        <rect x="34" y="33.5" width="28" height="8.2" rx="2.6"/>
        <rect x="34" y="43.9" width="28" height="8.2" rx="2.6"/>
        <rect x="34" y="54.3" width="28" height="8.2" rx="2.6"/>
        <circle cx="39.2" cy="37.6" r="1.35" fill="#FFFFFF" stroke="none"/>
        <circle cx="39.2" cy="48" r="1.35" fill="#FFFFFF" stroke="none"/>
        <circle cx="39.2" cy="58.4" r="1.35" fill="#FFFFFF" stroke="none"/>
        <path d="M51 37.6h6M51 48h6M51 58.4h6"/>
      </g>`;
    case 'gamepad':
      return `<g ${common}>
        <rect x="31.5" y="40.5" width="33" height="16.5" rx="8.2"/>
        <path d="M39.5 45.2v7.2M35.9 48.8h7.2"/>
        <circle cx="53.3" cy="46.4" r="1.7" fill="#FFFFFF" stroke="none"/>
        <circle cx="57" cy="50.2" r="1.7" fill="#FFFFFF" stroke="none"/>
      </g>`;
    case 'database':
      return `<g ${common}>
        <ellipse cx="48" cy="37" rx="12.5" ry="4.4"/>
        <path d="M35.5 37v19c0 2.4 5.6 4.4 12.5 4.4S60.5 58.4 60.5 56V37"/>
        <path d="M35.5 46.3c0 2.4 5.6 4.4 12.5 4.4s12.5-2 12.5-4.4"/>
      </g>`;
    default:
      return '';
  }
}

function buildProjectCard(project, t) {
  const id = `p-${project.slug}-${t.key}`;
  const accent = project.accent[t.key];
  const accent2 = project.accent2[t.key];
  const accentText = project.accentText[t.key];
  const W = 480;
  const H = 204;
  const titleSize = project.title.length > 21 ? 21.5 : 24;

  // Tag pills
  let cursor = 26;
  const tags = project.tags
    .map((tag) => {
      const width = Math.round(tag.length * 6.55 + 26);
      const x = cursor;
      cursor += width + 8;
      return `<g>
      <rect x="${x}" y="151" width="${width}" height="28" rx="14" fill="${accent}" fill-opacity="${t.tagFillOpacity}" stroke="${accent}" stroke-opacity="${t.tagStrokeOpacity}"/>
      <text x="${x + width / 2}" y="169.2" text-anchor="middle" font-family="${SANS}" font-size="11.4" font-weight="600" fill="${accentText}">${esc(tag)}</text>
    </g>`;
    })
    .join('\n    ');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="${id}-title ${id}-desc">
  <title id="${id}-title">${esc(project.title)} — ${esc(project.subtitle)}</title>
  <desc id="${id}-desc">${esc(project.vi)} ${esc(project.en)}</desc>
  <defs>
    <linearGradient id="${id}-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${t.bgA}"/>
      <stop offset="100%" stop-color="${t.bgB}"/>
    </linearGradient>
    <radialGradient id="${id}-glow" cx="90%" cy="0%" r="78%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="${t.glowOpacity}"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${id}-tile" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${accent}"/>
      <stop offset="100%" stop-color="${accent2}"/>
    </linearGradient>
    <pattern id="${id}-dots" width="26" height="26" patternUnits="userSpaceOnUse">
      <circle cx="1.3" cy="1.3" r="1.25" fill="${t.dots}" fill-opacity="${t.dotsOpacity}"/>
    </pattern>
    <clipPath id="${id}-clip">
      <rect x="0" y="0" width="${W}" height="${H}" rx="20"/>
    </clipPath>
  </defs>

  <g clip-path="url(#${id}-clip)">
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#${id}-bg)"/>
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#${id}-glow)"/>
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#${id}-dots)"/>

    <!-- Icon tile -->
    <rect x="24" y="24" width="48" height="48" rx="14" fill="url(#${id}-tile)"/>
    <circle cx="34" cy="34" r="15" fill="#FFFFFF" fill-opacity="0.14"/>
    ${projectIcon(project.icon)}

    <!-- Title + subtitle -->
    <text x="86" y="44" font-family="${SANS}" font-size="${titleSize}" font-weight="700" letter-spacing="-0.3" fill="${t.ink}">${esc(project.title)}</text>
    <text x="86" y="65" font-family="${SANS}" font-size="12.8" font-weight="600" fill="${accentText}">${esc(project.subtitle)}</text>

    <!-- Arrow -->
    <circle cx="438" cy="48" r="16" fill="${t.arrowFill}" fill-opacity="${t.arrowFillOpacity}" stroke="${t.arrowStroke}" stroke-opacity="${t.arrowStrokeOpacity}"/>
    <path d="M431.5 48h12m-4.8-4.8L443.5 48l-4.8 4.8" fill="none" stroke="${t.arrowIcon}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>

    <!-- Bilingual description -->
    <text x="26" y="106" font-family="${SANS}" font-size="14.4" font-weight="500" fill="${t.inkSoft}">${esc(project.vi)}</text>
    <text x="26" y="130" font-family="${SANS}" font-size="12.6" font-style="italic" fill="${t.inkMuted}">${esc(project.en)}</text>

    <!-- Tags -->
    ${tags}
  </g>

  <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="19.5" fill="none" stroke="${t.border}" stroke-opacity="${t.borderOpacity}" stroke-width="1.5"/>
</svg>
`;
}

/* ------------------------------------------------------------------ */
/*  Main                                                               */
/* ------------------------------------------------------------------ */

await mkdir(PROJECTS_DIR, { recursive: true });

const written = [];
for (const [key, theme] of Object.entries(bannerThemes)) {
  const file = path.join(ASSETS, `banner-${key}.svg`);
  await writeFile(file, buildBanner(theme), 'utf8');
  written.push(file);
}

for (const project of projects) {
  for (const [key, theme] of Object.entries(cardThemes)) {
    const file = path.join(PROJECTS_DIR, `${project.slug}-${key}.svg`);
    await writeFile(file, buildProjectCard(project, theme), 'utf8');
    written.push(file);
  }
}

console.log(`Đã tạo ${written.length} file SVG:`);
for (const file of written) console.log(' - ' + path.relative(ROOT, file));
