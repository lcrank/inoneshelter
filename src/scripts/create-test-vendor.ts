
import { query, checkConnection } from '../db';
import dotenv from 'dotenv';
dotenv.config();

async function createTestVendor() {
    await checkConnection();

    const phone = '+918270130419';
    const email = 'fasttrack@test.com';
    const password = 'password';
    const businessName = 'Fast Track Delivery';
    const logoUrl = 'https://www.creativefabrica.com/wp-content/uploads/2020/02/12/Delivery-Logo-Graphics-1-3-580x386.jpg';
    const description = JSON.stringify({
        desc: 'Biriyani Stall - Authentic & Fast',
        city: 'Chennai',
        fssai: '12345678901234',
        gst: '33AAAAA0000A1Z5'
    });

    try {
        // 1. Check/Create User
        console.log('Checking user...');
        let userId;
        const userRes = await query('SELECT id FROM users WHERE phone_number = $1', [phone]);

        if (userRes.rows.length > 0) {
            userId = userRes.rows[0].id;
            console.log('User exists:', userId);
        } else {
            console.log('Creating new user...');
            const insertRes = await query(
                'INSERT INTO users (email, password_hash, full_name, phone_number, role) VALUES ($1, $2, $3, $4, $5) RETURNING id',
                [email, password, 'Fast Track Owner', phone, 'vendor_admin']
            );
            userId = insertRes.rows[0].id;
            console.log('User created:', userId);
        }

        // 2. Check/Create Vendor
        const vendorRes = await query('SELECT id FROM vendors WHERE user_id = $1', [userId]);
        if (vendorRes.rows.length > 0) {
            console.log('Vendor already exists for this user.');
            // Update details just in case
            await query('UPDATE vendors SET business_name = $1, logo_url = $2, status = $3 WHERE user_id = $4',
                [businessName, logoUrl, 'active', userId]);
            console.log('Vendor details updated.');
        } else {
            console.log('Creating vendor profile...');
            await query(
                'INSERT INTO vendors (user_id, business_name, description, logo_url, status) VALUES ($1, $2, $3, $4, $5)',
                [userId, businessName, description, logoUrl, 'active']
            );
            console.log('Vendor created successfully and set to ACTIVE.');
        }

    } catch (err) {
        console.error('Error creating test vendor:', err);
    } finally {
        process.exit();
    }
}

createTestVendor();
