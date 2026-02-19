import { Hono } from 'hono';
import { extractHighlightsFromImage, enrichHighlight } from '../services/gemini.js';
import { upsertNote } from '../services/obsidian.js';
import { upsertPage } from '../services/notion.js';
import { findRelatedNotes, storeNoteEmbedding } from '../services/embeddings.js';
import type { SourceMeta, EnrichedHighlight } from '../lib/note-template.js';

export const ingestPhotoRoute = new Hono();

/**
 * POST /api/ingest/photo
 *
 * Accepts multipart/form-data:
 *   - image: File (JPEG/PNG/WEBP of the highlighted page)
 *   - title: string (source title)
 *   - author: string (optional)
 *   - sourceType: "Book" | "Magazine" | "Article" | "Post"
 */
ingestPhotoRoute.post('/', async (c) => {
  let formData: FormData;
  try {
    formData = await c.req.formData();
  } catch {
    return c.json({ error: 'Expected multipart/form-data' }, 400);
  }

  const imageFile = formData.get('image') as File | null;
  const title = formData.get('title') as string | null;
  const author = (formData.get('author') as string | null) ?? undefined;
  const sourceType = (formData.get('sourceType') as string | null) ?? 'Book';

  if (!imageFile || !title) {
    return c.json({ error: 'Missing required fields: image, title' }, 400);
  }

  const validTypes = ['Book', 'Magazine', 'Article', 'Post'] as const;
  if (!validTypes.includes(sourceType as any)) {
    return c.json({ error: `sourceType must be one of: ${validTypes.join(', ')}` }, 400);
  }

  // Read image as base64
  const arrayBuffer = await imageFile.arrayBuffer();
  const imageBase64 = Buffer.from(arrayBuffer).toString('base64');
  const mimeType = imageFile.type || 'image/jpeg';

  // 1. Extract highlights via Gemini Vision
  let rawHighlights: string[];
  try {
    rawHighlights = await extractHighlightsFromImage(imageBase64, mimeType);
  } catch (e) {
    console.error('[ingest-photo] Gemini Vision error:', e);
    return c.json({ error: 'Failed to extract highlights from image' }, 500);
  }

  if (rawHighlights.length === 0) {
    return c.json({ message: 'No highlighted text detected in image', highlights: [] });
  }

  const source: SourceMeta = {
    title,
    author,
    sourceType: sourceType as SourceMeta['sourceType'],
  };

  // 2. Enrich each highlight
  const enriched: EnrichedHighlight[] = await Promise.all(
    rawHighlights.map(async (text) => {
      const { tags, summary } = await enrichHighlight(text);
      const relatedNotes = await findRelatedNotes(text);
      return {
        text,
        summary,
        tags,
        capturedAt: new Date().toISOString(),
        relatedNotes,
      };
    })
  );

  // 3. Write to Obsidian
  let obsidianPath = '';
  try {
    obsidianPath = await upsertNote(source, enriched);
  } catch (e) {
    console.error('[ingest-photo] Obsidian write error:', e);
  }

  // 4. Write to Notion
  let notionId = '';
  try {
    notionId = await upsertPage(source, enriched);
  } catch (e) {
    console.error('[ingest-photo] Notion write error:', e);
  }

  // 5. Store embeddings (Phase 2 no-op)
  for (const h of enriched) {
    await storeNoteEmbedding(title, h.text).catch(() => {});
  }

  return c.json({
    message: 'Highlights ingested successfully',
    highlights: enriched,
    obsidianPath,
    notionId,
  });
});
