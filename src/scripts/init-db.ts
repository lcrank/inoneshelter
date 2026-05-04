import { Client } from 'pg';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const runSchema = async () => {
    const config = process.env.DATABASE_URL
        ? {
            connectionString: process.env.DATABASE_URL,
            ssl: { rejectUnauthorized: false },
        }
        : {
            user: process.env.DB_USER || 'postgres',
            password: process.env.DB_PASSWORD,
            host: process.env.DB_HOST || 'localhost',
            port: parseInt(process.env.DB_PORT || '5432'),
            database: process.env.DB_NAME,
        };

    console.log(`[Init] Connecting to database...`);
    const client = new Client(config);

    try {
        const start = Date.now();
        await client.connect();
        console.log(`[Init] Connected in ${Date.now() - start}ms.`);

        console.log(`[Init] Running schema...`);
        let schemaPath = path.resolve(__dirname, '../db/schema.sql');
        if (!fs.existsSync(schemaPath)) {
            schemaPath = path.resolve(__dirname, '../../src/db/schema.sql');
        }
        console.log(`[Init] Using schema from: ${schemaPath}`);
        const schemaSql = fs.readFileSync(schemaPath, 'utf8');

        await client.query(schemaSql);
        console.log('[Init] Schema executed successfully. Tables created.');

    } catch (err) {
        console.error('[Init] Error executing schema:', err);
        process.exit(1);
    } finally {
        await client.end();
    }
};

runSchema();
