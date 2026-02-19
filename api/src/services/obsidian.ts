import fs from 'node:fs/promises';
import path from 'node:path';
import git from 'isomorphic-git';
import http from 'isomorphic-git/http/node';
import { type SourceMeta, type EnrichedHighlight, getFilePath, generateFrontmatter, generateHighlightBlock } from '../lib/note-template.js';

const VAULT_PATH = process.env.VAULT_PATH ?? './vault';
const GIT_REPO_URL = process.env.GIT_REPO_URL ?? '';
const GIT_AUTHOR_NAME = process.env.GIT_AUTHOR_NAME ?? 'Knowledge Pipeline';
const GIT_AUTHOR_EMAIL = process.env.GIT_AUTHOR_EMAIL ?? 'pipeline@local';

/** Ensure the vault directory exists and is a git repo. Clones if not present. */
async function ensureVault(): Promise<void> {
  const gitDir = path.join(VAULT_PATH, '.git');
  try {
    await fs.access(gitDir);
  } catch {
    if (!GIT_REPO_URL) {
      // No remote configured — work locally only
      await fs.mkdir(VAULT_PATH, { recursive: true });
      await git.init({ fs, dir: VAULT_PATH });
      return;
    }
    console.log('[obsidian] Cloning vault from', GIT_REPO_URL);
    await fs.mkdir(VAULT_PATH, { recursive: true });
    await git.clone({
      fs,
      http,
      dir: VAULT_PATH,
      url: GIT_REPO_URL,
      singleBranch: true,
      depth: 1,
      ...gitAuth(),
    });
  }
}

/** Pull latest changes before writing. */
async function pullVault(): Promise<void> {
  if (!GIT_REPO_URL) return;
  try {
    await git.pull({
      fs,
      http,
      dir: VAULT_PATH,
      author: { name: GIT_AUTHOR_NAME, email: GIT_AUTHOR_EMAIL },
      ...gitAuth(),
    });
  } catch (e) {
    console.warn('[obsidian] Pull failed (continuing anyway):', e);
  }
}

/** Commit all staged changes and push. */
async function commitAndPush(message: string): Promise<void> {
  await git.commit({
    fs,
    dir: VAULT_PATH,
    message,
    author: { name: GIT_AUTHOR_NAME, email: GIT_AUTHOR_EMAIL },
  });

  if (!GIT_REPO_URL) return;

  try {
    await git.push({
      fs,
      http,
      dir: VAULT_PATH,
      ...gitAuth(),
    });
  } catch (e) {
    console.warn('[obsidian] Push failed:', e);
  }
}

function gitAuth() {
  const deployKey = process.env.GIT_DEPLOY_KEY;
  if (!deployKey) return {};
  // isomorphic-git uses onAuth for credential injection
  return {
    onAuth: () => ({
      username: 'git',
      password: Buffer.from(deployKey, 'base64').toString('utf-8'),
    }),
  };
}

/**
 * Creates or appends to the note for the given source.
 * Safe to call multiple times — existing content is preserved.
 */
export async function upsertNote(
  source: SourceMeta,
  highlights: EnrichedHighlight[]
): Promise<string> {
  await ensureVault();
  await pullVault();

  const relPath = getFilePath(source);
  const absPath = path.join(VAULT_PATH, relPath);

  // Ensure parent directory exists
  await fs.mkdir(path.dirname(absPath), { recursive: true });

  let existing = '';
  try {
    existing = await fs.readFile(absPath, 'utf-8');
  } catch {
    // New note
  }

  if (!existing) {
    const firstDate = highlights[0]?.capturedAt ?? new Date().toISOString();
    existing = generateFrontmatter(source, firstDate);
  }

  for (const h of highlights) {
    existing += generateHighlightBlock(h);
  }

  await fs.writeFile(absPath, existing, 'utf-8');

  // Stage the file
  await git.add({ fs, dir: VAULT_PATH, filepath: relPath });

  const date = new Date().toISOString().split('T')[0];
  await commitAndPush(`feat: add highlight from ${source.title} [${date}]`);

  return relPath;
}
