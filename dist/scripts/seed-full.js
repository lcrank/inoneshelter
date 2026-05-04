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
// Using plain text passwords to match current server logic (bcrypt not yet implemented in backend)
function seedFull() {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            console.log('--- SEEDING GOURMETFLOW DATABASE ---');
            // 1. Super Admin
            console.log('Seeding Super Admin...');
            yield (0, db_1.query)(`
            INSERT INTO users (full_name, email, password_hash, role)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (email) DO UPDATE SET password_hash = $3
        `, ['Super Admin', 'admin@gourmetflow.com', 'admin123', 'super_admin']);
            // 2. Vendor Admin (Sarah)
            console.log('Seeding Vendor (Sarah)...');
            let vendorUserId;
            const vendorUserRes = yield (0, db_1.query)(`
            INSERT INTO users (full_name, email, password_hash, role)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (email) DO UPDATE SET password_hash = $3
            RETURNING id
        `, ['Sarah Jenkins', 'sarah.vendor@pizza.com', 'password', 'vendor_admin']);
            // If RETURNING didn't return (because conflict update doesn't always return in some pg setups without extra clauses), fetch it
            if (vendorUserRes.rows.length > 0) {
                vendorUserId = vendorUserRes.rows[0].id;
            }
            else {
                const fetch = yield (0, db_1.query)('SELECT id FROM users WHERE email = $1', ['sarah.vendor@pizza.com']);
                vendorUserId = fetch.rows[0].id;
            }
            // Create Vendor Profile
            let vendorId;
            const vendorRes = yield (0, db_1.query)(`
            INSERT INTO vendors (user_id, business_name, description, status, rating)
            VALUES ($1, $2, $3, 'active', 4.5)
            ON CONFLICT (user_id) DO UPDATE SET business_name = $2
            RETURNING id
        `, [vendorUserId, 'Spicy Tacos', 'Authentic Mexican Street Food']);
            if (vendorRes.rows.length > 0) {
                vendorId = vendorRes.rows[0].id;
            }
            else {
                const fetch = yield (0, db_1.query)('SELECT id FROM vendors WHERE user_id = $1', [vendorUserId]);
                vendorId = fetch.rows[0].id;
            }
            // 3. Products
            console.log('Seeding Products...');
            // First delete existing products for this vendor to enable re-seeding
            yield (0, db_1.query)('DELETE FROM products WHERE vendor_id = $1', [vendorId]);
            const products = [
                { name: 'Spicy Beef Taco', price: 150.00, category: 'Tacos', image: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400', desc: 'Ground beef with special spices' },
                { name: 'Chicken Fajita', price: 280.00, category: 'Fajitas', image: 'https://images.unsplash.com/photo-1534352956036-cd81e27dd615?w=400', desc: 'Grilled chicken with peppers and onions' },
                { name: 'Nachos Supreme', price: 320.00, category: 'Sides', image: 'https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?w=400', desc: 'Loaded nachos with cheese and jalapenos' },
                { name: 'Horchata', price: 120.00, category: 'Drinks', image: 'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?w=400', desc: 'Traditional sweet rice drink' }
            ];
            for (const p of products) {
                yield (0, db_1.query)(`
                INSERT INTO products (vendor_id, name, price, category, description, image_url, is_available)
                VALUES ($1, $2, $3, $4, $5, $6, true)
            `, [vendorId, p.name, p.price, p.category, p.desc, p.image]);
            }
            // 4. Customer (John)
            console.log('Seeding Customer (John)...');
            yield (0, db_1.query)(`
            INSERT INTO users (full_name, email, password_hash, role)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (email) DO UPDATE SET password_hash = $3
        `, ['John Customer', 'john.customer@test.com', 'password', 'customer']);
            const custRes = yield (0, db_1.query)('SELECT id FROM users WHERE email = $1', ['john.customer@test.com']);
            const customerId = custRes.rows[0].id;
            // 5. Partners (Mike & Tom)
            console.log('Seeding Partners...');
            const partners = [
                { name: 'Mike Driver', email: 'mike.driver@test.com' },
                { name: 'Tom Driver', email: 'tom@driver.com' }
            ];
            for (const p of partners) {
                yield (0, db_1.query)(`
                INSERT INTO users (full_name, email, password_hash, role, is_available, latitude, longitude)
                VALUES ($1, $2, $3, 'delivery_partner', true, 12.9716, 77.5946)
                ON CONFLICT (email) DO UPDATE SET password_hash = $3
            `, [p.name, p.email, 'password']);
            }
            // 6. Mock Orders
            console.log('Creating Mock Orders...');
            // Clear old orders for this customer/vendor
            yield (0, db_1.query)('DELETE FROM orders WHERE customer_id = $1 AND vendor_id = $2', [customerId, vendorId]);
            // Completed order (for earnings stats)
            yield (0, db_1.query)(`
            INSERT INTO orders (customer_id, vendor_id, total_amount, status, created_at)
            VALUES ($1, $2, 450.00, 'delivered', NOW() - INTERVAL '2 days')
        `, [customerId, vendorId]);
            // Active order
            yield (0, db_1.query)(`
            INSERT INTO orders (customer_id, vendor_id, total_amount, status, created_at)
            VALUES ($1, $2, 280.00, 'preparing', NOW())
        `, [customerId, vendorId]);
            console.log('--- SEEDING COMPLETE ---');
            console.log('Admin: admin@gourmetflow.com');
            console.log('Vendor: sarah.vendor@pizza.com');
            console.log('Customer: john.customer@test.com');
            console.log('Partner: mike.driver@test.com');
        }
        catch (err) {
            console.error('Seeding failed:', err);
        }
        finally {
            process.exit();
        }
    });
}
seedFull();
