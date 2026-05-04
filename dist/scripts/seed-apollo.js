"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
const db_1 = require("../db");
function seedApollo() {
    return __awaiter(this, void 0, void 0, function* () {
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
                const userRes = yield (0, db_1.query)(`
                INSERT INTO users (full_name, email, password_hash, role)
                VALUES ($1, $2, $3, $4)
                RETURNING id
            `, ['Apollo Creed', email, password, 'vendor_admin']);
                userId = userRes.rows[0].id;
            }
            catch (e) {
                // Assume conflict
                const userRes = yield (0, db_1.query)('SELECT id FROM users WHERE email = $1', [email]);
                userId = userRes.rows[0].id;
            }
            console.log('User ID:', userId);
            // 2. Create Vendor
            console.log('Creating Vendor...');
            let vendorId;
            // Check if vendor exists
            const existingVendor = yield (0, db_1.query)('SELECT id FROM vendors WHERE user_id = $1', [userId]);
            if (existingVendor.rows.length > 0) {
                vendorId = existingVendor.rows[0].id;
            }
            else {
                const vendorRes = yield (0, db_1.query)(`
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
            yield (0, db_1.query)('DELETE FROM products WHERE vendor_id = $1', [vendorId]);
            for (const p of products) {
                yield (0, db_1.query)(`
                INSERT INTO products (vendor_id, name, price, category, description)
                VALUES ($1, $2, $3, $4, $5)
            `, [vendorId, p.name, p.price, p.category, p.desc]);
            }
            // 4. Create Some Orders
            console.log('Creating Mock Orders...');
            const customerEmail = 'user@example.com';
            const custRes = yield (0, db_1.query)('SELECT id FROM users WHERE email = $1', [customerEmail]);
            let customerId = null;
            if (custRes.rows.length > 0)
                customerId = custRes.rows[0].id;
            if (customerId) {
                // Delete old orders for this vendor/customer to avoid clutter
                yield (0, db_1.query)('DELETE FROM orders WHERE vendor_id = $1 AND customer_id = $2', [vendorId, customerId]);
                // Order 1
                yield (0, db_1.query)(`
                INSERT INTO orders (customer_id, vendor_id, total_amount, status)
                VALUES ($1, $2, 15.50, 'preparing')
            `, [customerId, vendorId]);
                // Order 2
                yield (0, db_1.query)(`
                INSERT INTO orders (customer_id, vendor_id, total_amount, status)
                VALUES ($1, $2, 22.00, 'ready')
            `, [customerId, vendorId]);
            }
            console.log('Seeding Apollo Completed! credentials: apollo@tacos.com / password');
        }
        catch (err) {
            console.error('Seeding failed:', err);
        }
        finally {
            process.exit();
        }
    });
}
seedApollo();
