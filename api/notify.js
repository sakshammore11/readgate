import nodemailer from 'nodemailer';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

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

    return res.status(200).json({ sent: true });
  } catch (err) {
    console.error('Email notify error:', err);
    return res.status(500).json({ sent: false, reason: 'Failed to send email.' });
  }
}
