import { generateQuizFromText } from '../server/quizGenerator.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { text, blockLabel } = req.body ?? {};
    if (!text || typeof text !== 'string' || text.trim().length < 30) {
      return res.status(200).json({
        fallback: true,
        reason: 'Insufficient extracted text for quiz generation (e.g. scanned pages).',
      });
    }

    const questions = await generateQuizFromText({
      text,
      blockLabel: typeof blockLabel === 'string' ? blockLabel : 'Current 10-page block',
    });

    if (!questions) {
      return res.status(200).json({
        fallback: true,
        reason: 'No LLM API key configured on server.',
      });
    }

    return res.status(200).json({ fallback: false, questions });
  } catch (err) {
    console.error('Quiz generation error:', err);
    return res.status(200).json({
      fallback: true,
      reason: 'LLM quiz generation failed; using active reading fallback.',
    });
  }
}
