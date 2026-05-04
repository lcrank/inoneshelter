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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const helmet_1 = __importDefault(require("helmet"));
const db_1 = require("./db");
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 5000;
app.use((0, cors_1.default)());
app.use((0, helmet_1.default)());
app.use(express_1.default.json());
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
app.post('/api/auth/login', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ error: 'Missing credentials' });
    }
    try {
        const { rows } = yield (0, db_1.query)('SELECT * FROM users WHERE email = $1', [email]);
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
            const vendorRes = yield (0, db_1.query)('SELECT id, business_name FROM vendors WHERE user_id = $1', [user.id]);
            if (vendorRes.rows.length > 0) {
                vendorId = vendorRes.rows[0].id;
                businessName = vendorRes.rows[0].business_name;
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
                vendor_id: vendorId, // Key addition
                business_name: businessName // Vendor business name
            }
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
}));
// Signup endpoint
app.post('/api/auth/signup', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { email, password, full_name, phone_number, role } = req.body;
    if (!email || !password || !full_name || !role) {
        return res.status(400).json({ error: 'Missing required fields' });
    }
    // Validate role
    const validRoles = ['customer', 'delivery_partner'];
    if (!validRoles.includes(role)) {
        return res.status(400).json({ error: 'Invalid role' });
    }
    try {
        // Check if user exists
        const existing = yield (0, db_1.query)('SELECT id FROM users WHERE email = $1', [email]);
        if (existing.rows.length > 0) {
            return res.status(400).json({ error: 'Email already registered' });
        }
        // Create user
        const { rows } = yield (0, db_1.query)('INSERT INTO users (email, password_hash, full_name, phone_number, role) VALUES ($1, $2, $3, $4, $5) RETURNING id, email, role, full_name', [email, password, full_name, phone_number, role]);
        const newUser = rows[0];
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
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to create account' });
    }
}));
const vendor_1 = __importDefault(require("./routes/vendor"));
const orders_1 = __importDefault(require("./routes/orders"));
const products_1 = __importDefault(require("./routes/products"));
const partners_1 = __importDefault(require("./routes/partners"));
const deliveries_1 = __importDefault(require("./routes/deliveries"));
app.use('/api/vendors', vendor_1.default);
app.use('/api/orders', orders_1.default);
app.use('/api/products', products_1.default);
app.use('/api/partners', partners_1.default);
app.use('/api/deliveries', deliveries_1.default);
app.listen(PORT, () => __awaiter(void 0, void 0, void 0, function* () {
    console.log(`[Server] running on http://localhost:${PORT}`);
    yield (0, db_1.checkConnection)();
}));
