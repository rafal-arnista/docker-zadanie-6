const express = require('express');
const cors    = require('cors');
const { Pool } = require('pg');
const { createClient } = require('redis');

const app  = express();
const PORT = 3000;

app.use(cors());

const INSTANCE_ID = process.env.INSTANCE_ID || 'unknown';

const pool = new Pool({
    host:     process.env.POSTGRES_HOST || 'db',
    port:     parseInt(process.env.POSTGRES_PORT || '5432'),
    database: process.env.POSTGRES_DB,
    user:     process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
});

const redis = createClient({
    socket: {
        host: process.env.REDIS_HOST || 'cache',
        port: parseInt(process.env.REDIS_PORT || '6379'),
    },
});

const ITEMS_KEY = 'items:all';
const HITS_KEY  = 'stats:cache_hits';
const CACHE_TTL = 30;

async function initDB() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS items (
            id       SERIAL PRIMARY KEY,
            name     TEXT           NOT NULL,
            price    NUMERIC(10, 2),
            category TEXT
        )
    `);

    const { rows } = await pool.query('SELECT COUNT(*) FROM items');
    if (parseInt(rows[0].count) === 0) {
        await pool.query(`
            INSERT INTO items (name, price, category) VALUES
            ('Widget Pro',   149.99, 'Electronics'),
            ('Desk Lamp X3',  89.50, 'Home & Office'),
            ('Coffee Blend',  34.00, 'Food & Drink')
        `);
    }
}

const api = express.Router();
api.use(express.json());

api.get('/health', async (_req, res) => {
    try {
        await pool.query('SELECT 1');
        await redis.ping();
        res.json({ status: 'ok' });
    } catch (err) {
        res.status(503).json({ status: 'error', error: err.message });
    }
});

api.get('/items', async (_req, res) => {
    try {
        const cached = await redis.get(ITEMS_KEY);
        if (cached) {
            await redis.incr(HITS_KEY);
            res.setHeader('X-Cache', 'HIT');
            return res.json(JSON.parse(cached));
        }

        const { rows } = await pool.query('SELECT * FROM items ORDER BY id');
        await redis.setEx(ITEMS_KEY, CACHE_TTL, JSON.stringify(rows));
        res.setHeader('X-Cache', 'MISS');
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

api.post('/items', async (req, res) => {
    const { name, price, category } = req.body;

    if (!name || name.trim() === '') {
        return res.status(400).json({ error: 'Field "name" is required.' });
    }

    try {
        const { rows } = await pool.query(
            'INSERT INTO items (name, price, category) VALUES ($1, $2, $3) RETURNING *',
            [name.trim(), price, category]
        );
        await redis.del(ITEMS_KEY);
        res.status(201).json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

api.get('/stats', async (_req, res) => {
    try {
        const { rows } = await pool.query('SELECT COUNT(*) FROM items');
        const hits     = await redis.get(HITS_KEY);

        res.json({
            instanceId:    INSTANCE_ID,
            totalProducts: parseInt(rows[0].count),
            cache_hits:    parseInt(hits || '0'),
            uptime:        process.uptime(),
            nodeVersion:   process.version,
            timestamp:     new Date().toISOString(),
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.use('/api', api);

async function start() {
    await redis.connect();
    console.log('Redis connected.');
    await initDB();
    app.listen(PORT, () => console.log(`BE listening on port ${PORT}`));
}

start().catch(err => {
    console.error('Startup failed:', err);
    process.exit(1);
});
