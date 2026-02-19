import { Hono } from 'hono';
import fs from 'node:fs/promises';
import path from 'node:path';

export const sourcesRoute = new Hono();

const VAULT_PATH = process.env.VAULT_PATH ?? './vault';

/**
 * GET /api/sources
 *
 * Lists all source notes currently in the Obsidian vault.
 * Useful for duplicate detection on the client side.
 */
sourcesRoute.get('/', async (c) => {
  const sourcesDir = path.join(VAULT_PATH, 'Sources');

  try {
    await fs.access(sourcesDir);
  } catch {
    return c.json({ sources: [] });
  }

  const sources: Array<{ type: string; title: string; path: string }> = [];

  const types = ['Books', 'Magazines', 'Articles', 'Posts'];
  for (const type of types) {
    const dir = path.join(sourcesDir, type);
    try {
      const files = await fs.readdir(dir);
      for (const file of files) {
        if (file.endsWith('.md')) {
          sources.push({
            type: type.slice(0, -1), // remove trailing 's'
            title: file.replace(/\.md$/, ''),
            path: `Sources/${type}/${file}`,
          });
        }
      }
    } catch {
      // Type directory doesn't exist yet
    }
  }

  return c.json({ sources });
});
