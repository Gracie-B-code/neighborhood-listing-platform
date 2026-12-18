import 'dotenv/config';
import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { Pool } from 'pg';
import { syncQueue } from './ingestion/syncWorker';

const app = express();
const port = process.env.PORT || 5000;

app.use(helmet());

const allowedOrigin = process.env.FRONTEND_URL || 'http://localhost:3000';
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || origin === allowedOrigin) {
        callback(null, true);
      } else {
        callback(new Error(`CORS Policy Block: Origin ${origin} is not allowed`));
      }
    },
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);

app.use(express.json({ limit: '10kb' }));

const publicApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests from this IP. Please try again in 15 minutes.' },
});

const strictActionLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Rate limit exceeded for this action. Try again in 1 hour.' },
});

app.use('/api/', publicApiLimiter);

app.post('/api/admin/trigger-sync', strictActionLimiter, async (_req: Request, res: Response) => {
  const adminKey = _req.headers['x-admin-api-key'];
  if (!process.env.ADMIN_API_KEY || adminKey !== process.env.ADMIN_API_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const job = await syncQueue.add('manual-reso-sync', { triggeredBy: 'admin' });
  res.json({ message: 'Sync queued', jobId: job.id });
});

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

app.get('/health', async (_req: Request, res: Response) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'healthy', database: 'connected' });
  } catch (err) {
    res.status(500).json({ status: 'unhealthy', error: (err as Error).message });
  }
});

app.get('/api/properties', async (req: Request, res: Response) => {
  const ALLOWED_PROPERTY_TYPES = ['all', 'single-family', 'condo', 'townhouse'];
  const { minPrice, propertyType } = req.query;
  let query = 'SELECT * FROM properties WHERE 1=1';
  const values: (number | string)[] = [];

  if (minPrice !== undefined && minPrice !== '') {
    const parsedPrice = Number(minPrice);
    if (!Number.isInteger(parsedPrice) || parsedPrice < 0 || parsedPrice > 100000000) {
      return res.status(400).json({ error: 'Invalid minPrice parameter.' });
    }
    values.push(parsedPrice);
    query += ` AND price >= $${values.length}`;
  }

  if (propertyType !== undefined && propertyType !== '') {
    const typeStr = String(propertyType).toLowerCase();
    if (!ALLOWED_PROPERTY_TYPES.includes(typeStr)) {
      return res.status(400).json({ error: 'Invalid propertyType parameter.' });
    }
    if (typeStr !== 'all') {
      values.push(typeStr);
      query += ` AND property_type = $${values.length}`;
    }
  }

  query += ' LIMIT 50';

  try {
    const result = await pool.query(query, values);
    const properties = result.rows.map((row) => ({
      id: row.id,
      title: row.title,
      price: row.price,
      bedrooms: row.bedrooms,
      bathrooms: parseFloat(row.bathrooms),
      squareFeet: row.square_feet,
      imageUrl: row.image_url,
      imageAlt: row.image_alt,
      propertyType: row.property_type,
      address: {
        street: row.street,
        city: row.city,
        state: row.state,
        zipCode: row.zip_code,
      },
    }));
    res.json(properties);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.get('/api/sponsors', async (_req: Request, res: Response) => {
  try {
    const result = await pool.query('SELECT * FROM sponsors LIMIT 1');
    if (result.rows.length === 0) return res.status(404).json({ message: 'No sponsor available' });

    const row = result.rows[0];
    res.json({
      id: row.id,
      businessName: row.business_name,
      headline: row.headline,
      ctaText: row.cta_text,
      targetUrl: row.target_url,
      logoUrl: row.logo_url,
      logoAlt: row.logo_alt,
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.listen(Number(port), () => {
  console.log(`Server running on port ${port}`);
});
