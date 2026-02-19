const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';
const API_SECRET = import.meta.env.VITE_API_SECRET ?? '';

function authHeaders(): HeadersInit {
  return API_SECRET ? { Authorization: `Bearer ${API_SECRET}` } : {};
}

export interface SourceMeta {
  title: string;
  author?: string;
  sourceType: 'Book' | 'Magazine' | 'Article' | 'Post';
}

export interface EnrichedHighlight {
  text: string;
  summary: string;
  tags: string[];
  capturedAt: string;
  relatedNotes?: string[];
}

export interface IngestPhotoResult {
  message: string;
  highlights: EnrichedHighlight[];
  obsidianPath: string;
  notionId: string;
}

export interface IngestTextResult {
  message: string;
  highlight: EnrichedHighlight;
  obsidianPath: string;
  notionId: string;
}

/** Upload a photo capture to the processing API. */
export async function ingestPhoto(
  image: File,
  source: SourceMeta
): Promise<IngestPhotoResult> {
  const fd = new FormData();
  fd.append('image', image);
  fd.append('title', source.title);
  if (source.author) fd.append('author', source.author);
  fd.append('sourceType', source.sourceType);

  const res = await fetch(`${API_BASE}/api/ingest/photo`, {
    method: 'POST',
    headers: authHeaders(),
    body: fd,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? 'Upload failed');
  }

  return res.json();
}

/** Send a text highlight to the processing API. */
export async function ingestText(payload: {
  text: string;
  url?: string;
  pageTitle?: string;
  author?: string;
  sourceType?: SourceMeta['sourceType'];
  title?: string;
}): Promise<IngestTextResult> {
  const res = await fetch(`${API_BASE}/api/ingest/text`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? 'Ingest failed');
  }

  return res.json();
}

/** Fetch all existing sources for duplicate detection. */
export async function getSources() {
  const res = await fetch(`${API_BASE}/api/sources`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error('Failed to fetch sources');
  return res.json() as Promise<{ sources: Array<{ type: string; title: string; path: string }> }>;
}
