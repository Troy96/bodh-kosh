# Knowledge Pipeline — Personal Second Brain Builder

Capture highlights from physical books (via camera) and digital sources (via browser extension), enrich them with AI, and sync to Obsidian + Notion automatically.

## Architecture

```
[Mobile PWA] ──photo──►┐
                        │
[Browser Ext] ────────► ► [Processing API] ──► [Gemini Vision OCR]
                        │         │
                  text/URL        ▼
                           [AI Enrichment]
                           (tags, summary)
                                  │
                    ┌─────────────┴──────────────┐
                    ▼                            ▼
          [GitHub / Obsidian vault]      [Notion Database]
          (auto-pulled every 5 min)
```

## Project Structure

```
knowledge-pipeline/
├── api/          # Node.js + Hono backend
├── pwa/          # React + Vite mobile PWA
└── extension/    # Chrome MV3 browser extension
```

## Quick Start

### 1. API

```bash
cd api
npm install
cp .env.example .env
# Fill in GEMINI_API_KEY, NOTION_API_KEY, NOTION_DATABASE_ID, etc.
npm run dev
```

### 2. PWA

```bash
cd pwa
npm install
cp .env.example .env.local
# Set VITE_API_URL=http://localhost:3000
npm run dev
```

### 3. Extension (Chrome)

```bash
cd extension
npm install
npm run build
# Load dist/ as an unpacked extension in chrome://extensions
```

## Environment Variables

### API (`api/.env`)

| Variable | Description |
|---|---|
| `GEMINI_API_KEY` | Google AI Studio API key |
| `NOTION_API_KEY` | Notion integration secret |
| `NOTION_DATABASE_ID` | ID of your "Knowledge Pipeline" Notion database |
| `GIT_REPO_URL` | GitHub URL of your Obsidian vault repo |
| `GIT_DEPLOY_KEY` | Base64-encoded SSH private key with write access |
| `GIT_AUTHOR_NAME` | Git commit author name |
| `GIT_AUTHOR_EMAIL` | Git commit author email |
| `API_SECRET` | Bearer token for personal auth |
| `VAULT_PATH` | Local path where vault is cloned (default: `./vault`) |

### PWA (`pwa/.env.local`)

| Variable | Description |
|---|---|
| `VITE_API_URL` | URL of the deployed API |
| `VITE_API_SECRET` | Bearer token matching `API_SECRET` |

## Notion Setup

1. Create a new Notion integration at notion.so/my-integrations
2. Create a database called "Knowledge Pipeline" with these properties:
   - **Title** (title)
   - **Author** (rich text)
   - **Source Type** (select: Book, Magazine, Article, Post)
   - **Date Captured** (date)
   - **Tags** (multi-select)
   - **URL** (url)
3. Share the database with your integration
4. Copy the database ID from the URL: `notion.so/{workspace}/{DATABASE_ID}?v=...`

## Obsidian Setup

1. Create a GitHub repo for your Obsidian vault (or use an existing one)
2. Create a Deploy Key with write access in repo Settings → Deploy Keys
3. Base64-encode the private key: `base64 -i ~/.ssh/id_rsa | tr -d '\n'`
4. Set `GIT_DEPLOY_KEY` in `api/.env`
5. Install the **Obsidian Git** plugin on your Mac → set auto-pull interval to 5 minutes

## Note Format

Notes are stored in `Sources/{Type}/{Title} - {Author}.md`:

```markdown
---
title: "Meditations"
author: Marcus Aurelius
source_type: Book
date_first_captured: 2026-02-18
tags: []
---

# Meditations — Marcus Aurelius

## Highlight — 2026-02-18
> "You have power over your mind, not outside events."

**Summary**: Core Stoic principle — focus only on what is within your control.
**Tags**: #stoicism #philosophy #resilience

---
```

## Phases

- **Phase 1 (current)**: API + PWA + Extension skeleton, Gemini Vision OCR, basic AI enrichment, Obsidian + Notion sync
- **Phase 2**: Embedding store + related note linking, duplicate detection
- **Phase 3**: PWA history view, tag vocabulary management, Kindle import
