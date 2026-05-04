import { query } from '../db';

async function run() {
    try {
        console.log('--- USERS ---');
        const users = await query('SELECT id, full_name, role FROM users LIMIT 3');
        console.log(users.rows);

        console.log('--- VENDORS ---');
        const vendors = await query('SELECT id, business_name FROM vendors LIMIT 3');
        console.log(vendors.rows);

        console.log('--- PRODUCTS ---');
        const products = await query('SELECT id, name, price FROM products LIMIT 3');
        console.log(products.rows);
    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}

run();
