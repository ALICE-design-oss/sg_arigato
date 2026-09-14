const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// GET tous les clients (triés par date de dernière commande)
router.get('/', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM customers ORDER BY last_order_date DESC NULLS LAST'
        );
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST créer ou mettre à jour un client
router.post('/', async (req, res) => {
    try {
        const { name, phone, total_orders, total_spent, last_order_date } = req.body;
        
        const result = await pool.query(
            `INSERT INTO customers (name, phone, total_orders, total_spent, last_order_date)
             VALUES ($1,$2,$3,$4,$5)
             ON CONFLICT (phone) DO UPDATE SET 
                name = EXCLUDED.name,
                total_orders = EXCLUDED.total_orders,
                total_spent = EXCLUDED.total_spent,
                last_order_date = EXCLUDED.last_order_date
             RETURNING *`,
            [name, phone, total_orders || 0, total_spent || 0, last_order_date]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// PUT modifier un client
router.put('/:id', async (req, res) => {
    try {
        const { name, phone, total_orders, total_spent, last_order_date } = req.body;
        const result = await pool.query(
            `UPDATE customers SET 
                name=$1, phone=$2, total_orders=$3,
                total_spent=$4, last_order_date=$5 
             WHERE id=$6 RETURNING *`,
            [name, phone, total_orders, total_spent, last_order_date, req.params.id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Client non trouvé' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE supprimer un client
router.delete('/:id', async (req, res) => {
    try {
        const result = await pool.query(
            'DELETE FROM customers WHERE id=$1 RETURNING *',
            [req.params.id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Client non trouvé' });
        }
        
        console.log('🗑️ Client supprimé:', result.rows[0].name);
        res.json({ message: 'Client supprimé' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;