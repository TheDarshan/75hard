import express from 'express';
import { formatInTimeZone } from 'date-fns-tz';

const app = express();
app.use(express.json());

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

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

app.get('/api/server-time', (req, res) => {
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
    res.status(500).json({ error: 'Failed to calculate time', details: err.message });
  }
});

export default app;
