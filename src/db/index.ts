import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool(
    process.env.DATABASE_URL
        ? {
            connectionString: process.env.DATABASE_URL,
            ssl: {
                rejectUnauthorized: false,
            },
        }
        : {
            user: process.env.DB_USER || 'postgres',
            host: process.env.DB_HOST || 'localhost',
            database: process.env.DB_NAME || 'pristonix_db',
            password: process.env.DB_PASSWORD || 'password',
            port: parseInt(process.env.DB_PORT || '5432'),
        }
);

export const query = (text: string, params?: any[]) => pool.query(text, params);

export const getClient = () => pool.connect();

// Helper to check connection
export const checkConnection = async () => {
    try {
        const start = Date.now();
        const client = await pool.connect();
        const duration = Date.now() - start;
        console.log(`[Database] Connected to PostgreSQL successfully (${duration}ms latency)`);
        client.release();
        return true;
    } catch (err) {
        console.error('[Database] Connection failed:', err);
        return false;
    }
};
