import { Router } from 'express';
import { query } from '../db';

const router = Router();

// Get products (optional filter by vendor)
router.get('/', async (req, res) => {
    const { vendorId } = req.query;
    try {
        let sql = 'SELECT * FROM products';
        const params: any[] = [];

        if (vendorId) {
            sql += ' WHERE vendor_id = $1';
            params.push(vendorId);
        }

        sql += ' ORDER BY created_at DESC';

        const { rows } = await query(sql, params);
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

// Add Product
router.post('/', async (req, res) => {
    const { vendor_id, name, price, category, description, image_url } = req.body;
    try {
        const { rows } = await query(
            'INSERT INTO products (vendor_id, name, price, category, description, image_url) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
            [vendor_id, name, price, category, description, image_url || null]
        );
        res.status(201).json({
            status: 'success',
            data: rows[0]
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to add product' });
    }
});

// Update Product
router.put('/:id', async (req, res) => {
    const { id } = req.params;
    const { name, price, category, description, image_url } = req.body;
    try {
        const { rows } = await query(
            'UPDATE products SET name = $1, price = $2, category = $3, description = $4, image_url = $5, updated_at = NOW() WHERE id = $6 RETURNING *',
            [name, price, category, description, image_url || null, id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ error: 'Product not found' });
        }

        res.json({
            status: 'success',
            data: rows[0]
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update product' });
    }
});

// Delete Product
router.delete('/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const { rows } = await query(
            'DELETE FROM products WHERE id = $1 RETURNING *',
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ error: 'Product not found' });
        }

        res.json({
            status: 'success',
            message: 'Product deleted',
            data: rows[0]
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to delete product' });
    }
});

export default router;
