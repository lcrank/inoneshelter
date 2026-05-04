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
// Get active deliveries for a partner
router.get('/active/:partnerId', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { partnerId } = req.params;
    try {
        const { rows } = yield (0, db_1.query)(`
      SELECT d.*, o.total_amount, u.full_name as customer_name, u.phone_number as customer_phone,
             a.street_address, a.city
      FROM deliveries d
      JOIN orders o ON d.order_id = o.id
      JOIN users u ON o.customer_id = u.id
      LEFT JOIN addresses a ON o.delivery_address_id = a.id
      WHERE d.partner_id = $1 AND d.status NOT IN ('completed', 'failed')
    `, [partnerId]);
        res.json({
            status: 'success',
            data: rows
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}));
// Get delivery info by order ID (Live Tracking)
router.get('/order/:orderId', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { orderId } = req.params;
    try {
        const { rows } = yield (0, db_1.query)(`
            SELECT d.*, u.full_name as partner_name, u.phone_number as partner_phone
            FROM deliveries d
            JOIN users u ON d.partner_id = u.id
            WHERE d.order_id = $1
            ORDER BY d.created_at DESC
            LIMIT 1
        `, [orderId]);
        res.json({
            status: 'success',
            data: rows[0] || null
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}));
// Update Delivery Status (Accept -> Picked Up -> Delivered)
router.post('/status', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { deliveryId, status, lat, lng } = req.body;
    try {
        // 1. Update Delivery
        yield (0, db_1.query)(`
      UPDATE deliveries 
      SET status = $1, current_latitude = $2, current_longitude = $3, updated_at = NOW()
      WHERE id = $4
    `, [status, lat, lng, deliveryId]);
        // 2. Sync with Order Status
        const { rows: deliveryLogs } = yield (0, db_1.query)('SELECT order_id, partner_id FROM deliveries WHERE id = $1', [deliveryId]);
        if (deliveryLogs.length > 0) {
            const orderId = deliveryLogs[0].order_id;
            const partnerId = deliveryLogs[0].partner_id;
            if (status === 'picked_up') {
                yield (0, db_1.query)("UPDATE orders SET status = 'out_for_delivery' WHERE id = $1", [orderId]);
            }
            else if (status === 'completed') {
                yield (0, db_1.query)("UPDATE orders SET status = 'delivered' WHERE id = $1", [orderId]);
                yield (0, db_1.query)('UPDATE users SET is_available = TRUE WHERE id = $1', [partnerId]);
                console.log(`[Notification] Order ${orderId} delivered!`);
            }
        }
        res.json({ status: 'success', message: 'Status updated' });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update status' });
    }
}));
exports.default = router;
