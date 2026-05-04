import { Client } from 'pg';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const runMigration = async () => {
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

    const client = new Client(config);

    try {
        await client.connect();
        console.log(`[Migration] Connected. Running location migration...`);

        const schemaPath = path.resolve(__dirname, '../db/migration_location.sql');
        const schemaSql = fs.readFileSync(schemaPath, 'utf8');

        await client.query(schemaSql);
        console.log('[Migration] Success! Location columns added.');

    } catch (err) {
        console.error('[Migration] Error:', err);
    } finally {
        await client.end();
    }
};

runMigration();
