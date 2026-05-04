import { query } from '../db';
import * as fs from 'fs';
import * as path from 'path';

async function run() {
    try {
        const users = await query("SELECT id, full_name, role FROM users WHERE role = 'customer' LIMIT 1");
        const vendors = await query('SELECT id, business_name FROM vendors LIMIT 1');
        const products = await query('SELECT id, name, price FROM products LIMIT 1');

        const orders = await query('SELECT id, status, created_at FROM orders ORDER BY created_at DESC LIMIT 5');

        const data = {
            customer: users.rows[0],
            vendor: vendors.rows[0],
            product: products.rows[0],
            recent_orders: orders.rows
        };

        const outputPath = path.join(__dirname, 'db-ids.json');
        fs.writeFileSync(outputPath, JSON.stringify(data, null, 2));
        console.log(`IDs written to ${outputPath}`);
    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}

run();
