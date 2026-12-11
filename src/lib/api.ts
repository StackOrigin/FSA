import { buildApiUrl, buildSiteDataUrl, buildUploadUrl, NIVAKSHA_CONFIG } from './nivaksha-config';

/**
 * Nivaksha API client helpers
 * All responses use the envelope: { ok: true, data: ... } or { ok: false, error: { code, message } }
 */

interface NivakshaResponse<T> {
  ok: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}

/**
 * Unwrap the Nivaksha response envelope and return just the data
 */
function unwrap<T>(res: Response, data: NivakshaResponse<T>): T {
  if (!res.ok || !data.ok) {
    const message = data.error?.message || `Request failed: ${res.status}`;
    throw new Error(message);
  }
  return data.data as T;
}

/**
 * GET a public module endpoint
 * @param module - The module name (notices, events, albums, etc.)
 * @param params - Optional query parameters
 */
export async function apiGet<T>(module: string, params: Record<string, string | number | undefined> = {}): Promise<T> {
  const url = buildApiUrl(module, params);
  const res = await fetch(url);
  const data = await res.json() as NivakshaResponse<T>;
  return unwrap(res, data);
}

/**
 * GET site data (home page content, school info, etc.)
 */
export async function getSiteData<T>(): Promise<T> {
  const url = buildSiteDataUrl();
  const res = await fetch(url);
  const data = await res.json() as NivakshaResponse<T>;
  return unwrap(res, data);
}

/**
 * GET site data for a specific school
 */
export async function getSchoolSiteData<T>(schoolId: string = NIVAKSHA_CONFIG.schoolId): Promise<T> {
  const url = `${NIVAKSHA_CONFIG.baseUrl}/schools/${schoolId}/site-data?school=${schoolId}`;
  const res = await fetch(url);
  const data = await res.json() as NivakshaResponse<T>;
  return unwrap(res, data);
}

/**
 * POST to a public module endpoint (e.g., inquiries)
 * @param module - The module name (inquiries)
 * @param body - Request body
 */
export async function apiPost<T>(module: string, body: unknown): Promise<T> {
  const url = buildApiUrl(module);
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json() as NivakshaResponse<T>;
  return unwrap(res, data);
}

/**
 * Submit a contact or admission inquiry
 */
export async function submitInquiry(body: {
  type: 'admission' | 'contact';
  fullName: string;
  email: string;
  phone?: string;
  message?: string;
  studentName?: string;
  guardianName?: string;
  grade?: string;
  previousSchool?: string;
  subject?: string;
}): Promise<{ id: string; schoolId: string; status: string; createdAt: string }> {
  return apiPost('inquiries', body);
}

export type GalleryImage = {
  id: string;
  src: string;
  alt: string;
  category: string;
  year: number;
  order: number;
};

export type GalleryCategory = {
  id: string;
  name: string;
  images: GalleryImage[];
};

export type GalleryYearGroup = {
  year: number;
  categories: GalleryCategory[];
  items: GalleryImage[];
};

export type GalleryVideo = {
  id: string;
  title: string;
  thumbnail?: string;
  embedUrl: string;
  watchUrl?: string;
  provider?: string;
  orientation?: string;
};

export type SiteFeatures = {
  gallery?: boolean;
  videos?: boolean;
};

export type PublicGalleryPayload = {
  gallery: GalleryYearGroup[];
  galleryYears: number[];
  videos: GalleryVideo[];
  features: SiteFeatures;
};

let siteDataCache: Promise<any> | null = null;

export async function getCachedSiteData<T = any>(): Promise<T> {
  if (!siteDataCache) {
    siteDataCache = getSchoolSiteData<T>().catch((error) => {
      siteDataCache = null;
      throw error;
    });
  }
  return siteDataCache;
}

function normalizeGalleryImage(item: any, index: number, fallbackYear?: number): GalleryImage | null {
  const src = String(item?.src ?? item?.url ?? item?.imageUrl ?? '');
  if (!src) return null;
  return {
    id: String(item?.id ?? src ?? `gallery-${index}`),
    src,
    alt: String(item?.alt ?? item?.title ?? ''),
    category: String(item?.category ?? ''),
    year: Number(item?.year ?? fallbackYear ?? 0),
    order: Number(item?.order ?? index),
  };
}

function normalizeGalleryTree(data: any): GalleryYearGroup[] {
  const tree = Array.isArray(data?.gallery) ? data.gallery : [];
  return tree
    .map((group: any) => {
      const year = Number(group?.year);
      const categories = (Array.isArray(group?.categories) ? group.categories : [])
        .map((category: any) => {
          const name = String(category?.name ?? '');
          const images = (Array.isArray(category?.images) ? category.images : [])
            .map((image: any, index: number) => normalizeGalleryImage(image, index, year))
            .filter((image: GalleryImage | null): image is GalleryImage => Boolean(image))
            .sort((a: GalleryImage, b: GalleryImage) => a.order - b.order);
          return {
            id: String(category?.id ?? name),
            name,
            images,
          };
        })
        .filter((category: GalleryCategory) => category.name);
      const items = (Array.isArray(group?.items) ? group.items : categories.flatMap((category: GalleryCategory) => category.images))
        .map((image: any, index: number) => normalizeGalleryImage(image, index, year))
        .filter((image: GalleryImage | null): image is GalleryImage => Boolean(image))
        .sort((a: GalleryImage, b: GalleryImage) => a.order - b.order);
      return { year, categories, items };
    })
    .filter((group: GalleryYearGroup) => Number.isFinite(group.year));
}

/**
 * Fetch the nested public gallery payload from site-data.
 */
export async function getPublicGallery(): Promise<PublicGalleryPayload> {
  const data = await getCachedSiteData<any>();
  const gallery = normalizeGalleryTree(data);
  const galleryYears = Array.isArray(data?.galleryYears) && data.galleryYears.length
    ? data.galleryYears.map((year: unknown) => Number(year)).filter((year: number) => Number.isFinite(year))
    : gallery.map((group) => group.year);
  const videos = (Array.isArray(data?.videos) ? data.videos : [])
    .map((video: any, index: number) => ({
      id: String(video?.id ?? video?.embedUrl ?? video?.url ?? `video-${index}`),
      title: String(video?.title ?? ''),
      thumbnail: video?.thumbnail ? String(video.thumbnail) : '',
      embedUrl: String(video?.embedUrl ?? video?.src ?? video?.url ?? ''),
      watchUrl: String(video?.watchUrl ?? ''),
      provider: String(video?.provider ?? ''),
      orientation: String(video?.orientation ?? 'landscape'),
    }))
    .filter((video: GalleryVideo) => video.embedUrl);

  return {
    gallery,
    galleryYears,
    videos,
    features: data?.features ?? {},
  };
}

/**
 * Flat fallback for older surfaces such as the homepage preview.
 */
export async function getGalleryItems(): Promise<GalleryImage[]> {
  const payload = await getPublicGallery();
  const latest = payload.gallery.find((group) => group.items.length > 0) ?? payload.gallery[0];
  if (latest?.items?.length) return latest.items;
  const data = await getCachedSiteData<any>();
  const items = data?.galleryItems ?? [];
  return Array.isArray(items)
    ? items
        .map((item: any, index: number) => normalizeGalleryImage(item, index))
        .filter((item: GalleryImage | null): item is GalleryImage => Boolean(item))
    : [];
}

/**
 * Resolve an upload path returned by the API to a full URL
 */
export function resolveUploadUrl(path: string): string {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  if (path.startsWith('/uploads/')) {
    return buildUploadUrl(path);
  }
  if (path.startsWith('/api/uploads/')) {
    return `${NIVAKSHA_CONFIG.baseUrl.replace(/\/api$/, '')}${path}`;
  }
  return path;
}