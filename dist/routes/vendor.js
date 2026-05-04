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
const express_1 = require("express");
const db_1 = require("../db");
const router = (0, express_1.Router)();
// Get all vendors
router.get('/', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { rows } = yield (0, db_1.query)('SELECT * FROM vendors ORDER BY created_at DESC');
        res.json({
            status: 'success',
            results: rows.length,
            data: rows
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}));
// Create a new vendor
router.post('/', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { user_id, business_name, description } = req.body;
    try {
        const { rows } = yield (0, db_1.query)('INSERT INTO vendors (user_id, business_name, description) VALUES ($1, $2, $3) RETURNING *', [user_id, business_name, description]);
        res.status(201).json({
            status: 'success',
            data: rows[0]
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to create vendor' });
    }
}));
// Get vendor stats (Today's earnings, orders to fulfill, store rating, etc.)
router.get('/:id/stats', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    const { id } = req.params;
    try {
        // 1. Today's Earnings
        const earningsResult = yield (0, db_1.query)(`
            SELECT COALESCE(SUM(total_amount), 0) as total
            FROM orders
            WHERE vendor_id = $1 
              AND status = 'delivered'
              AND created_at >= CURRENT_DATE
        `, [id]);
        // 2. Orders to Fulfill
        const ordersResult = yield (0, db_1.query)(`
            SELECT COUNT(*) as count
            FROM orders
            WHERE vendor_id = $1 
              AND status IN ('pending', 'confirmed', 'preparing', 'ready')
        `, [id]);
        // 3. Store Rating & Product Count
        const vendorResult = yield (0, db_1.query)('SELECT rating FROM vendors WHERE id = $1', [id]);
        const productsResult = yield (0, db_1.query)('SELECT COUNT(*) as count FROM products WHERE vendor_id = $1', [id]);
        res.json({
            status: 'success',
            data: {
                todayEarnings: parseFloat(earningsResult.rows[0].total).toFixed(2),
                ordersToFulfill: parseInt(ordersResult.rows[0].count),
                rating: ((_a = vendorResult.rows[0]) === null || _a === void 0 ? void 0 : _a.rating) || '4.5',
                activeProducts: parseInt(productsResult.rows[0].count)
            }
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}));
exports.default = router;
