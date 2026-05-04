
import { Router } from 'express';
import { query } from '../db';

const router = Router();

// Create a package delivery request
router.post('/create', async (req, res) => {
    const { userId, pickup, dropoff, details, price, partnerId } = req.body;

    if (!userId || !pickup || !dropoff) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    try {
        // Check availability
        if (partnerId) {
            const activeRes = await query(
                `SELECT COUNT(*) as count FROM package_orders 
                 WHERE partner_id = $1 AND status IN ('assigned', 'picked_up', 'in_transit')`,
                [partnerId]
            );
            if (parseInt(activeRes.rows[0].count) > 0) {
                return res.status(409).json({ error: 'Selected partner is currently busy with another delivery.' });
            }
        }

        const status = partnerId ? 'assigned' : 'pending';
        const finalPartnerId = partnerId || null;
        const trackingId = 'TRK-' + Math.random().toString(36).substring(2, 10).toUpperCase();

        const result = await query(
            `INSERT INTO package_orders 
            (user_id, pickup_location, dropoff_location, package_details, price, status, partner_id, tracking_id) 
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
            RETURNING *`,
            [userId, pickup, dropoff, details || 'Standard Package', price || 50.00, status, finalPartnerId, trackingId]
        );

        res.status(201).json({ status: 'success', data: result.rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to create package request' });
    }
});

// Get available jobs for partners
router.get('/available', async (req, res) => {
    try {
        const result = await query(
            `SELECT p.*, u.full_name as customer_name, u.phone_number as customer_phone
             FROM package_orders p
             JOIN users u ON p.user_id = u.id
             WHERE p.status = 'pending'
             ORDER BY p.created_at DESC`
        );
        res.json({ status: 'success', data: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch jobs' });
    }
});

// Accept a job
router.post('/:id/accept', async (req, res) => {
    const { id } = req.params;
    const { partnerId } = req.body;

    if (!partnerId) return res.status(400).json({ error: 'Partner ID required' });

    try {
        const result = await query(
            `UPDATE package_orders 
             SET partner_id = $1, status = 'assigned' 
             WHERE id = $2 AND status = 'pending' 
             RETURNING *`,
            [partnerId, id]
        );

        if (result.rows.length === 0) {
            return res.status(400).json({ error: 'Job not found or already taken' });
        }

        res.json({ status: 'success', data: result.rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to accept job' });
    }
});

// Get User History
router.get('/history/:userId', async (req, res) => {
    const { userId } = req.params;
    try {
        const result = await query(
            `SELECT * FROM package_orders WHERE user_id = $1 ORDER BY created_at DESC`,
            [userId]
        );
        res.json({ status: 'success', data: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch history' });
    }
});

// Get ALL active packages (For Vendor Dashboard)
router.get('/all_active', async (req, res) => {
    try {
        const result = await query(
            `SELECT p.*, u.full_name as customer_name, u.phone_number as customer_phone, part.full_name as partner_name
             FROM package_orders p
             LEFT JOIN users u ON p.user_id = u.id
             LEFT JOIN users part ON p.partner_id = part.id
             WHERE p.status IN ('assigned', 'picked_up', 'in_transit')
             ORDER BY p.created_at DESC`
        );
        res.json({ status: 'success', data: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch active packages' });
    }
});

// Update Package Status
router.post('/status', async (req, res) => {
    const { id, status } = req.body;
    try {
        const result = await query(
            `UPDATE package_orders SET status = $1 WHERE id = $2 RETURNING *`,
            [status, id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Package not found' });
        res.json({ status: 'success', data: result.rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Update failed' });
    }
});



// Partner Queue (Active)
router.get('/partner/queue/:partnerId', async (req, res) => {
    const { partnerId } = req.params;
    try {
        const result = await query(
            `SELECT p.*, u.full_name as customer_name, u.phone_number as customer_phone
             FROM package_orders p
             JOIN users u ON p.user_id = u.id
             WHERE p.partner_id = $1 AND p.status IN ('assigned', 'picked_up', 'in_transit')
             ORDER BY p.created_at ASC`,
            [partnerId]
        );
        res.json({ status: 'success', data: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch queue' });
    }
});

// Partner History (Completed)
router.get('/partner/history/:partnerId', async (req, res) => {
    const { partnerId } = req.params;
    try {
        const result = await query(
            `SELECT p.*, u.full_name as customer_name, u.phone_number as customer_phone
             FROM package_orders p
             JOIN users u ON p.user_id = u.id
             WHERE p.partner_id = $1 AND p.status IN ('delivered', 'cancelled', 'completed')
             ORDER BY p.created_at DESC`,
            [partnerId]
        );
        res.json({ status: 'success', data: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch history' });
    }
});

export default router;
