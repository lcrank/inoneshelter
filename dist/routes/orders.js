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
const assignmentService_1 = require("../services/assignmentService");
const router = (0, express_1.Router)();
// Get orders (Super Admin view or filter by Vendor)
router.get('/', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { vendorId } = req.query;
        let queryStr = `
      SELECT o.*, v.business_name as vendor_name, u.full_name as customer_name 
      FROM orders o
      LEFT JOIN vendors v ON o.vendor_id = v.id
      LEFT JOIN users u ON o.customer_id = u.id
    `;
        const params = [];
        if (vendorId) {
            queryStr += ' WHERE o.vendor_id = $1';
            params.push(vendorId);
        }
        queryStr += ' ORDER BY o.created_at DESC';
        const { rows } = yield (0, db_1.query)(queryStr, params);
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
// Create new order
router.post('/', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { customer_id, vendor_id, total_amount, items } = req.body;
    // Note: In a real app, use a transaction (BEGIN...COMMIT)
    try {
        // 1. Create Order
        const orderResult = yield (0, db_1.query)('INSERT INTO orders (customer_id, vendor_id, total_amount) VALUES ($1, $2, $3) RETURNING *', [customer_id, vendor_id, total_amount]);
        const order = orderResult.rows[0];
        // 2. Create Order Items (Simplified loop)
        if (items && items.length > 0) {
            for (const item of items) {
                yield (0, db_1.query)('INSERT INTO order_items (order_id, product_id, quantity, price_at_time) VALUES ($1, $2, $3, $4)', [order.id, item.product_id, item.quantity, item.price]);
            }
        }
        res.status(201).json({
            status: 'success',
            data: order,
            message: 'Order placed'
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to create order' });
    }
}));
// Update order status
router.patch('/:id', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    const { status } = req.body;
    try {
        const { rows } = yield (0, db_1.query)('UPDATE orders SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *', [status, id]);
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Order not found' });
        }
        const updatedOrder = rows[0];
        // Trigger Auto-Assignment ONLY when status becomes 'ready'
        if (status === 'ready') {
            console.log(`[StatusUpdate] Order ${id} is READY. Triggering assignment...`);
            (0, assignmentService_1.assignPartnerToOrder)(id, 0, 0).catch(err => console.error(err));
        }
        res.json({
            status: 'success',
            data: updatedOrder
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update order' });
    }
}));
exports.default = router;
