import { Client } from '@notionhq/client';
import type { SourceMeta, EnrichedHighlight } from '../lib/note-template.js';

const notion = new Client({ auth: process.env.NOTION_API_KEY });
const DATABASE_ID = process.env.NOTION_DATABASE_ID ?? '';

/**
 * Find an existing Notion page for this source (by title match).
 * Returns the page ID or null.
 */
async function findPage(title: string): Promise<string | null> {
  if (!DATABASE_ID) return null;

  const response = await notion.databases.query({
    database_id: DATABASE_ID,
    filter: {
      property: 'Title',
      title: { equals: title },
    },
  });

  return response.results[0]?.id ?? null;
}

/** Collect all tags from highlights into a unique sorted list. */
function collectTags(highlights: EnrichedHighlight[]): string[] {
  const set = new Set<string>();
  for (const h of highlights) h.tags.forEach((t) => set.add(t));
  return [...set].sort();
}

/** Build Notion block children for a single highlight. */
function highlightToBlocks(h: EnrichedHighlight) {
  const date = h.capturedAt.split('T')[0];

  const blocks: any[] = [
    // Heading
    {
      object: 'block',
      type: 'heading_2',
      heading_2: {
        rich_text: [{ type: 'text', text: { content: `Highlight — ${date}` } }],
      },
    },
    // Quote
    {
      object: 'block',
      type: 'quote',
      quote: {
        rich_text: [{ type: 'text', text: { content: h.text } }],
      },
    },
    // Summary
    {
      object: 'block',
      type: 'paragraph',
      paragraph: {
        rich_text: [
          { type: 'text', text: { content: 'Summary: ' }, annotations: { bold: true } },
          { type: 'text', text: { content: h.summary } },
        ],
      },
    },
  ];

  if (h.tags.length > 0) {
    blocks.push({
      object: 'block',
      type: 'paragraph',
      paragraph: {
        rich_text: [
          { type: 'text', text: { content: 'Tags: ' }, annotations: { bold: true } },
          { type: 'text', text: { content: h.tags.map((t) => `#${t}`).join(' ') } },
        ],
      },
    });
  }

  if (h.relatedNotes && h.relatedNotes.length > 0) {
    blocks.push({
      object: 'block',
      type: 'paragraph',
      paragraph: {
        rich_text: [
          { type: 'text', text: { content: 'Related: ' }, annotations: { bold: true } },
          { type: 'text', text: { content: h.relatedNotes.join(', ') } },
        ],
      },
    });
  }

  // Divider
  blocks.push({ object: 'block', type: 'divider', divider: {} });

  return blocks;
}

/**
 * Creates or updates a Notion page for the given source.
 * Appends highlight blocks to existing pages.
 */
export async function upsertPage(
  source: SourceMeta,
  highlights: EnrichedHighlight[]
): Promise<string> {
  if (!DATABASE_ID || !process.env.NOTION_API_KEY) {
    console.warn('[notion] NOTION_API_KEY or NOTION_DATABASE_ID not set — skipping');
    return 'skipped';
  }

  const allTags = collectTags(highlights);
  const blocks = highlights.flatMap(highlightToBlocks);

  const existingId = await findPage(source.title);

  if (existingId) {
    // Update tags property
    await notion.pages.update({
      page_id: existingId,
      properties: {
        Tags: {
          multi_select: allTags.map((t) => ({ name: t })),
        },
      },
    });

    // Append highlight blocks
    await notion.blocks.children.append({
      block_id: existingId,
      children: blocks,
    });

    return existingId;
  }

  // Create new page
  const properties: Record<string, any> = {
    Title: { title: [{ text: { content: source.title } }] },
    'Source Type': { select: { name: source.sourceType } },
    'Date Captured': { date: { start: new Date().toISOString().split('T')[0] } },
    Tags: { multi_select: allTags.map((t) => ({ name: t })) },
  };

  if (source.author) {
    properties['Author'] = { rich_text: [{ text: { content: source.author } }] };
  }

  if (source.url) {
    properties['URL'] = { url: source.url };
  }

  const page = await notion.pages.create({
    parent: { database_id: DATABASE_ID },
    properties,
    children: blocks,
  });

  return page.id;
}
