import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import helmet from 'helmet';
import { query, checkConnection } from './db';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(helmet());
app.use(express.json());

// Twilio Setup (Optional)
import twilio from 'twilio';
const twilioClient = process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN
    ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
    : null;
const otpStore = new Map<string, { otp: string, expires: number }>();

// Request Logging
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// Basic Health Check
app.get('/', (req, res) => {
    res.json({
        status: 'success',
        message: 'Pristonix API Gateway v1.0.0',
        timestamp: new Date().toISOString()
    });
});

// Real Auth Routes
app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'Missing credentials' });
    }

    try {
        const { rows } = await query('SELECT * FROM users WHERE email = $1', [email]);

        if (rows.length === 0) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        const user = rows[0];

        // Simple password check (In real apps, use bcrypt.compare)
        if (user.password_hash !== password) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        let vendorId = null;
        let businessName = null;
        if (user.role === 'vendor_admin') {
            const vendorRes = await query('SELECT id, business_name, service_type, logo_url, theme_color FROM vendors WHERE user_id = $1', [user.id]);
            if (vendorRes.rows.length > 0) {
                vendorId = vendorRes.rows[0].id;
                businessName = vendorRes.rows[0].business_name;
                (user as any).service_type = vendorRes.rows[0].service_type || 'food';
                (user as any).logo_url = vendorRes.rows[0].logo_url;
                (user as any).theme_color = vendorRes.rows[0].theme_color || '#f59e0b';
            }
        }

        res.json({
            status: 'success',
            token: 'mock-jwt-token-' + Date.now(),
            user: {
                id: user.id,
                email: user.email,
                role: user.role,
                name: user.full_name,
                vendor_id: vendorId,
                business_name: businessName,
                service_type: (user as any).service_type || 'food',
                logo_url: (user as any).logo_url,
                theme_color: (user as any).theme_color
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Signup endpoint
app.post('/api/auth/signup', async (req, res) => {
    const { email, password, full_name, phone_number, role, business_name, description, logo_url, service_type, theme_color } = req.body;

    if (!email || !password || !full_name || !role) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    // Validate role
    const validRoles = ['customer', 'delivery_partner', 'vendor_admin'];
    if (!validRoles.includes(role)) {
        return res.status(400).json({ error: 'Invalid role' });
    }

    try {
        // Check if user exists
        const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
        if (existing.rows.length > 0) {
            return res.status(400).json({ error: 'Email already registered' });
        }

        // Create user
        const { rows } = await query(
            'INSERT INTO users (email, password_hash, full_name, phone_number, role) VALUES ($1, $2, $3, $4, $5) RETURNING id, email, role, full_name',
            [email, password, full_name, phone_number, role]
        );

        const newUser = rows[0];

        // If vendor, create vendor record
        if (role === 'vendor_admin') {
            const bName = business_name || `${full_name}'s Business`;

            await query(
                'INSERT INTO vendors (user_id, business_name, description, logo_url, service_type, theme_color) VALUES ($1, $2, $3, $4, $5, $6)',
                [newUser.id, bName, description || '', logo_url || '', service_type || 'food', theme_color || '#f59e0b']
            );
        }

        res.status(201).json({
            status: 'success',
            message: 'Account created successfully',
            user: {
                id: newUser.id,
                email: newUser.email,
                role: newUser.role,
                name: newUser.full_name
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to create account' });
    }
});



// Send OTP
app.post('/api/auth/send-otp', async (req, res) => {
    const { phone } = req.body;
    if (!phone) return res.status(400).json({ error: 'Phone number required' });

    try {
        // Removed user check to allow registration OTPs

        // Generate 6-digit OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const expires = Date.now() + 5 * 60 * 1000;
        otpStore.set(phone, { otp, expires });

        if (twilioClient && process.env.TWILIO_PHONE_NUMBER) {
            try {
                await twilioClient.messages.create({
                    body: `Your Pristonix Verification Code is: ${otp}`,
                    from: process.env.TWILIO_PHONE_NUMBER,
                    to: phone
                });
                console.log(`[Twilio] Sent SMS to ${phone}`);
            } catch (smsErr) {
                console.error('Twilio Error:', smsErr);
                console.log(`[Twilio Failed] OTP for ${phone}: ${otp}`);
            }
        } else {
            console.log(`[Dev Mode] OTP for ${phone}: ${otp}`);
        }

        res.json({ status: 'success', message: 'OTP sent' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});

// Verify OTP (Generic)
app.post('/api/auth/verify-otp', async (req, res) => {
    const { phone, otp } = req.body;
    if (!phone || !otp) return res.status(400).json({ error: 'Missing phone or OTP' });

    const record = otpStore.get(phone);
    if (!record) return res.status(400).json({ error: 'No OTP requested or expired' });
    if (Date.now() > record.expires) {
        otpStore.delete(phone);
        return res.status(400).json({ error: 'OTP expired' });
    }
    if (record.otp !== otp) return res.status(401).json({ error: 'Invalid OTP' });

    // Do NOT delete OTP yet if using it for registration step? 
    // Or simpler: delete it and client assumes verified.
    // Ideally for registration we might want to keep it "verified" status or just trust the client proceeds.
    // We'll delete it to prevent reuse.
    otpStore.delete(phone);

    res.json({ status: 'success', message: 'OTP verified' });
});

// Verify OTP Login
app.post('/api/auth/login-otp', async (req, res) => {
    const { phone, otp } = req.body;
    if (!phone || !otp) return res.status(400).json({ error: 'Missing phone or OTP' });

    const record = otpStore.get(phone);
    if (!record) return res.status(400).json({ error: 'No OTP requested or expired' });
    if (Date.now() > record.expires) {
        otpStore.delete(phone);
        return res.status(400).json({ error: 'OTP expired' });
    }
    if (record.otp !== otp) return res.status(401).json({ error: 'Invalid OTP' });

    otpStore.delete(phone);

    try {
        const { rows } = await query('SELECT * FROM users WHERE phone_number = $1', [phone]);
        if (rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        const user = rows[0];

        let vendorId = null;
        let businessName = null;
        if (user.role === 'vendor_admin') {
            const vendorRes = await query('SELECT id, business_name, service_type, logo_url, theme_color FROM vendors WHERE user_id = $1', [user.id]);
            if (vendorRes.rows.length > 0) {
                vendorId = vendorRes.rows[0].id;
                businessName = vendorRes.rows[0].business_name;
                (user as any).service_type = vendorRes.rows[0].service_type || 'food';
                (user as any).logo_url = vendorRes.rows[0].logo_url;
                (user as any).theme_color = vendorRes.rows[0].theme_color || '#f59e0b';
            }
        }

        res.json({
            status: 'success',
            token: 'mock-jwt-token-otp-' + Date.now(),
            user: {
                id: user.id,
                email: user.email,
                role: user.role,
                name: user.full_name,
                vendor_id: vendorId,
                business_name: businessName,
                service_type: (user as any).service_type || 'food',
                logo_url: (user as any).logo_url,
                theme_color: (user as any).theme_color
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal error' });
    }
});

import vendorRoutes from './routes/vendor';
import orderRoutes from './routes/orders';
import productRoutes from './routes/products';
import partnerRoutes from './routes/partners';
import deliveryRoutes from './routes/deliveries';
import packageRoutes from './routes/packages';

app.use('/api/vendors', vendorRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/products', productRoutes);
app.use('/api/partners', partnerRoutes);
app.use('/api/deliveries', deliveryRoutes);
app.use('/api/packages', packageRoutes);

app.listen(PORT, async () => {
    console.log(`[Server] running on http://localhost:${PORT}`);
    await checkConnection();
    try {
        await query(`
            CREATE TABLE IF NOT EXISTS package_orders (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                user_id UUID REFERENCES users(id),
                partner_id UUID REFERENCES users(id),
                pickup_location TEXT NOT NULL,
                dropoff_location TEXT NOT NULL,
                package_details TEXT,
                price DECIMAL(10,2) DEFAULT 0,
                status TEXT DEFAULT 'pending',
                partner_status TEXT DEFAULT 'pending',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            ALTER TABLE vendors ADD COLUMN IF NOT EXISTS service_type TEXT DEFAULT 'food';
            ALTER TABLE vendors ADD COLUMN IF NOT EXISTS theme_color TEXT DEFAULT '#f59e0b';
            ALTER TABLE package_orders ADD COLUMN IF NOT EXISTS partner_id UUID REFERENCES users(id);
            ALTER TABLE package_orders ADD COLUMN IF NOT EXISTS partner_status TEXT DEFAULT 'pending';
            ALTER TABLE package_orders ADD COLUMN IF NOT EXISTS tracking_id TEXT UNIQUE;
        `);
        console.log('[Database] Package Orders table initialized');
    } catch (err) {
        console.error('[Database] Failed to init package table', err);
    }
});