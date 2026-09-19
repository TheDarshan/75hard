import express from 'express';
import { formatInTimeZone } from 'date-fns-tz';

const TIMEZONE = 'Asia/Kolkata';

const app = express();
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

app.get('/api/server-time', (req, res) => {
  try {
    const now = new Date();
    res.json({
      date: formatInTimeZone(now, TIMEZONE, 'yyyy-MM-dd'),
      time: formatInTimeZone(now, TIMEZONE, 'HH:mm'),
      timezone: TIMEZONE,
      deadlineHour: 21,
      timestamp: Date.now()
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to calculate server time', details: err.message });
  }
});

export default app;
