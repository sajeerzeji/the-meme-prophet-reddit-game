import { redis, media } from '@devvit/web/server';
import { MEME_MANIFEST } from './memeManifest';

export type Template = {
  id: string;
  name: string;
  // Primary source URL (from provider)
  url: string;
  // Optional fallback sources (e.g., mirrors)
  fallbacks?: string[];
};

export type ReadyImage = { id: number; url: string; description: string };

const POOL_CACHE_KEY = 'meme:template_pool:v1';
const POOL_TTL_MS = 24 * 60 * 60 * 1000; // 24h

const MEDIA_URL_CACHE_PREFIX = 'template:mediaUrl:'; // MEDIA_URL_CACHE_PREFIX + <id>
const MEDIA_URL_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

// Fallback templates if provider fetch fails
const FALLBACK_TEMPLATES: Template[] = [
  { id: '30b1gx', name: 'Drake Hotline Bling', url: 'https://i.imgflip.com/30b1gx.jpg', fallbacks: ['https://i.imgur.com/wMGKQYt.jpg'] },
  { id: '26am', name: 'Distracted Boyfriend', url: 'https://i.imgflip.com/26am.jpg', fallbacks: ['https://i.imgur.com/2GNCdQx.jpg'] },
  { id: '1g8my4', name: 'Expanding Brain', url: 'https://i.imgflip.com/1g8my4.jpg', fallbacks: ['https://i.imgur.com/kFzqDQz.jpg'] },
  { id: '1ur9b0', name: 'Two Buttons', url: 'https://i.imgflip.com/1ur9b0.jpg', fallbacks: ['https://i.imgur.com/QBJUyxX.jpg'] },
  { id: '1bij', name: 'One Does Not Simply', url: 'https://i.imgflip.com/1bij.jpg', fallbacks: ['https://i.imgur.com/3cpAS6L.jpg'] },
  { id: '1otk96', name: 'Change My Mind', url: 'https://i.imgflip.com/1otk96.jpg', fallbacks: ['https://i.imgur.com/lFOj8oz.jpg'] },
  { id: '9ehk', name: 'Disaster Girl', url: 'https://i.imgflip.com/9ehk.jpg', fallbacks: ['https://i.imgur.com/9nohQh4.jpg'] },
  { id: '1ihzfe', name: 'Roll Safe Think About It', url: 'https://i.imgflip.com/1ihzfe.jpg' },
  { id: '261o3j', name: 'Hide the Pain Harold', url: 'https://i.imgflip.com/261o3j.jpg' },
  { id: '1c1uej', name: 'Leonardo Dicaprio Cheers', url: 'https://i.imgflip.com/1c1uej.jpg' },
  { id: '3lmzyx', name: 'Bernie I Am Once Again Asking', url: 'https://i.imgflip.com/3lmzyx.jpg' },
  { id: '5c7lwq', name: 'Bernie Sanders', url: 'https://i.imgflip.com/5c7lwq.png' },
];

async function fetchImgflipPool(): Promise<Template[]> {
  const resp = await fetch('https://api.imgflip.com/get_memes');
  const data: any = await resp.json().catch(() => ({ success: false }));
  if (!data || data.success !== true) throw new Error('Failed to fetch Imgflip templates');
  const memes = (data.data?.memes ?? []) as Array<{ id: string; name: string; url: string }>;
  // Normalize and cap to 200 for now
  const normalized: Template[] = memes.slice(0, 200).map((m) => ({ id: m.id, name: m.name, url: m.url }));
  return normalized;
}

export async function getTemplatePool(): Promise<Template[]> {
  // If local manifest is present and non-empty, prefer it entirely
  if (Array.isArray(MEME_MANIFEST) && MEME_MANIFEST.length > 0) {
    const localPool: Template[] = MEME_MANIFEST.map((m) => ({
      id: String(m.id ?? m.file ?? m.name),
      name: m.name,
      url: `memes/${m.file}`,
    }));
    return localPool;
  }

  const cached = await redis.get(POOL_CACHE_KEY);
  if (cached) {
    try {
      return JSON.parse(cached) as Template[];
    } catch {
      // fall through
    }
  }
  let pool: Template[];
  try {
    pool = await fetchImgflipPool();
    // Ensure minimum size by appending fallbacks if provider returns fewer than desired
    if (pool.length < FALLBACK_TEMPLATES.length) {
      const map = new Map(pool.map((t) => [t.id, t]));
      for (const f of FALLBACK_TEMPLATES) {
        if (!map.has(f.id)) pool.push(f);
      }
    }
  } catch {
    pool = FALLBACK_TEMPLATES;
  }
  await redis.set(POOL_CACHE_KEY, JSON.stringify(pool), { expiration: new Date(Date.now() + POOL_TTL_MS) });
  return pool;
}

async function uploadWithRetry(urls: string[], attempts = 3): Promise<string> {
  let delay = 500;
  const errors: unknown[] = [];
  for (const src of urls) {
    for (let i = 0; i < attempts; i++) {
      try {
        const asset = await media.upload({ url: src, type: 'image' });
        return asset.mediaUrl;
      } catch (e) {
        errors.push(e);
        await new Promise((r) => setTimeout(r, delay));
        delay *= 2;
      }
    }
  }
  throw new Error('All upload attempts failed: ' + errors.map((e) => (e as Error)?.message).join('; '));
}

export async function getOrUploadTemplate(t: Template): Promise<ReadyImage> {
  // If URL points to local public asset, just return it (no upload)
  if (t.url.startsWith('memes/')) {
    return { id: Number(t.id) || Math.abs(hash(t.id)), url: `/${t.url}`, description: t.name };
  }
  const key = MEDIA_URL_CACHE_PREFIX + t.id;
  const cached = await redis.get(key);
  if (cached) {
    return { id: Number(t.id) || Math.abs(hash(t.id)), url: cached, description: t.name };
  }
  const candidates = [t.url, ...(t.fallbacks ?? [])];
  const mediaUrl = await uploadWithRetry(candidates, 3);
  await redis.set(key, mediaUrl, { expiration: new Date(Date.now() + MEDIA_URL_TTL_MS) });
  return { id: Number(t.id) || Math.abs(hash(t.id)), url: mediaUrl, description: t.name };
}

export async function ensureReadyImages(count: number): Promise<ReadyImage[]> {
  const pool = await getTemplatePool();
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const out: ReadyImage[] = [];
  let idx = 0;
  const maxTries = Math.min(pool.length, count * 8);
  while (out.length < count && idx < maxTries) {
    const t = shuffled[idx % shuffled.length];
    idx++;
    if (!t) continue;
    try {
      const ready = await getOrUploadTemplate(t);
      if (!out.find((x) => x.id === ready.id)) out.push(ready);
    } catch {
      // skip and continue to next template
    }
  }
  if (out.length < count) {
    throw new Error(`Failed to prepare ${count} images; only got ${out.length}`);
  }
  return out;
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h << 5) - h + s.charCodeAt(i);
    h |= 0;
  }
  return h;
}
