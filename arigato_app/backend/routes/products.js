const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// GET tous les produits
router.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM products ORDER BY id');
        res.json(result.rows.map(p => ({
            ...p,
            price: parseFloat(p.price),
            stock: parseInt(p.stock)
        })));
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST créer un produit
router.post('/', async (req, res) => {
    try {
        const { name, price, stock } = req.body;
        
        if (!name || !name.trim()) {
            return res.status(400).json({ error: 'Nom du produit requis' });
        }
        
        const result = await pool.query(
            'INSERT INTO products (name, price, stock) VALUES ($1, $2, $3) RETURNING *',
            [name.trim(), price || 0, stock || 0]
        );
        
        console.log('✅ Produit ajouté:', result.rows[0].name);
        res.status(201).json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// PUT modifier un produit
router.put('/:id', async (req, res) => {
    try {
        const { name, price, stock } = req.body;
        const result = await pool.query(
            'UPDATE products SET name=$1, price=$2, stock=$3 WHERE id=$4 RETURNING *',
            [name, price, stock, req.params.id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Produit non trouvé' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE un produit
router.delete('/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM products WHERE id=$1', [req.params.id]);
        res.json({ message: 'Produit supprimé' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;