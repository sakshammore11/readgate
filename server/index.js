import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import nodemailer from 'nodemailer';
import { generateQuizFromText } from './quizGenerator.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  const hasKey = Boolean(process.env.LLM_API_KEY || process.env.GEMINI_API_KEY);
  res.json({
    ok: true,
    llmConfigured: hasKey,
    emailNotifyEnabled: process.env.ENABLE_EMAIL_NOTIFY === 'true',
  });
});

app.post('/api/quiz', async (req, res) => {
  try {
    const { text, blockLabel } = req.body ?? {};
    if (!text || typeof text !== 'string' || text.trim().length < 30) {
      return res.json({
        fallback: true,
        reason: 'Insufficient extracted text for quiz generation (e.g. scanned pages).',
      });
    }

    const questions = await generateQuizFromText({
      text,
      blockLabel: typeof blockLabel === 'string' ? blockLabel : 'Current 10-page block',
    });

    if (!questions) {
      return res.json({
        fallback: true,
        reason: 'No LLM API key configured on server.',
      });
    }

    return res.json({ fallback: false, questions });
  } catch (err) {
    console.error('Quiz generation error:', err);
    return res.json({
      fallback: true,
      reason: 'LLM quiz generation failed; using active reading fallback.',
    });
  }
});

app.post('/api/notify', async (req, res) => {
  if (process.env.ENABLE_EMAIL_NOTIFY !== 'true') {
    return res.status(200).json({
      sent: false,
      reason: 'Accountability email notifications are disabled on the server.',
    });
  }

  const { friendEmail, pagesReadToday, dailyDeadline } = req.body ?? {};
  if (!friendEmail || typeof friendEmail !== 'string' || !friendEmail.includes('@')) {
    return res.status(400).json({ sent: false, reason: 'Invalid friendEmail.' });
  }

  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return res.status(200).json({
      sent: false,
      reason: 'SMTP credentials not configured.',
    });
  }

  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || 'ReadGate <noreply@readgate.app>',
      to: friendEmail,
      subject: 'ReadGate Accountability Alert: Daily 200-page deadline missed',
      text: `Heads up! Your friend set a daily ReadGate deadline of ${dailyDeadline}, and has currently read ${pagesReadToday} / 200 pages today. Give them a friendly nudge to finish their reading!`,
    });

    return res.json({ sent: true });
  } catch (err) {
    console.error('Email notify error:', err);
    return res.status(500).json({ sent: false, reason: 'Failed to send email.' });
  }
});

app.listen(PORT, () => {
  console.log(`ReadGate server running on http://localhost:${PORT}`);
});
