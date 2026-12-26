import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { formatInTimeZone } from 'date-fns-tz';

const expressApp = express();
expressApp.use(express.json());

function resolveTimezone(raw: unknown): string {
  if (typeof raw !== 'string' || !raw.trim()) return 'UTC';
  const candidate = raw.trim();
  try {
    Intl.DateTimeFormat(undefined, { timeZone: candidate });
    return candidate;
  } catch {
    return 'UTC';
  }
}

// Universal System Health & Time API
expressApp.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

expressApp.get('/api/server-time', (req, res) => {
  try {
    const timezone = resolveTimezone(req.query.tz);
    const now = new Date();
    res.json({
      date: formatInTimeZone(now, timezone, 'yyyy-MM-dd'),
      time: formatInTimeZone(now, timezone, 'HH:mm'),
      timezone,
      deadlineHour: 21,
      timestamp: Date.now()
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to calculate server time', details: err.message });
  }
});

// Production and Development Vite Setup
if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
  const setupVite = async () => {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
    expressApp.use(vite.middlewares);
  };
  setupVite();
} else if (!process.env.VERCEL) {
  expressApp.use(express.static(path.join(process.cwd(), 'dist')));
  expressApp.get('*', (_req, res) => res.sendFile(path.join(process.cwd(), 'dist/index.html')));
}

export default expressApp;

if (!process.env.VERCEL) {
  const PORT = Number(process.env.PORT) || 3000;
  expressApp.listen(PORT, '0.0.0.0', () => console.log(`75 Hard Tracker Server running on port ${PORT}`));
}
