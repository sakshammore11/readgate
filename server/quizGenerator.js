/**
 * Strips markdown code fences (```json ... ``` or ``` ... ```) and extracts JSON.
 */
export function stripMarkdownFences(raw) {
  if (typeof raw !== 'string') return '';
  let cleaned = raw.trim();
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    cleaned = fenceMatch[1].trim();
  }
  return cleaned;
}

/**
 * Validates that parsed JSON matches the strict 3-question, 4-option schema.
 */
export function validateQuizPayload(parsed) {
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.questions)) {
    throw new Error('Quiz JSON must contain a "questions" array');
  }
  if (parsed.questions.length !== 3) {
    throw new Error(`Expected 3 questions, got ${parsed.questions.length}`);
  }

  return parsed.questions.map((q, idx) => {
    if (!q || typeof q.question !== 'string' || !q.question.trim()) {
      throw new Error(`Question ${idx + 1} missing text`);
    }
    if (!Array.isArray(q.options) || q.options.length !== 4) {
      throw new Error(`Question ${idx + 1} must have exactly 4 options`);
    }
    const options = q.options.map((opt) => String(opt).trim());
    const correctIndex = Number(q.correctIndex);
    if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) {
      throw new Error(`Question ${idx + 1} has invalid correctIndex`);
    }
    const explanation =
      typeof q.explanation === 'string' && q.explanation.trim()
        ? q.explanation.trim()
        : 'Review the passage for this detail.';

    return {
      question: q.question.trim(),
      options,
      correctIndex,
      explanation,
    };
  });
}

function buildPrompt(text, blockLabel) {
  const truncated = text.slice(0, 12000);
  return `You are a strict reading comprehension examiner.
Based ONLY on the following reading excerpt (${blockLabel}), generate 3 multiple-choice questions to verify the reader actually read and understood the material.

Return ONLY valid JSON with no markdown fences and no extra commentary, matching this exact schema:
{
  "questions": [
    {
      "question": "Clear question text?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "One-line explanation referencing the text."
    }
  ]
}

Rules:
- Exactly 3 questions.
- Exactly 4 options per question.
- correctIndex must be an integer 0, 1, 2, or 3.
- explanation must be a single concise sentence.

EXCERPT:
${truncated}`;
}

export async function generateQuizFromText({ text, blockLabel }) {
  const provider = (process.env.LLM_PROVIDER || 'openai').toLowerCase();
  const openaiKey = process.env.LLM_API_KEY || '';
  const geminiKey = process.env.GEMINI_API_KEY || '';

  if (provider === 'gemini' && geminiKey) {
    const model = process.env.LLM_MODEL || 'gemini-2.0-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: buildPrompt(text, blockLabel) }] }],
        generationConfig: {
          temperature: 0.4,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!res.ok) {
      throw new Error(`Gemini API error: ${res.status}`);
    }
    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(stripMarkdownFences(rawText));
    return validateQuizPayload(parsed);
  }

  if (!openaiKey) {
    return null; // Signals caller to use Active Reading fallback
  }

  const baseUrl = (process.env.LLM_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
  const model = process.env.LLM_MODEL || 'gpt-4o-mini';

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${openaiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      messages: [
        { role: 'system', content: 'You output strictly valid JSON only.' },
        { role: 'user', content: buildPrompt(text, blockLabel) },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`LLM API error: ${res.status}`);
  }

  const data = await res.json();
  const rawText = data?.choices?.[0]?.message?.content || '';
  const parsed = JSON.parse(stripMarkdownFences(rawText));
  return validateQuizPayload(parsed);
}
