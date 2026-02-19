export interface SourceMeta {
  title: string;
  author?: string;
  sourceType: 'Book' | 'Magazine' | 'Article' | 'Post';
  url?: string;
}

export interface EnrichedHighlight {
  text: string;
  summary: string;
  tags: string[];
  capturedAt: string; // ISO date string
  relatedNotes?: string[]; // [[WikiLink]] style
}

/** Returns the vault-relative file path for a given source. */
export function getFilePath(source: SourceMeta): string {
  const folder = {
    Book: 'Sources/Books',
    Magazine: 'Sources/Magazines',
    Article: 'Sources/Articles',
    Post: 'Sources/Posts',
  }[source.sourceType];

  const name = source.author
    ? `${sanitize(source.title)} - ${sanitize(source.author)}`
    : sanitize(source.title);

  return `${folder}/${name}.md`;
}

/** Generates the full YAML frontmatter block for a note. */
export function generateFrontmatter(source: SourceMeta, firstCaptured: string): string {
  const tags = `[]`; // populated later as highlights accumulate
  const lines = [
    '---',
    `title: "${source.title.replace(/"/g, '\\"')}"`,
  ];
  if (source.author) lines.push(`author: ${source.author}`);
  lines.push(`source_type: ${source.sourceType}`);
  lines.push(`date_first_captured: ${firstCaptured.split('T')[0]}`);
  lines.push(`tags: ${tags}`);
  if (source.url) lines.push(`url: "${source.url}"`);
  lines.push('---', '');
  lines.push(`# ${source.title}${source.author ? ` — ${source.author}` : ''}`, '');
  return lines.join('\n');
}

/** Generates a single highlight block to append to the note. */
export function generateHighlightBlock(highlight: EnrichedHighlight): string {
  const date = highlight.capturedAt.split('T')[0];
  const tagLine = highlight.tags.map((t) => `#${t}`).join(' ');
  const relatedLine =
    highlight.relatedNotes && highlight.relatedNotes.length > 0
      ? `**Related**: ${highlight.relatedNotes.join(', ')}`
      : '';

  const lines = [
    `## Highlight — ${date}`,
    '',
    `> ${highlight.text.split('\n').join('\n> ')}`,
    '',
    `**Summary**: ${highlight.summary}`,
    ...(tagLine ? [`**Tags**: ${tagLine}`] : []),
    ...(relatedLine ? [relatedLine] : []),
    '',
    '---',
    '',
  ];
  return lines.join('\n');
}

function sanitize(str: string): string {
  // Remove characters not safe for filenames
  return str.replace(/[/\\:*?"<>|]/g, '-').trim();
}
