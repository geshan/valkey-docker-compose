import express from 'express';
import Redis from 'ioredis';

const app = express();
const port = process.env.PORT || 3000;

const valkey = new Redis({
  host: process.env.VALKEY_HOST || 'valkey',
  port: Number(process.env.VALKEY_PORT || 6379),
  password: process.env.VALKEY_PASSWORD,
});

app.get('/quotes', async (req, res) => {
  const cacheKey = 'quotes:featured';

  try {
    const cached = await valkey.get(cacheKey);
    if (cached) {
      return res.json({
        source: 'valkey-cache',
        data: JSON.parse(cached),
      });
    }

    // Simulate a slower database or upstream API query
    await new Promise((resolve) => setTimeout(resolve, 400));
    const quotes = [
      { id: 1, author: 'Martin Fowler', quote: 'Good programmers write code that humans can understand.' },
      { id: 2, author: 'Edsger W. Dijkstra', quote: 'Simplicity is prerequisite for reliability.' },
    ];

    // Store in Valkey with a 60-second TTL
    await valkey.set(cacheKey, JSON.stringify(quotes), 'EX', 60);

    return res.json({
      source: 'origin',
      data: quotes,
    });
  } catch (err) {
    console.error('Cache error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

app.listen(port, () => {
  console.log(`API running on http://localhost:${port}`);
});
