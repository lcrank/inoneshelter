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
// Get Delivery Partners
router.get('/', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        // Join with users to get names
        const { rows } = yield (0, db_1.query)(`
      SELECT u.id, u.full_name as name, u.email, u.phone_number, d.status as current_status
      FROM users u
      LEFT JOIN deliveries d ON d.partner_id = u.id AND d.status IN ('assigned', 'picked_up', 'in_transit')
      WHERE u.role = 'delivery_partner'
    `);
        // Transform for frontend
        const partners = rows.map(row => ({
            id: row.id,
            name: row.name,
            status: row.current_status ? 'Busy' : 'Online', // Simplified status logic
            phone: row.phone_number,
            currentOrder: row.current_status ? 'Active Delivery' : null
        }));
        res.json({
            status: 'success',
            results: partners.length,
            data: partners
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}));
// Get Delivery Partner Stats (Completed orders and earnings)
router.get('/:id/stats', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    try {
        const { rows } = yield (0, db_1.query)(`
            SELECT 
                COUNT(d.id) as completed_count,
                COALESCE(SUM(o.total_amount * 0.1), 0) as total_earnings
            FROM deliveries d
            JOIN orders o ON d.order_id = o.id
            WHERE d.partner_id = $1 AND d.status = 'completed'
        `, [id]);
        res.json({
            status: 'success',
            data: {
                completedOrders: parseInt(rows[0].completed_count),
                earnings: parseFloat(rows[0].total_earnings).toFixed(2)
            }
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}));
// Update Partner Availability (Online/Offline)
router.put('/:id/availability', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    const { is_available } = req.body;
    try {
        const { rows } = yield (0, db_1.query)('UPDATE users SET is_available = $1 WHERE id = $2 AND role = \'delivery_partner\' RETURNING id, is_available', [is_available, id]);
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Partner not found' });
        }
        res.json({
            status: 'success',
            message: `Partner is now ${is_available ? 'online' : 'offline'}`,
            data: rows[0]
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}));
exports.default = router;
