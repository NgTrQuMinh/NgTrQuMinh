/**
 * Lấy 5 bản ghi nghe gần nhất trên ListenBrainz và vẽ 2 thẻ SVG (dark / light):
 *   listenbrainz-dark.svg
 *   listenbrainz-light.svg
 *
 * Chạy thủ công:
 *   node scripts/update-listenbrainz.mjs
 *
 * Biến môi trường (tuỳ chọn):
 *   LISTENBRAINZ_USERNAME  mặc định: NgTrQuMinh
 *   OUTPUT_DIR             mặc định: <project>/assets
 *
 * GitHub Action ".github/workflows/update-listenbrainz.yml" chạy script này mỗi 30 phút
 * rồi commit 2 file SVG trong thư mục assets/ vào nhánh main.
 * Chỉ commit khi bài đang hiển thị đổi (so với file assets/listenbrainz-track.txt).
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const USERNAME = process.env.LISTENBRAINZ_USERNAME || 'NgTrQuMinh';
const LIMIT = 5;
const OUT_DIR = process.env.OUTPUT_DIR
  ? path.resolve(process.env.OUTPUT_DIR)
  : path.join(ROOT, 'assets');

// File ghi dấu vân tay của bài đang hiển thị (tên bài + nghệ sĩ) để bước publish của workflow so sánh.
const TRACK_FILE = path.join(OUT_DIR, 'listenbrainz-track.txt');

// Timeout mỗi lần gọi API ListenBrainz: 20 giây.
const LISTENS_TIMEOUT_MS = 20000;
// Timeout mỗi lần tải ảnh bìa: 10 giây.
const COVER_TIMEOUT_MS = 10000;
// Số lần thử tối đa cho mỗi request (lần đầu + 2 lần thử lại).
const MAX_ATTEMPTS = 3;
// Thời gian nghỉ (ms) trước lần thử lại thứ 2 và thứ 3: 2s rồi 5s.
const RETRY_DELAYS_MS = [2000, 5000];

// Hàm chờ đơn giản dùng giữa các lần thử lại.
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Gọi fetch có retry: thử tối đa 3 lần, nghỉ 2s rồi 5s; lỗi mạng, timeout, HTTP không ok đều thử lại.
async function fetchWithRetry(url, { headers, timeoutMs = LISTENS_TIMEOUT_MS } = {}) {
  // Lưu lỗi của lần thử gần nhất để ném ra nếu cả 3 lần đều thất bại.
  let lastError;
  // Lặp tối đa MAX_ATTEMPTS lần (attempt = 0, 1, 2).
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    // Nếu không phải lần đầu thì nghỉ 2s (attempt 1) hoặc 5s (attempt 2) trước khi thử lại.
    if (attempt > 0) await sleep(RETRY_DELAYS_MS[attempt - 1]);
    try {
      // Gửi request kèm header và timeout riêng cho từng lần thử.
      const res = await fetch(url, { headers, signal: AbortSignal.timeout(timeoutMs) });
      // Server trả về 2xx thì dùng kết quả này luôn.
      if (res.ok) return res;
      // HTTP không ok (4xx/5xx) cũng coi là lỗi để lần sau thử lại.
      lastError = new Error(`HTTP ${res.status}`);
    } catch (error) {
      // Lỗi mạng hoặc timeout: ghi lại rồi để lần sau thử lại.
      lastError = error;
    }
  }
  // Cả 3 lần đều thất bại thì ném lỗi cuối cùng ra ngoài.
  throw lastError;
}

const SANS = "'Segoe UI', 'Inter', 'Helvetica Neue', Arial, sans-serif";
const MONO = "'Cascadia Code', 'JetBrains Mono', Consolas, 'Courier New', monospace";

const esc = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const truncate = (text, max) => {
  const str = String(text ?? '').trim().replace(/\s+/g, ' ');
  if (str.length <= max) return str;
  return str.slice(0, Math.max(1, max - 1)).trimEnd() + '…';
};

// Chuẩn hoá text về 1 dòng: gộp khoảng trắng/xuống dòng thành 1 dấu cách, bỏ khoảng trắng đầu/cuối.
const oneLine = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();

function relativeTime(unixSeconds, nowMs) {
  const diff = Math.max(0, Math.floor(nowMs / 1000) - Number(unixSeconds || 0));
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 7 * 86400) return `${Math.floor(diff / 86400)}d ago`;
  // Ngày theo giờ Việt Nam (UTC+7)
  const d = new Date((Number(unixSeconds) + 7 * 3600) * 1000);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${day}/${month}`;
}

// Bảng màu gốc của GitHub (dark / light) — để thẻ hoà vào đúng nền trang profile.
const themes = {
  dark: {
    key: 'dark',
    bgA: '#161B22',
    bgB: '#0D1117',
    border: '#30363D',
    borderOpacity: 1,
    dots: '#E6EDF3',
    dotsOpacity: 0.03,
    ink: '#E6EDF3',
    inkSoft: '#8B949E',
    inkMuted: '#6E7681',
    accent: '#58A6FF',
    accent2: '#1F6FEB',
    divider: '#30363D',
    dividerOpacity: 0.85,
    glowOpacity: 0.16,
  },
  light: {
    key: 'light',
    bgA: '#FFFFFF',
    bgB: '#F6F8FA',
    border: '#D0D7DE',
    borderOpacity: 1,
    dots: '#1F2328',
    dotsOpacity: 0.03,
    ink: '#1F2328',
    inkSoft: '#656D76',
    inkMuted: '#6E7781',
    accent: '#0969DA',
    accent2: '#218BFF',
    divider: '#D0D7DE',
    dividerOpacity: 0.9,
    glowOpacity: 0.06,
  },
};

/* ------------------------------------------------------------------ */
/*  ListenBrainz API + Cover Art Archive                               */
/* ------------------------------------------------------------------ */

// Gọi API trả JSON có retry: thử tối đa 3 lần, nghỉ 2s rồi 5s.
// Kiểm tra Content-Type và JSON.parse ngay trong vòng thử lại để khi API trả trang HTML
// (ví dụ trang thử thách Cloudflare / bảo trì) cũng được thử lại thay vì fail luôn.
async function fetchJsonWithRetry(url, { headers, timeoutMs = LISTENS_TIMEOUT_MS, label = 'API' } = {}) {
  let lastError;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    if (attempt > 0) await sleep(RETRY_DELAYS_MS[attempt - 1]);
    try {
      const res = await fetch(url, { headers, signal: AbortSignal.timeout(timeoutMs) });
      const type = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      if (!res.ok) {
        lastError = new Error(`HTTP ${res.status} (${type || 'không rõ content-type'})`);
        continue;
      }
      if (!type.includes('json')) {
        const body = (await res.text()).slice(0, 120).replace(/\s+/g, ' ');
        lastError = new Error(`HTTP ${res.status} nhưng Content-Type là "${type || 'rỗng'}": ${body}`);
        continue;
      }
      return await res.json();
    } catch (error) {
      lastError = error;
    }
  }
  throw new Error(`[${label}] ${lastError?.message || lastError}`);
}

// Gọi API trả JSON; nếu lỗi thì trả null để chuyển sang nguồn ảnh khác.
async function fetchJson(url) {
  try {
    return await fetchJsonWithRetry(url, {
      headers: { 'User-Agent': 'NgTrQuMinh-GitHub-Profile-Card/1.0 (+https://github.com/NgTrQuMinh)' },
      timeoutMs: COVER_TIMEOUT_MS,
      label: 'Media',
    });
  } catch {
    return null;
  }
}

async function fetchListens() {
  // URL API lấy các bản ghi nghe gần nhất của user.
  const url = `https://api.listenbrainz.org/1/user/${encodeURIComponent(USERNAME)}/listens?count=${LIMIT}`;
  // Gọi API có retry: tối đa 3 lần, mỗi lần chờ tối đa 20 giây.
  let json;
  try {
    json = await fetchJsonWithRetry(url, {
      headers: {
        'User-Agent': 'NgTrQuMinh-GitHub-Profile-Card/1.0 (+https://github.com/NgTrQuMinh)',
        Accept: 'application/json',
      },
      timeoutMs: LISTENS_TIMEOUT_MS,
      label: 'ListenBrainz',
    });
  } catch (error) {
    // Cả 3 lần đều lỗi thì ném lỗi để main() đặt process.exitCode = 1 (không ghi SVG, không push).
    throw new Error(`ListenBrainz API lỗi sau ${MAX_ATTEMPTS} lần thử cho user "${USERNAME}": ${error?.message || error}`);
  }
  // Chỉ lấy tối đa LIMIT bản ghi nghe gần nhất.
  return Array.isArray(json?.payload?.listens) ? json.payload.listens.slice(0, LIMIT) : [];
}

// Tải ảnh bìa và chuyển thành data URI base64; có retry, mỗi lần timeout 10 giây.
async function fetchImageAsDataUri(url, timeoutMs = COVER_TIMEOUT_MS) {
  // Thử tải ảnh; nếu cả 3 lần đều lỗi thì trả null để dùng ô nhạc thay thế, không làm fail cả run.
  try {
    // Gọi fetch có retry (lỗi mạng, timeout, HTTP không ok đều thử lại).
    const res = await fetchWithRetry(url, {
      headers: {
        'User-Agent': 'NgTrQuMinh-GitHub-Profile-Card/1.0 (+https://github.com/NgTrQuMinh)',
        Accept: 'image/*',
      },
      timeoutMs,
    });
    // Lấy content-type thực tế của ảnh (bỏ phần tham số nếu có).
    const type = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    // Không phải ảnh thì bỏ qua.
    if (!type.startsWith('image/')) return null;
    // Đọc toàn bộ dữ liệu ảnh.
    const buffer = Buffer.from(await res.arrayBuffer());
    // Ảnh quá nhỏ (lỗi) hoặc quá lớn (> 2.5MB) thì bỏ qua.
    if (buffer.length < 600 || buffer.length > 2_500_000) return null;
    // Chuẩn hoá MIME: PNG giữ nguyên, còn lại coi là JPEG.
    const mime = type === 'image/png' ? 'image/png' : 'image/jpeg';
    // Trả về data URI base64 để nhúng thẳng vào SVG.
    return { mime, base64: buffer.toString('base64') };
  } catch {
    // Lỗi sau khi đã retry → trả null (thẻ vẫn vẽ được với ô nhạc thay thế).
    return null;
  }
}

// Chuẩn hoá chữ để so sánh tên bài và nghệ sĩ.
const normalize = (value) =>
  String(value ?? '') // Ép về chuỗi
    .toLowerCase() // Chuyển chữ thường
    .replace(/\(.*?\)|\[.*?\]| - .*$/g, '') // Bỏ phần phụ như (…), […], " - Acoustic"
    .replace(/[^\p{L}\p{N}]+/gu, ''); // Chỉ giữ chữ và số

// Tạo địa chỉ ảnh từ dữ liệu Cover Art Archive.
function caaUrls(info = {}) {
  const urls = []; // Danh sách địa chỉ ảnh
  if (info.caa_release_mbid && info.caa_id) urls.push(`https://coverartarchive.org/release/${info.caa_release_mbid}/${info.caa_id}-250.jpg`); // Ảnh mà ListenBrainz đã chọn
  if (info.release_mbid) urls.push(`https://coverartarchive.org/release/${info.release_mbid}/front-250`); // Ảnh theo album
  if (info.release_group_mbid) urls.push(`https://coverartarchive.org/release-group/${info.release_group_mbid}/front-250`); // Ảnh theo nhóm album
  return urls; // Trả về danh sách
}

// Lần lượt trả về các địa chỉ ảnh, chỉ gọi nguồn sau khi nguồn trước không có ảnh.
async function* coverUrls(meta) {
  const mapping = meta.mbid_mapping || {}; // Dữ liệu ghép bài của ListenBrainz
  const additional = meta.additional_info || {}; // Thông tin từ trình phát nhạc
  const title = meta.track_name || ''; // Tên bài
  const artist = meta.artist_name || ''; // Tên nghệ sĩ

  yield* caaUrls({ ...additional, ...mapping }); // Nguồn 1: dữ liệu có sẵn trong lượt nghe

  const query = new URLSearchParams({ artist_name: artist, recording_name: title, metadata: 'true', inc: 'release' }); // Tham số tra cứu
  const found = await fetchJson(`https://api.listenbrainz.org/1/metadata/lookup/?${query}`); // Nguồn 2: tra cứu ListenBrainz
  if (found) yield* caaUrls({ release_mbid: found.release_mbid, ...found.metadata?.release }); // Ảnh từ kết quả tra cứu

  const link = [additional.spotify_id, additional.origin_url].find((u) => /^https:\/\/(open\.spotify\.com|soundcloud\.com)\//.test(u || '')); // Tìm link Spotify hoặc SoundCloud
  if (link) { // Nguồn 3: ảnh từ nơi đã phát bài
    const host = link.includes('spotify') ? 'https://open.spotify.com/oembed?' : 'https://soundcloud.com/oembed?format=json&'; // Chọn dịch vụ
    const data = await fetchJson(`${host}url=${encodeURIComponent(link)}`); // Lấy thông tin bài
    if (data?.thumbnail_url) yield data.thumbnail_url; // Trả về ảnh nhỏ
  }

  const term = new URLSearchParams({ term: `${artist} ${title}`, entity: 'song', limit: '5' }); // Từ khoá tìm kiếm
  const itunes = await fetchJson(`https://itunes.apple.com/search?${term}`); // Nguồn 4: tìm trên iTunes
  const hit = itunes?.results?.find((r) => { // Chọn kết quả khớp
    const a = normalize(r.artistName); // Nghệ sĩ của kết quả
    const b = normalize(artist); // Nghệ sĩ cần tìm
    return a && b && (a.includes(b) || b.includes(a)) && normalize(r.trackName) === normalize(title); // Phải đúng cả nghệ sĩ và tên bài
  });
  if (hit?.artworkUrl100) yield hit.artworkUrl100.replace('100x100', '250x250'); // Lấy ảnh cỡ 250px
}

async function findCover(listen, cache) {
  for await (const url of coverUrls(listen?.track_metadata || {})) { // Thử từng địa chỉ ảnh
    if (!cache.has(url)) cache.set(url, fetchImageAsDataUri(url)); // Mỗi ảnh chỉ tải một lần
    const cover = await cache.get(url); // Chờ kết quả tải
    if (cover) return cover; // Có ảnh thì dùng luôn
  }
  return null; // Không nguồn nào có ảnh
}

/* ------------------------------------------------------------------ */
/*  SVG                                                                */
/* ------------------------------------------------------------------ */

function header(t, label) {
  return `    <!-- Header -->
    <g>
      <rect x="22" y="21" width="4" height="12" rx="2" fill="${t.accent2}" fill-opacity="0.8"/>
      <rect x="28" y="16" width="4" height="17" rx="2" fill="${t.accent}"/>
      <rect x="34" y="23" width="4" height="10" rx="2" fill="${t.accent}" fill-opacity="0.85"/>
      <rect x="40" y="19" width="4" height="14" rx="2" fill="${t.accent2}"/>
      <text x="55" y="32.5" font-family="${SANS}" font-size="15.5" font-weight="700" fill="${t.ink}">ListenBrainz</text>
      <text x="418" y="32" text-anchor="end" font-family="${MONO}" font-size="10.2" font-weight="600" letter-spacing="1.3" fill="${t.inkMuted}">${esc(label)}</text>
      <line x1="22" y1="48" x2="418" y2="48" stroke="${t.divider}" stroke-opacity="${t.dividerOpacity}" stroke-width="1"/>
    </g>`;
}

function buildCard(t, listens) {
  const id = `lb-${t.key}`;
  const W = 440;
  const H = listens.length === 0 ? 158 : 344;

  const defs = `  <defs>
    <linearGradient id="${id}-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${t.bgA}"/>
      <stop offset="100%" stop-color="${t.bgB}"/>
    </linearGradient>
    <radialGradient id="${id}-glow" cx="88%" cy="0%" r="80%">
      <stop offset="0%" stop-color="${t.accent}" stop-opacity="${t.glowOpacity}"/>
      <stop offset="100%" stop-color="${t.accent}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${id}-tile" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${t.accent}"/>
      <stop offset="100%" stop-color="${t.accent2}"/>
    </linearGradient>
    <pattern id="${id}-dots" width="26" height="26" patternUnits="userSpaceOnUse">
      <circle cx="1.3" cy="1.3" r="1.25" fill="${t.dots}" fill-opacity="${t.dotsOpacity}"/>
    </pattern>
    <clipPath id="${id}-clip">
      <rect x="0" y="0" width="${W}" height="${H}" rx="20"/>
    </clipPath>
  </defs>`;

  const shell = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="${id}-title ${id}-desc">
  <title id="${id}-title">ListenBrainz — recently played của ${esc(USERNAME)}</title>
  <desc id="${id}-desc">Những bản nhạc được nghe gần đây nhất của ${esc(USERNAME)} trên ListenBrainz.</desc>
${defs}

  <g clip-path="url(#${id}-clip)">
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#${id}-bg)"/>
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#${id}-glow)"/>
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#${id}-dots)"/>

${header(t, 'RECENTLY PLAYED')}

${inner}
  </g>

  <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="19.5" fill="none" stroke="${t.border}" stroke-opacity="${t.borderOpacity}" stroke-width="1.5"/>
</svg>
`;

  if (listens.length === 0) {
    const empty = `    <!-- Empty state -->
    <g>
      <rect x="22" y="68" width="46" height="46" rx="14" fill="url(#${id}-tile)"/>
      <g transform="translate(35.5, 80)" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 3v16"/>
        <path d="M12 3l9-2v14"/>
        <circle cx="9" cy="19" r="3" fill="#FFFFFF" stroke="none"/>
        <circle cx="18" cy="15" r="3" fill="#FFFFFF" stroke="none"/>
      </g>
      <text x="82" y="86" font-family="${SANS}" font-size="16" font-weight="700" fill="${t.ink}">No listens yet</text>
      <text x="82" y="106" font-family="${SANS}" font-size="12.6" fill="${t.inkSoft}">Play a track on Spotify or SoundCloud —</text>
      <text x="82" y="124" font-family="${SANS}" font-size="12.6" fill="${t.inkSoft}">this card updates automatically.</text>
    </g>`;
    return shell(empty);
  }

  const rows = listens
    .map((item, i) => {
      const top = 58 + i * 54;
      const coverY = top + 7;
      const cover = item.cover;
      const title = truncate(item.title || 'Unknown track', 32);
      const artist = truncate(item.artist || 'Unknown artist', 37);

      const coverMarkup = cover
        ? `<clipPath id="${id}-art-${i}"><rect x="22" y="${coverY}" width="40" height="40" rx="8"/></clipPath>
      <image x="22" y="${coverY}" width="40" height="40" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id}-art-${i})" href="data:${cover.mime};base64,${cover.base64}"/>`
        : `<rect x="22" y="${coverY}" width="40" height="40" rx="8" fill="url(#${id}-tile)"/>
      <g transform="translate(34, ${coverY + 10})" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 3v16"/>
        <path d="M12 3l9-2v14"/>
        <circle cx="9" cy="19" r="3" fill="#FFFFFF" stroke="none"/>
        <circle cx="18" cy="15" r="3" fill="#FFFFFF" stroke="none"/>
      </g>`;

      return `    <!-- Row ${i + 1} -->
    <g>
      ${coverMarkup}
      <text x="74" y="${top + 24.5}" font-family="${SANS}" font-size="14.4" font-weight="600" fill="${t.ink}">${esc(title)}</text>
      <text x="74" y="${top + 42}" font-family="${SANS}" font-size="12.6" fill="${t.inkSoft}">${esc(artist)}</text>
      <text x="418" y="${top + 24}" text-anchor="end" font-family="${MONO}" font-size="10.4" fill="${t.inkMuted}">${esc(item.timeLabel)}</text>
      ${i < listens.length - 1 ? `<line x1="74" y1="${top + 54}" x2="418" y2="${top + 54}" stroke="${t.divider}" stroke-opacity="${t.dividerOpacity}" stroke-width="1"/>` : ''}
    </g>`;
    })
    .join('\n');

  return shell(rows);
}

/* ------------------------------------------------------------------ */
/*  Main                                                               */
/* ------------------------------------------------------------------ */

async function main() {
  console.log(`[ListenBrainz] Đang lấy dữ liệu cho user "${USERNAME}"...`);
  const rawListens = await fetchListens();
  const nowMs = Date.now();
  const cache = new Map();

  const listens = await Promise.all(
    rawListens.map(async (listen) => {
      const meta = listen?.track_metadata || {};
      const cover = await findCover(listen, cache);
      return {
        title: meta.track_name || 'Unknown track',
        artist: meta.artist_name || 'Unknown artist',
        timeLabel: relativeTime(listen?.listened_at, nowMs),
        cover,
      };
    }),
  );

  await mkdir(OUT_DIR, { recursive: true });
  for (const [key, theme] of Object.entries(themes)) {
    const svg = buildCard(theme, listens);
    const file = path.join(OUT_DIR, `listenbrainz-${key}.svg`);
    await writeFile(file, svg, 'utf8');
    const kb = (Buffer.byteLength(svg) / 1024).toFixed(1);
    console.log(`[ListenBrainz] Đã ghi ${path.relative(ROOT, file)} (${listens.length} bài, ${kb} KB)`);
  }
  // Dấu vân tay = tên bài + nghệ sĩ của bài đang hiển thị (bài nghe gần nhất, listens[0]); không dùng MBID vì có thể trống.
  const newest = listens[0];
  // Chưa có bài nào thì dùng nhãn cố định để nội dung file không đổi qua các lần chạy.
  const fingerprintLine = newest
    ? `track: ${oneLine(newest.title) || 'Unknown track'} - ${oneLine(newest.artist) || 'Unknown artist'}`
    : 'track: (none)';
  // Ghi dấu vân tay ra file để bước publish của workflow đọc và so sánh.
  await writeFile(TRACK_FILE, `${fingerprintLine}\n`, 'utf8');
  // In ra log để dễ theo dõi trong GitHub Actions.
  console.log(`[ListenBrainz] Dấu vân tay bài đang hiển thị: ${fingerprintLine}`);
  if (listens.length === 0) {
    console.log('[ListenBrainz] Tài khoản chưa có bản ghi nghe nào — đã tạo thẻ trạng thái chờ (không lỗi ảnh).');
  }
}

main().catch((error) => {
  console.error('[ListenBrainz] Lỗi:', error?.message || error);
  process.exitCode = 1;
});