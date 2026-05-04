import { Router } from 'express';
import { query } from '../db';

const router = Router();

// Get active deliveries for a partner
router.get('/active/:partnerId', async (req, res) => {
    const { partnerId } = req.params;
    try {
        const { rows } = await query(`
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
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});

// Get delivery info by order ID (Live Tracking)
router.get('/order/:orderId', async (req, res) => {
    const { orderId } = req.params;
    try {
        const { rows } = await query(`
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
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});

// Update Delivery Status (Accept -> Picked Up -> Delivered)
router.post('/status', async (req, res) => {
    const { deliveryId, status, lat, lng } = req.body;

    try {
        // 1. Update Delivery
        await query(`
      UPDATE deliveries 
      SET status = $1, current_latitude = $2, current_longitude = $3, updated_at = NOW()
      WHERE id = $4
    `, [status, lat, lng, deliveryId]);

        // 2. Sync with Order Status
        const { rows: deliveryLogs } = await query('SELECT order_id, partner_id FROM deliveries WHERE id = $1', [deliveryId]);
        if (deliveryLogs.length > 0) {
            const orderId = deliveryLogs[0].order_id;
            const partnerId = deliveryLogs[0].partner_id;

            if (status === 'picked_up') {
                await query("UPDATE orders SET status = 'out_for_delivery' WHERE id = $1", [orderId]);
            } else if (status === 'completed') {
                await query("UPDATE orders SET status = 'delivered' WHERE id = $1", [orderId]);
                await query('UPDATE users SET is_available = TRUE WHERE id = $1', [partnerId]);
                console.log(`[Notification] Order ${orderId} delivered!`);
            }
        }

        res.json({ status: 'success', message: 'Status updated' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update status' });
    }
});

export default router;
