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
function createVendorWithUser() {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            console.log('=== CREATING NEW VENDOR: Sarah\'s Pizza ===');
            const email = 'sarah.vendor@pizza.com';
            const password = 'password';
            // 1. Create the vendor_admin user
            console.log('Step 1: Creating vendor_admin user...');
            const userRes = yield (0, db_1.query)(`
            INSERT INTO users (full_name, email, password_hash, role)
            VALUES ($1, $2, $3, $4)
            RETURNING id, email, full_name
        `, ['Sarah Pizza Owner', email, password, 'vendor_admin']);
            const userId = userRes.rows[0].id;
            console.log(`✓ User created: ${userRes.rows[0].full_name} (${userRes.rows[0].email})`);
            console.log(`  User ID: ${userId}`);
            // 2. Create the vendor business
            console.log('\nStep 2: Creating vendor business...');
            const vendorRes = yield (0, db_1.query)(`
            INSERT INTO vendors (user_id, business_name, description, status)
            VALUES ($1, $2, $3, 'active')
            RETURNING id, business_name
        `, [userId, 'Sarah\'s Pizza House', 'Authentic New York style pizza and Italian cuisine']);
            const vendorId = vendorRes.rows[0].id;
            console.log(`✓ Vendor created: ${vendorRes.rows[0].business_name}`);
            console.log(`  Vendor ID: ${vendorId}`);
            // 3. Add some menu items
            console.log('\nStep 3: Adding menu items...');
            const products = [
                { name: 'Pepperoni Pizza', price: 14.99, category: 'Main', desc: 'Classic pepperoni with mozzarella' },
                { name: 'Caesar Salad', price: 8.99, category: 'Sides', desc: 'Fresh romaine with parmesan' },
                { name: 'Tiramisu', price: 6.99, category: 'Desserts', desc: 'Traditional Italian dessert' },
            ];
            for (const p of products) {
                yield (0, db_1.query)(`
                INSERT INTO products (vendor_id, name, price, category, description)
                VALUES ($1, $2, $3, $4, $5)
            `, [vendorId, p.name, p.price, p.category, p.desc]);
                console.log(`  ✓ ${p.name} - $${p.price}`);
            }
            console.log('\n=== VENDOR SETUP COMPLETE ===');
            console.log(`\nLogin credentials:`);
            console.log(`  Email: ${email}`);
            console.log(`  Password: ${password}`);
            console.log(`  Role: vendor_admin`);
        }
        catch (err) {
            console.error('ERROR:', err);
        }
        finally {
            process.exit();
        }
    });
}
createVendorWithUser();
