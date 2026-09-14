const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// GET statistiques du dashboard
router.get('/stats', async (req, res) => {
    try {
        // Commandes aujourd'hui (hors annulées)
        const today = await pool.query(`
            SELECT 
                COUNT(*) as count,
                COALESCE(SUM(price), 0) as revenue
            FROM orders 
            WHERE DATE(created_at) = CURRENT_DATE AND status != 'annulee'
        `);
        
        // En cours
        const inProgress = await pool.query(
            `SELECT COUNT(*) FROM orders WHERE status = 'en_cours'`
        );
        
        // Livrées
        const delivered = await pool.query(
            `SELECT COUNT(*) FROM orders WHERE status = 'livree'`
        );
        
        // CA total (hors annulées)
        const totalCA = await pool.query(`
            SELECT 
                COALESCE(SUM(price), 0) as total,
                COALESCE(SUM(advance_payment), 0) as encaisse,
                COALESCE(SUM(remaining_payment), 0) as restant
            FROM orders WHERE status != 'annulee'
        `);
        
        // Top produits
        const topProducts = await pool.query(`
            SELECT product_name, COUNT(*) as count
            FROM orders 
            WHERE product_name IS NOT NULL AND status != 'annulee'
            GROUP BY product_name 
            ORDER BY count DESC LIMIT 5
        `);
        
        res.json({
            total_orders_today: parseInt(today.rows[0].count),
            revenue_today: parseFloat(today.rows[0].revenue),
            orders_in_progress: parseInt(inProgress.rows[0].count),
            orders_delivered: parseInt(delivered.rows[0].count),
            total_revenue: parseFloat(totalCA.rows[0].total),
            total_encaisse: parseFloat(totalCA.rows[0].encaisse),
            total_restant: parseFloat(totalCA.rows[0].restant),
            top_products: topProducts.rows
        });
    } catch (error) {
        console.error('Erreur dashboard stats:', error);
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;