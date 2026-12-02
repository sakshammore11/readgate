export default function handler(_req, res) {
  const hasKey = Boolean(process.env.LLM_API_KEY || process.env.GEMINI_API_KEY);
  res.status(200).json({
    ok: true,
    llmConfigured: hasKey,
    emailNotifyEnabled: process.env.ENABLE_EMAIL_NOTIFY === 'true',
  });
}
