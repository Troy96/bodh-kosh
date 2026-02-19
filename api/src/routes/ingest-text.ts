import { Hono } from 'hono';
import { enrichHighlight } from '../services/gemini.js';
import { upsertNote } from '../services/obsidian.js';
import { upsertPage } from '../services/notion.js';
import { findRelatedNotes, storeNoteEmbedding } from '../services/embeddings.js';
import type { SourceMeta, EnrichedHighlight } from '../lib/note-template.js';

export const ingestTextRoute = new Hono();

interface IngestTextBody {
  text: string;
  url?: string;
  pageTitle?: string;
  author?: string;
  sourceType?: 'Book' | 'Magazine' | 'Article' | 'Post';
  // Allow overriding the note title (useful for books when used from extension)
  title?: string;
}

/**
 * POST /api/ingest/text
 *
 * Accepts JSON:
 *   - text: string (the selected/captured text)
 *   - url: string (optional, source URL)
 *   - pageTitle: string (optional, page/article title)
 *   - author: string (optional)
 *   - sourceType: "Book" | "Magazine" | "Article" | "Post" (default: "Article")
 *   - title: string (optional override for note title; defaults to pageTitle)
 */
ingestTextRoute.post('/', async (c) => {
  let body: IngestTextBody;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Expected JSON body' }, 400);
  }

  const { text, url, pageTitle, author, sourceType = 'Article', title } = body;

  if (!text || text.trim().length === 0) {
    return c.json({ error: 'Missing required field: text' }, 400);
  }

  const noteTitle = title ?? pageTitle ?? url ?? 'Untitled';

  const source: SourceMeta = {
    title: noteTitle,
    author,
    sourceType: sourceType as SourceMeta['sourceType'],
    url,
  };

  // 1. Enrich highlight (no OCR step needed)
  let enriched: EnrichedHighlight;
  try {
    const { tags, summary } = await enrichHighlight(text);
    const relatedNotes = await findRelatedNotes(text);
    enriched = {
      text,
      summary,
      tags,
      capturedAt: new Date().toISOString(),
      relatedNotes,
    };
  } catch (e) {
    console.error('[ingest-text] Enrichment error:', e);
    return c.json({ error: 'Failed to enrich highlight' }, 500);
  }

  // 2. Write to Obsidian
  let obsidianPath = '';
  try {
    obsidianPath = await upsertNote(source, [enriched]);
  } catch (e) {
    console.error('[ingest-text] Obsidian write error:', e);
  }

  // 3. Write to Notion
  let notionId = '';
  try {
    notionId = await upsertPage(source, [enriched]);
  } catch (e) {
    console.error('[ingest-text] Notion write error:', e);
  }

  // 4. Store embedding (Phase 2 no-op)
  await storeNoteEmbedding(noteTitle, text).catch(() => {});

  return c.json({
    message: 'Highlight ingested successfully',
    highlight: enriched,
    obsidianPath,
    notionId,
  });
});
