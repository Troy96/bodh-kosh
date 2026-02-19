/**
 * Embeddings service — Phase 2 stub.
 *
 * In Phase 2 this will:
 *  - Store note embeddings in a local sqlite-vec database
 *  - Use Gemini text-embedding-004 to generate vectors
 *  - Find top-3 nearest existing notes by cosine similarity
 *
 * For Phase 1, this module returns empty related notes so the rest of the
 * pipeline works end-to-end without the embedding store.
 */

export async function findRelatedNotes(_highlightText: string): Promise<string[]> {
  // Phase 2: query sqlite-vec for nearest neighbours
  return [];
}

export async function storeNoteEmbedding(
  _noteTitle: string,
  _highlightText: string
): Promise<void> {
  // Phase 2: generate embedding and upsert into sqlite-vec
}
