import { Router } from 'express';
import { query } from '../db';
import { assignPartnerToOrder } from '../services/assignmentService';

const router = Router();

// Get orders (Super Admin view or filter by Vendor)
router.get('/', async (req, res) => {
    try {
        const { vendorId } = req.query;
        let queryStr = `
      SELECT o.*, v.business_name as vendor_name, u.full_name as customer_name 
      FROM orders o
      LEFT JOIN vendors v ON o.vendor_id = v.id
      LEFT JOIN users u ON o.customer_id = u.id
    `;
        const params: any[] = [];

        if (vendorId) {
            queryStr += ' WHERE o.vendor_id = $1';
            params.push(vendorId);
        }

        queryStr += ' ORDER BY o.created_at DESC';

        const { rows } = await query(queryStr, params);
        res.json({
            status: 'success',
            results: rows.length,
            data: rows
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});

// Create new order
router.post('/', async (req, res) => {
    const { customer_id, vendor_id, total_amount, items } = req.body;

    // Note: In a real app, use a transaction (BEGIN...COMMIT)
    try {
        // 1. Create Order
        const orderResult = await query(
            'INSERT INTO orders (customer_id, vendor_id, total_amount) VALUES ($1, $2, $3) RETURNING *',
            [customer_id, vendor_id, total_amount]
        );
        const order = orderResult.rows[0];

        // 2. Create Order Items (Simplified loop)
        if (items && items.length > 0) {
            for (const item of items) {
                await query(
                    'INSERT INTO order_items (order_id, product_id, quantity, price_at_time) VALUES ($1, $2, $3, $4)',
                    [order.id, item.product_id, item.quantity, item.price]
                );
            }
        }

        res.status(201).json({
            status: 'success',
            data: order,
            message: 'Order placed'
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to create order' });
    }
});

// Update order status
router.patch('/:id', async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    try {
        const { rows } = await query(
            'UPDATE orders SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
            [status, id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ error: 'Order not found' });
        }

        const updatedOrder = rows[0];

        // Trigger Auto-Assignment ONLY when status becomes 'ready'
        if (status === 'ready') {
            console.log(`[StatusUpdate] Order ${id} is READY. Triggering assignment...`);
            assignPartnerToOrder(id, 0, 0).catch(err => console.error(err));
        }

        res.json({
            status: 'success',
            data: updatedOrder
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update order' });
    }
});

export default router;
