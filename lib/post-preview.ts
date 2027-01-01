import dns from 'node:dns/promises';
import net from 'node:net';
import { detectPostPlatform, getUrlHostname, type PostPreviewResult } from '@/lib/faculty-posts';
import { sanitizeWebUrl } from '@/lib/url-security';

const MAX_REDIRECTS = 4;
const FETCH_TIMEOUT_MS = 5500;
const MAX_HTML_BYTES = 512 * 1024;

function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split('.').map((part) => Number.parseInt(part, 10));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }

  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a === 169 && b === 254) return true; // Link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 192 && b === 0 && (parts[2] === 0 || parts[2] === 2)) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a >= 224) return true; // Multicast / reserved
  return false;
}

function isPrivateIpAddress(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (net.isIPv4(normalized)) {
    return isPrivateIPv4(normalized);
  }
  if (!net.isIPv6(normalized)) {
    return true;
  }

  if (normalized === '::' || normalized === '::1') return true;
  if (normalized.startsWith('::ffff:')) {
    const mapped = normalized.slice(7);
    if (net.isIPv4(mapped)) return isPrivateIPv4(mapped);
  }
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // ULA
  if (normalized.startsWith('fe8') || normalized.startsWith('fe9') || normalized.startsWith('fea') || normalized.startsWith('feb')) {
    return true; // Link-local
  }
  if (normalized.startsWith('ff')) return true; // Multicast
  return false;
}

async function assertSafePublicUrl(rawUrl: string): Promise<URL | null> {
  const sanitized = sanitizeWebUrl(rawUrl, false);
  if (!sanitized) return null;

  let parsed: URL;
  try {
    parsed = new URL(sanitized);
  } catch {
    return null;
  }

  if (parsed.username || parsed.password) return null;
  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') return null;

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return null;
  }

  if (net.isIP(host)) {
    return isPrivateIpAddress(host) ? null : parsed;
  }

  try {
    const records = await dns.lookup(host, { all: true });
    if (!records.length || records.some((record) => isPrivateIpAddress(record.address))) {
      return null;
    }
  } catch {
    return null;
  }

  return parsed;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : '';
    });
}

function cleanText(value: string | null | undefined, maxLength: number): string | null {
  if (!value) return null;
  const decoded = decodeHtmlEntities(value).replace(/\s+/g, ' ').trim();
  if (!decoded) return null;
  return decoded.length > maxLength ? `${decoded.slice(0, maxLength - 1).trimEnd()}…` : decoded;
}

function parseTagAttributes(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrPattern = /([a-zA-Z0-9:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g;
  let match: RegExpExecArray | null;
  while ((match = attrPattern.exec(tag)) !== null) {
    const key = match[1].toLowerCase();
    const val = match[2] ?? match[3] ?? match[4] ?? '';
    attrs[key] = val;
  }
  return attrs;
}

function isGenericPlaceholderImage(imageUrl: string): boolean {
  const lower = imageUrl.toLowerCase();
  return (
    lower.includes('static.licdn.com/aero-v1/') ||
    lower.includes('static.licdn.com/sc/h/')
  );
}

function resolveSafeImageUrl(raw: string | null | undefined, baseUrl: string): string | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const candidate = new URL(decodeHtmlEntities(raw.trim()), baseUrl).toString();
    return sanitizeWebUrl(candidate, false);
  } catch {
    return null;
  }
}

function collectJsonLdImages(node: unknown, out: string[]): void {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) collectJsonLdImages(item, out);
    return;
  }

  const record = node as Record<string, unknown>;
  if (Array.isArray(record['@graph'])) {
    collectJsonLdImages(record['@graph'], out);
  }

  // Only inspect posting/article image fields; avoid grabbing author avatar as the post image.
  const img = record.image;
  if (typeof img === 'string') {
    out.push(img);
  } else if (Array.isArray(img)) {
    for (const entry of img) {
      if (typeof entry === 'string') out.push(entry);
      else if (entry && typeof entry === 'object' && typeof (entry as Record<string, unknown>).url === 'string') {
        out.push((entry as Record<string, string>).url);
      }
    }
  } else if (img && typeof img === 'object' && typeof (img as Record<string, unknown>).url === 'string') {
    out.push((img as Record<string, string>).url);
  }

  if (record.sharedContent && typeof record.sharedContent === 'object') {
    collectJsonLdImages(record.sharedContent, out);
  }
}

function extractJsonLdMetadata(html: string): {
  title: string | null;
  description: string | null;
  images: string[];
} {
  const images: string[] = [];
  let title: string | null = null;
  let description: string | null = null;

  const scriptPattern = /<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;
  while ((match = scriptPattern.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(match[1]) as Record<string, unknown> | Array<Record<string, unknown>>;
      const nodes = Array.isArray(parsed) ? parsed : [parsed];
      for (const node of nodes) {
        if (!node || typeof node !== 'object') continue;
        if (!title && typeof node.headline === 'string') title = node.headline;
        if (!title && typeof node.name === 'string') title = node.name;
        if (!description && typeof node.articleBody === 'string') description = node.articleBody;
        if (!description && typeof node.description === 'string') description = node.description;
        collectJsonLdImages(node, images);
      }
    } catch {
      // Ignore malformed JSON-LD blocks on third-party pages.
    }
  }

  return { title, description, images };
}

function extractHeadMetadata(html: string, baseUrl: string) {
  const headEnd = html.search(/<\/head>/i);
  const headSlice = headEnd !== -1 ? html.slice(0, headEnd + 7) : html.slice(0, MAX_HTML_BYTES);
  const metaSearchSlice = html.slice(0, Math.min(html.length, MAX_HTML_BYTES));

  const metaByKey = new Map<string, string>();
  const metaTagPattern = /<meta\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
  let match: RegExpExecArray | null;
  while ((match = metaTagPattern.exec(headSlice)) !== null) {
    const attrs = parseTagAttributes(match[0]);
    const key = (attrs.property || attrs.name || attrs.itemprop || '').toLowerCase().trim();
    const content = attrs.content?.trim();
    if (key && content && !metaByKey.has(key)) {
      metaByKey.set(key, content);
    }
  }

  let linkImageSrc: string | null = null;
  const linkTagPattern = /<link\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
  while ((match = linkTagPattern.exec(headSlice)) !== null) {
    const attrs = parseTagAttributes(match[0]);
    if ((attrs.rel || '').toLowerCase().split(/\s+/).includes('image_src') && attrs.href) {
      linkImageSrc = attrs.href;
      break;
    }
  }

  const jsonLd = extractJsonLdMetadata(metaSearchSlice);
  const titleMatch = headSlice.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const rawTitle =
    metaByKey.get('og:title') ||
    metaByKey.get('twitter:title') ||
    jsonLd.title ||
    titleMatch?.[1] ||
    null;

  const rawDescription =
    metaByKey.get('og:description') ||
    metaByKey.get('twitter:description') ||
    metaByKey.get('description') ||
    jsonLd.description ||
    null;

  const rawSiteName = metaByKey.get('og:site_name') || null;

  const rawImageCandidates = [
    metaByKey.get('og:image:secure_url'),
    metaByKey.get('og:image'),
    metaByKey.get('twitter:image'),
    metaByKey.get('twitter:image:src'),
    linkImageSrc,
    metaByKey.get('image'),
    ...jsonLd.images,
  ];

  const resolvedImages = rawImageCandidates
    .map((candidate) => resolveSafeImageUrl(candidate, baseUrl))
    .filter((img): img is string => Boolean(img));

  // Prefer genuine post media over generic static platform placeholders (e.g. LinkedIn's fallback logo).
  const resolvedImage =
    resolvedImages.find((img) => !isGenericPlaceholderImage(img)) || null;

  return {
    title: cleanText(rawTitle, 240),
    description: cleanText(rawDescription, 600),
    siteName: cleanText(rawSiteName, 120),
    image: resolvedImage,
  };
}

function looksLikeLoginWall(platform: string, title: string | null, finalUrl: string): boolean {
  const lowerTitle = (title || '').toLowerCase();
  const lowerFinal = finalUrl.toLowerCase();

  if (platform === 'LinkedIn') {
    if (
      lowerFinal.includes('/authwall') ||
      lowerFinal.includes('/login') ||
      lowerFinal.includes('/uas/login') ||
      /^(sign in|sign up|join linkedin|linkedin login)/i.test(lowerTitle)
    ) {
      return true;
    }
  }

  if (platform === 'X (Twitter)' && /^log in to x/i.test(lowerTitle)) {
    return true;
  }

  return false;
}

async function fetchWithSafeRedirects(startUrl: URL): Promise<{ response: Response; finalUrl: string }> {
  let current = startUrl;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const response = await fetch(current.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        Accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) {
        return { response, finalUrl: current.toString() };
      }
      const nextUrl = await assertSafePublicUrl(new URL(location, current).toString());
      if (!nextUrl) {
        throw new Error('Blocked unsafe redirect destination.');
      }
      current = nextUrl;
      continue;
    }

    return { response, finalUrl: current.toString() };
  }

  throw new Error('Too many redirects while fetching post preview.');
}

async function readHeadHtmlLimited(response: Response): Promise<string> {
  if (!response.body) return '';
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let html = '';
  let totalBytes = 0;

  try {
    while (totalBytes < MAX_HTML_BYTES) {
      const { value, done } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      html += decoder.decode(value, { stream: true });
      const headEnd = html.search(/<\/head>/i);
      // Read past </head> enough to capture early <body> JSON-LD (e.g. LinkedIn SocialMediaPosting).
      if (headEnd !== -1 && html.length >= headEnd + 96 * 1024) {
        break;
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }

  html += decoder.decode();
  return html;
}

async function tryYouTubeOEmbed(postUrl: string): Promise<{
  title: string | null;
  author: string | null;
  image: string | null;
} | null> {
  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(postUrl)}&format=json`;
    const res = await fetch(oembedUrl, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      title?: string;
      author_name?: string;
      thumbnail_url?: string;
    };
    return {
      title: cleanText(data.title, 240),
      author: cleanText(data.author_name, 120),
      image: sanitizeWebUrl(data.thumbnail_url, false),
    };
  } catch {
    return null;
  }
}

export async function extractPostLinkPreview(rawUrl: string): Promise<PostPreviewResult> {
  const safeUrl = await assertSafePublicUrl(rawUrl);
  if (!safeUrl) {
    throw new Error('Please enter a valid public http:// or https:// URL.');
  }

  const normalizedUrl = safeUrl.toString();
  const { platform, siteName } = detectPostPlatform(normalizedUrl);

  if (platform === 'YouTube') {
    const yt = await tryYouTubeOEmbed(normalizedUrl);
    if (yt && yt.title) {
      return {
        postUrl: normalizedUrl,
        platform,
        siteName,
        previewTitle: yt.title,
        previewDescription: yt.author ? `Video by ${yt.author}` : null,
        previewImage: yt.image,
        fetchStatus: 'ok',
        statusMessage: 'Loaded video preview from YouTube.',
      };
    }
  }

  try {
    const { response, finalUrl } = await fetchWithSafeRedirects(safeUrl);

    if (response.status === 401 || response.status === 403 || response.status === 429 || response.status === 999) {
      return {
        postUrl: normalizedUrl,
        platform,
        siteName,
        previewTitle: null,
        previewDescription: null,
        previewImage: null,
        fetchStatus: 'blocked',
        statusMessage: `${platform} did not expose automatic preview metadata for this link. The link will still display as a ${platform} card, and you can optionally add a headline or summary below.`,
      };
    }

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('text/html') && !contentType.includes('application/xhtml+xml')) {
      return {
        postUrl: normalizedUrl,
        platform,
        siteName,
        previewTitle: null,
        previewDescription: null,
        previewImage: null,
        fetchStatus: 'partial',
        statusMessage: 'This URL points to a non-HTML resource. You can add an optional headline or note below.',
      };
    }

    const html = await readHeadHtmlLimited(response);
    const meta = extractHeadMetadata(html, finalUrl);

    if (looksLikeLoginWall(platform, meta.title, finalUrl)) {
      return {
        postUrl: normalizedUrl,
        platform,
        siteName: meta.siteName || siteName,
        previewTitle: null,
        previewDescription: null,
        previewImage: null,
        fetchStatus: 'blocked',
        statusMessage: `${platform} returned a sign-in gate instead of post metadata. You can optionally enter a headline/summary below or share the direct link as-is.`,
      };
    }

    const hasMetadata = Boolean(meta.title || meta.description || meta.image);
    const hostFallback = getUrlHostname(normalizedUrl) || siteName;

    return {
      postUrl: normalizedUrl,
      platform,
      siteName: meta.siteName || siteName || hostFallback,
      previewTitle: meta.title,
      previewDescription: meta.description,
      previewImage: meta.image,
      fetchStatus: meta.title ? 'ok' : hasMetadata ? 'partial' : 'blocked',
      statusMessage: meta.title
        ? `Preview metadata fetched from ${meta.siteName || siteName}.`
        : hasMetadata
          ? 'Partial preview metadata fetched. You can adjust details below if needed.'
          : `${platform} did not provide preview tags for this link. You can still share it directly or add a custom headline/summary.`,
    };
  } catch {
    return {
      postUrl: normalizedUrl,
      platform,
      siteName,
      previewTitle: null,
      previewDescription: null,
      previewImage: null,
      fetchStatus: 'blocked',
      statusMessage: `Could not reach ${platform} automatically to read metadata. The link can still be saved and shared directly.`,
    };
  }
}
