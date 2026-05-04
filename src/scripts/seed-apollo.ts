import { query } from '../db';

async function seedApollo() {
    try {
        console.log('--- SEEDING APOLLO TACOS ---');

        const email = 'apollo@tacos.com';
        const password = 'password';

        // 1. Create User (Let DB generate ID)
        console.log('Creating User...');
        // We use ON CONFLICT DO UPDATE to ensure we get an ID if it exists, or update the password.
        // However, RETURNING on conflict UPDATE is tricky in some PG versions.
        // Easiest is to try INSERT, if fail, SELECT.

        let userId;
        try {
            const userRes = await query(`
                INSERT INTO users (full_name, email, password_hash, role)
                VALUES ($1, $2, $3, $4)
                RETURNING id
            `, ['Apollo Creed', email, password, 'vendor_admin']);
            userId = userRes.rows[0].id;
        } catch (e) {
            // Assume conflict
            const userRes = await query('SELECT id FROM users WHERE email = $1', [email]);
            userId = userRes.rows[0].id;
        }

        console.log('User ID:', userId);

        // 2. Create Vendor
        console.log('Creating Vendor...');
        let vendorId;

        // Check if vendor exists
        const existingVendor = await query('SELECT id FROM vendors WHERE user_id = $1', [userId]);
        if (existingVendor.rows.length > 0) {
            vendorId = existingVendor.rows[0].id;
        } else {
            const vendorRes = await query(`
                INSERT INTO vendors (user_id, business_name, description, status)
                VALUES ($1, $2, $3, 'active')
                RETURNING id
            `, [userId, 'Apollo Tacos', 'The best tacos in the galaxy.']);
            vendorId = vendorRes.rows[0].id;
        }
        console.log('Vendor ID:', vendorId);

        // 3. Create Products
        console.log('Creating Products...');
        const products = [
            { name: 'Spicy Beef Taco', price: 3.50, category: 'Tacos', desc: 'Ground beef with spices' },
            { name: 'Chicken Fajita', price: 4.00, category: 'Fajitas', desc: 'Grilled chicken with peppers' },
            { name: 'Nachos Supreme', price: 8.99, category: 'Sides', desc: 'Loaded nachos' },
            { name: 'Horchata', price: 2.50, category: 'Drinks', desc: 'Traditional rice drink' }
        ];

        // Clear existing products for this vendor to avoid duplicates if re-run
        await query('DELETE FROM products WHERE vendor_id = $1', [vendorId]);

        for (const p of products) {
            await query(`
                INSERT INTO products (vendor_id, name, price, category, description)
                VALUES ($1, $2, $3, $4, $5)
            `, [vendorId, p.name, p.price, p.category, p.desc]);
        }

        // 4. Create Some Orders
        console.log('Creating Mock Orders...');
        const customerEmail = 'user@example.com';
        const custRes = await query('SELECT id FROM users WHERE email = $1', [customerEmail]);
        let customerId = null;
        if (custRes.rows.length > 0) customerId = custRes.rows[0].id;

        if (customerId) {
            // Delete old orders for this vendor/customer to avoid clutter
            await query('DELETE FROM orders WHERE vendor_id = $1 AND customer_id = $2', [vendorId, customerId]);

            // Order 1
            await query(`
                INSERT INTO orders (customer_id, vendor_id, total_amount, status)
                VALUES ($1, $2, 15.50, 'preparing')
            `, [customerId, vendorId]);

            // Order 2
            await query(`
                INSERT INTO orders (customer_id, vendor_id, total_amount, status)
                VALUES ($1, $2, 22.00, 'ready')
            `, [customerId, vendorId]);
        }

        console.log('Seeding Apollo Completed! credentials: apollo@tacos.com / password');

    } catch (err) {
        console.error('Seeding failed:', err);
    } finally {
        process.exit();
    }
}

seedApollo();
