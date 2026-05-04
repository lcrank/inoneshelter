import { Router } from 'express';
import { query } from '../db';

const router = Router();

// Get all vendors
router.get('/', async (req, res) => {
    try {
        const { rows } = await query('SELECT * FROM vendors ORDER BY created_at DESC');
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

// Create a new vendor
router.post('/', async (req, res) => {
    const { user_id, business_name, description } = req.body;
    try {
        const { rows } = await query(
            'INSERT INTO vendors (user_id, business_name, description) VALUES ($1, $2, $3) RETURNING *',
            [user_id, business_name, description]
        );
        res.status(201).json({
            status: 'success',
            data: rows[0]
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to create vendor' });
    }
});

// Update vendor status
router.patch('/:id/status', async (req, res) => {
    const { id } = req.params;
    const { status } = req.body; // 'active', 'suspended', 'rejected'

    try {
        const { rows } = await query(
            'UPDATE vendors SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
            [status, id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ error: 'Vendor not found' });
        }

        res.json({
            status: 'success',
            data: rows[0]
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Update failed' });
    }
});

// Delete Vendor
router.delete('/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await query('DELETE FROM vendors WHERE id = $1', [id]);
        res.json({ status: 'success', message: 'Vendor deleted' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to delete vendor' });
    }
});

// Get vendor stats (Today's earnings, orders to fulfill, store rating, etc.)
router.get('/:id/stats', async (req, res) => {
    const { id } = req.params;
    try {
        // 1. Today's Earnings
        const earningsResult = await query(`
            SELECT COALESCE(SUM(total_amount), 0) as total
            FROM orders
            WHERE vendor_id = $1 
              AND status = 'delivered'
              AND created_at >= CURRENT_DATE
        `, [id]);

        // 2. Orders to Fulfill
        const ordersResult = await query(`
            SELECT COUNT(*) as count
            FROM orders
            WHERE vendor_id = $1 
              AND status IN ('pending', 'confirmed', 'preparing', 'ready')
        `, [id]);

        // 3. Store Rating & Product Count
        const vendorResult = await query('SELECT rating FROM vendors WHERE id = $1', [id]);
        const productsResult = await query('SELECT COUNT(*) as count FROM products WHERE vendor_id = $1', [id]);

        res.json({
            status: 'success',
            data: {
                todayEarnings: parseFloat(earningsResult.rows[0].total).toFixed(2),
                ordersToFulfill: parseInt(ordersResult.rows[0].count),
                rating: vendorResult.rows[0]?.rating || '4.5',
                activeProducts: parseInt(productsResult.rows[0].count)
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
});

export default router;
