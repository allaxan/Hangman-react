import express from 'express';
import cors from 'cors';
import type { Request, Response } from 'express';
import { getWord } from './service';
import { config } from 'dotenv';
import { isLocale } from './types';

if (process.env.NODE_ENV !== 'production') {
  config();
}

const app = express();
const port = Number(process.env.PORT) || 3333;

app.disable('x-powered-by');
app.use(cors());
app.use(express.urlencoded({ extended: false }));

app.get('/health', (_req, res) => {
  res.status(200).json({ ok: true });
});

app.post('/', (req: Request, res: Response) => {
  const rawLocale: unknown = req.body?.locale;

  if (rawLocale !== undefined && !isLocale(rawLocale)) {
    res.status(400).json({ error: 'The locale you provided does not exist' });
    return;
  }

  const locale = rawLocale ?? 'en-GB';
  const result = getWord(locale);

  if ('error' in result) {
    res.status(500).json(result);
    return;
  }

  res.status(200).json(result);
});

app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.listen(port, () => {
  console.log(`HangmanAPI up and running on port ${port}`);
  console.log(`Currently in ${process.env.NODE_ENV || 'development'} mode`);
});
