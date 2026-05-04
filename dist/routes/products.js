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
// Get products (optional filter by vendor)
router.get('/', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { vendorId } = req.query;
    try {
        let sql = 'SELECT * FROM products';
        const params = [];
        if (vendorId) {
            sql += ' WHERE vendor_id = $1';
            params.push(vendorId);
        }
        sql += ' ORDER BY created_at DESC';
        const { rows } = yield (0, db_1.query)(sql, params);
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
// Add Product
router.post('/', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { vendor_id, name, price, category, description, image_url } = req.body;
    try {
        const { rows } = yield (0, db_1.query)('INSERT INTO products (vendor_id, name, price, category, description, image_url) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *', [vendor_id, name, price, category, description, image_url || null]);
        res.status(201).json({
            status: 'success',
            data: rows[0]
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to add product' });
    }
}));
// Update Product
router.put('/:id', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    const { name, price, category, description, image_url } = req.body;
    try {
        const { rows } = yield (0, db_1.query)('UPDATE products SET name = $1, price = $2, category = $3, description = $4, image_url = $5, updated_at = NOW() WHERE id = $6 RETURNING *', [name, price, category, description, image_url || null, id]);
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Product not found' });
        }
        res.json({
            status: 'success',
            data: rows[0]
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update product' });
    }
}));
// Delete Product
router.delete('/:id', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    try {
        const { rows } = yield (0, db_1.query)('DELETE FROM products WHERE id = $1 RETURNING *', [id]);
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Product not found' });
        }
        res.json({
            status: 'success',
            message: 'Product deleted',
            data: rows[0]
        });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to delete product' });
    }
}));
exports.default = router;
