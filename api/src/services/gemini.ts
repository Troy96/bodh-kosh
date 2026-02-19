import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY ?? '');

const VISION_MODEL = 'gemini-2.0-flash';
const TEXT_MODEL = 'gemini-2.0-flash';

/**
 * Given a base64-encoded image (with MIME type), ask Gemini Vision to return
 * only the text that appears visually highlighted or underlined.
 *
 * Returns an array of extracted highlight strings.
 */
export async function extractHighlightsFromImage(
  imageBase64: string,
  mimeType: string
): Promise<string[]> {
  const model = genAI.getGenerativeModel({ model: VISION_MODEL });

  const prompt = `You are an expert at reading physical book pages.
Look at this image of a page. Return ONLY the text that is visually highlighted (e.g. with a highlighter pen) or underlined by the reader.
Do NOT include any text that is not highlighted or underlined.
Return your answer as a JSON array of strings — one string per highlighted passage.
If you find no highlighted or underlined text, return an empty array: [].
Return only the JSON array, no other text.`;

  const result = await model.generateContent([
    prompt,
    {
      inlineData: {
        mimeType,
        data: imageBase64,
      },
    },
  ]);

  const raw = result.response.text().trim();

  // Strip markdown code fences if present
  const cleaned = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();

  try {
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed)) return parsed.filter((s) => typeof s === 'string' && s.length > 0);
    return [];
  } catch {
    // Fallback: try to extract array from the text
    const match = cleaned.match(/\[[\s\S]*\]/);
    if (match) {
      try {
        const parsed = JSON.parse(match[0]);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  }
}

export interface EnrichmentResult {
  tags: string[];
  summary: string;
}

/**
 * Given a highlight string, generate:
 * - 2–5 topic tags (lowercase, no # prefix)
 * - A one-sentence summary explaining why this insight matters
 */
export async function enrichHighlight(highlightText: string): Promise<EnrichmentResult> {
  const model = genAI.getGenerativeModel({ model: TEXT_MODEL });

  const prompt = `You are a knowledge management assistant. Given the following quote or highlight from a book/article, produce:
1. 2 to 5 lowercase topic tags (e.g. stoicism, leadership, design, productivity). Use broad topic categories.
2. A single sentence explaining why this insight matters or its core idea.

Return your answer as JSON with this exact shape:
{
  "tags": ["tag1", "tag2"],
  "summary": "One sentence summary here."
}

Return only the JSON, no other text.

Highlight:
"""
${highlightText}
"""`;

  const result = await model.generateContent(prompt);
  const raw = result.response.text().trim();
  const cleaned = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();

  try {
    const parsed = JSON.parse(cleaned);
    return {
      tags: Array.isArray(parsed.tags) ? parsed.tags.map(String) : [],
      summary: typeof parsed.summary === 'string' ? parsed.summary : '',
    };
  } catch {
    return { tags: [], summary: raw.slice(0, 200) };
  }
}
