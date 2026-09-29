
/*
const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const upload = require('../middleware/upload');

// GET toutes les commandes
router.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM orders ORDER BY created_at DESC');
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET statistiques
router.get('/stats', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                COUNT(*) as total_orders,
                COALESCE(SUM(CASE WHEN status != 'annulee' THEN price ELSE 0 END), 0) as total_revenue,
                COALESCE(SUM(CASE WHEN status != 'annulee' THEN advance_payment ELSE 0 END), 0) as total_encaisse,
                COALESCE(SUM(CASE WHEN status != 'annulee' THEN remaining_payment ELSE 0 END), 0) as total_restant,
                COUNT(CASE WHEN status = 'en_cours' THEN 1 END) as en_cours,
                COUNT(CASE WHEN status = 'prête' THEN 1 END) as prete,
                COUNT(CASE WHEN status = 'livree' THEN 1 END) as livree,
                COUNT(CASE WHEN status = 'annulee' THEN 1 END) as annulee
            FROM orders
        `);
        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET une commande
router.get('/:id', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM orders WHERE id=$1', [req.params.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Commande non trouvée' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST créer une commande (avec image optionnelle)
router.post('/', upload.single('design_image'), async (req, res) => {
    const client = await pool.connect();
    try {
        const {
            customer_name, customer_phone, product_id, product_name,
            customization_message, unit_price, quantity, price,
            advance_payment, delivery_datetime, delivery_type,
            delivery_address, status = 'en_cours'
        } = req.body;
        
        const qty = parseInt(quantity) || 1;
        const totalPrice = parseFloat(price) || (parseFloat(unit_price) * qty);
        const advance = parseFloat(advance_payment) || 0;
        const remaining = totalPrice - advance;
        
        if (advance > totalPrice) {
            return res.status(400).json({ error: 'Avance supérieure au total' });
        }
        
        const imagePath = req.file ? `/uploads/${req.file.filename}` : null;
        
        await client.query('BEGIN');
        
        const result = await client.query(
            `INSERT INTO orders (
                customer_name, customer_phone, product_id, product_name,
                customization_message, unit_price, quantity, price,
                advance_payment, remaining_payment, design_image_path,
                delivery_datetime, delivery_type, delivery_address, status
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
            RETURNING *`,
            [customer_name, customer_phone, product_id, product_name,
             customization_message, unit_price, qty, totalPrice,
             advance, remaining, imagePath,
             delivery_datetime, delivery_type, delivery_address, status]
        );
        
        // Décrémenter le stock
        if (status !== 'annulee' && product_id) {
            const stockRes = await client.query(
                'UPDATE products SET stock = stock - $1 WHERE id = $2 RETURNING stock',
                [qty, product_id]
            );
            const newStock = stockRes.rows[0]?.stock || 0;
            
            await client.query(
                `INSERT INTO stock_movements 
                 (product_id, product_name, type, quantity, stock_before, stock_after, reason, order_number)
                 VALUES ($1,$2,'remove',$3,$4,$5,'Commande',$6)`,
                [product_id, product_name, qty, newStock + qty, newStock, result.rows[0].order_number]
            );
            
            console.log(`📦 Stock décrémenté (-${qty}) - Nouvelle commande #${result.rows[0].order_number}`);
        }
        
        // Mettre à jour ou créer le client
        if (status !== 'annulee' && customer_phone) {
            const existing = await client.query(
                'SELECT * FROM customers WHERE phone = $1',
                [customer_phone]
            );
            
            if (existing.rows.length > 0) {
                await client.query(
                    `UPDATE customers SET 
                        total_orders = total_orders + 1,
                        total_spent = total_spent + $1, 
                        last_order_date = NOW()
                     WHERE phone = $2`,
                    [totalPrice, customer_phone]
                );
            } else if (customer_name) {
                await client.query(
                    `INSERT INTO customers (name, phone, total_orders, total_spent, last_order_date)
                     VALUES ($1,$2,1,$3,NOW())`,
                    [customer_name, customer_phone, totalPrice]
                );
            }
        }
        
        await client.query('COMMIT');
        console.log('✅ Commande créée:', result.rows[0].order_number);
        res.status(201).json(result.rows[0]);
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Erreur POST orders:', error);
        res.status(500).json({ error: error.message });
    } finally {
        client.release();
    }
});

// ============================================================
// PUT modifier une commande — GESTION COMPLÈTE DU STOCK
// ============================================================
router.put('/:id', async (req, res) => {
    const client = await pool.connect();
    try {
        const {
            customer_name, customer_phone, product_id, product_name,
            customization_message, quantity, unit_price, price,
            advance_payment, delivery_datetime, delivery_type, status
        } = req.body;
        
        const qty = parseInt(quantity) || 1;
        const totalPrice = parseFloat(price) || 0;
        const advance = parseFloat(advance_payment) || 0;
        const remaining = totalPrice - advance;
        
        // ⚠️ Capturer le nouveau produit (peut avoir changé)
        const newProductId = product_id ? parseInt(product_id) : null;
        
        await client.query('BEGIN');
        
        // Récupérer l'ancienne commande AVANT modification
        const oldOrder = await client.query(
            'SELECT status, product_id, product_name, quantity FROM orders WHERE id=$1',
            [req.params.id]
        );
        
        if (oldOrder.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Commande non trouvée' });
        }
        
        const oldStatus = oldOrder.rows[0].status;
        const oldProductId = oldOrder.rows[0].product_id ? parseInt(oldOrder.rows[0].product_id) : null;
        const oldQty = parseInt(oldOrder.rows[0].quantity) || 1;
        const oldProductName = oldOrder.rows[0].product_name;
        
        // Mettre à jour la commande (avec product_id)
        const result = await client.query(
            `UPDATE orders SET
                customer_name=$1, customer_phone=$2, product_id=$3, product_name=$4,
                customization_message=$5, quantity=$6, unit_price=$7,
                price=$8, advance_payment=$9, remaining_payment=$10,
                delivery_datetime=$11, delivery_type=$12, status=$13
             WHERE id=$14 RETURNING *`,
            [customer_name, customer_phone, newProductId, product_name,
             customization_message, qty, unit_price,
             totalPrice, advance, remaining,
             delivery_datetime, delivery_type, status, req.params.id]
        );
        
        // ============================================
        // 🔄 CAS 1 : CHANGEMENT DE PRODUIT
        // ============================================
        if (oldProductId && newProductId && oldProductId !== newProductId) {
            console.log(`🔀 Changement produit: ${oldProductName}(#${oldProductId}) → ${product_name}(#${newProductId})`);
            
            // 1. Restaurer l'ancien produit (sauf si la commande était déjà annulée)
            if (oldStatus !== 'annulee') {
                const restoreRes = await client.query(
                    'UPDATE products SET stock = stock + $1 WHERE id = $2 RETURNING stock',
                    [oldQty, oldProductId]
                );
                const stockAfter = restoreRes.rows[0]?.stock || 0;
                const stockBefore = stockAfter - oldQty;
                
                await client.query(
                    `INSERT INTO stock_movements 
                     (product_id, product_name, type, quantity, stock_before, stock_after, reason, order_number)
                     VALUES ($1,$2,'add',$3,$4,$5,'Changement produit - ancien restitué',$6)`,
                    [oldProductId, oldProductName, oldQty, stockBefore, stockAfter, result.rows[0].order_number]
                );
                
                console.log(`📦 Ancien produit restauré (+${oldQty}) → stock: ${stockAfter}`);
            }
            
            // 2. Déduire le nouveau produit (sauf si la commande est annulée)
            if (status !== 'annulee') {
                const deductRes = await client.query(
                    'UPDATE products SET stock = stock - $1 WHERE id = $2 RETURNING stock',
                    [qty, newProductId]
                );
                const stockAfter = deductRes.rows[0]?.stock || 0;
                const stockBefore = stockAfter + qty;
                
                await client.query(
                    `INSERT INTO stock_movements 
                     (product_id, product_name, type, quantity, stock_before, stock_after, reason, order_number)
                     VALUES ($1,$2,'remove',$3,$4,$5,'Changement produit - nouveau déduit',$6)`,
                    [newProductId, product_name, qty, stockBefore, stockAfter, result.rows[0].order_number]
                );
                
                console.log(`📦 Nouveau produit déduit (-${qty}) → stock: ${stockAfter}`);
            }
        }
        // ============================================
        // 🔄 CAS 2 : MÊME PRODUIT
        // ============================================
        else if (oldProductId && newProductId && oldProductId === newProductId) {
            // 2a. Annulation
            if (status === 'annulee' && oldStatus !== 'annulee') {
                const stockRes = await client.query(
                    'UPDATE products SET stock = stock + $1 WHERE id = $2 RETURNING stock',
                    [oldQty, oldProductId]
                );
                const stockAfter = stockRes.rows[0]?.stock || 0;
                const stockBefore = stockAfter - oldQty;
                
                await client.query(
                    `INSERT INTO stock_movements 
                     (product_id, product_name, type, quantity, stock_before, stock_after, reason, order_number)
                     VALUES ($1,$2,'add',$3,$4,$5,'Annulation commande',$6)`,
                    [oldProductId, oldProductName, oldQty, stockBefore, stockAfter, result.rows[0].order_number]
                );
                
                console.log(`📦 Stock réapprovisionné (+${oldQty}) - Annulation #${result.rows[0].order_number}`);
            }
            
            // 2b. Réactivation (annulee → autre)
            else if (status !== 'annulee' && oldStatus === 'annulee') {
                const stockRes = await client.query(
                    'UPDATE products SET stock = stock - $1 WHERE id = $2 RETURNING stock',
                    [qty, newProductId]
                );
                const stockAfter = stockRes.rows[0]?.stock || 0;
                const stockBefore = stockAfter + qty;
                
                await client.query(
                    `INSERT INTO stock_movements 
                     (product_id, product_name, type, quantity, stock_before, stock_after, reason, order_number)
                     VALUES ($1,$2,'remove',$3,$4,$5,'Réactivation commande',$6)`,
                    [newProductId, product_name, qty, stockBefore, stockAfter, result.rows[0].order_number]
                );
                
                console.log(`📦 Stock redécrémenté (-${qty}) - Réactivation #${result.rows[0].order_number}`);
            }
            
            // 2c. Modification de quantité (statut actif → actif)
            else if (status !== 'annulee' && oldStatus !== 'annulee' && qty !== oldQty) {
                const diff = qty - oldQty;
                
                if (diff > 0) {
                    // Quantité augmentée → retirer du stock
                    const stockRes = await client.query(
                        'UPDATE products SET stock = stock - $1 WHERE id = $2 RETURNING stock',
                        [diff, newProductId]
                    );
                    const stockAfter = stockRes.rows[0]?.stock || 0;
                    const stockBefore = stockAfter + diff;
                    
                    await client.query(
                        `INSERT INTO stock_movements 
                         (product_id, product_name, type, quantity, stock_before, stock_after, reason, order_number)
                         VALUES ($1,$2,'remove',$3,$4,$5,'Modification quantité',$6)`,
                        [newProductId, product_name, diff, stockBefore, stockAfter, result.rows[0].order_number]
                    );
                    
                    console.log(`📦 Stock ajusté (-${diff}) - Modification quantité #${result.rows[0].order_number}`);
                } else {
                    // Quantité diminuée → remettre au stock
                    const absDiff = Math.abs(diff);
                    const stockRes = await client.query(
                        'UPDATE products SET stock = stock + $1 WHERE id = $2 RETURNING stock',
                        [absDiff, newProductId]
                    );
                    const stockAfter = stockRes.rows[0]?.stock || 0;
                    const stockBefore = stockAfter - absDiff;
                    
                    await client.query(
                        `INSERT INTO stock_movements 
                         (product_id, product_name, type, quantity, stock_before, stock_after, reason, order_number)
                         VALUES ($1,$2,'add',$3,$4,$5,'Modification quantité',$6)`,
                        [newProductId, product_name, absDiff, stockBefore, stockAfter, result.rows[0].order_number]
                    );
                    
                    console.log(`📦 Stock ajusté (+${absDiff}) - Modification quantité #${result.rows[0].order_number}`);
                }
            }
        }
        
        // ============================================
        // VALIDATION PAIEMENT COMPLET
        // ============================================
        if (status === 'livree' && remaining === 0) {
            await client.query(
                'UPDATE orders SET is_paid = TRUE WHERE id = $1',
                [req.params.id]
            );
            console.log(`💰 Paiement complet validé - Commande #${result.rows[0].order_number}`);
        }
        
        await client.query('COMMIT');
        res.json(result.rows[0]);
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Erreur PUT orders:', error);
        res.status(500).json({ error: error.message });
    } finally {
        client.release();
    }
});

// DELETE une commande
router.delete('/:id', async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const order = await client.query('SELECT * FROM orders WHERE id=$1', [req.params.id]);
        
        if (order.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Commande non trouvée' });
        }
        
        const o = order.rows[0];
        
        // Réapprovisionner si la commande n'était pas déjà annulée
        if (o.status !== 'annulee' && o.product_id) {
            const stockRes = await client.query(
                'UPDATE products SET stock = stock + $1 WHERE id = $2 RETURNING stock',
                [o.quantity, o.product_id]
            );
            const stockAfter = stockRes.rows[0]?.stock || 0;
            const stockBefore = stockAfter - o.quantity;
            
            await client.query(
                `INSERT INTO stock_movements 
                 (product_id, product_name, type, quantity, stock_before, stock_after, reason, order_number)
                 VALUES ($1,$2,'add',$3,$4,$5,'Suppression commande',$6)`,
                [o.product_id, o.product_name, o.quantity, stockBefore, stockAfter, o.order_number]
            );
            
            console.log(`📦 Stock réapprovisionné (+${o.quantity}) - Suppression #${o.order_number}`);
        }
        
        await client.query('DELETE FROM orders WHERE id=$1', [req.params.id]);
        await client.query('COMMIT');
        res.json({ message: 'Commande supprimée' });
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Erreur DELETE orders:', error);
        res.status(500).json({ error: error.message });
    } finally {
        client.release();
    }
});

module.exports = router;
*/

const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const upload = require('../middleware/upload');
const jwt = require('jsonwebtoken');

// ============================================================
// 🔒 Middleware : réservé au Chef Pâtissier (admin)
// ============================================================
const requireChef = (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) {
            return res.status(401).json({ error: 'Non authentifié' });
        }
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Le rôle "admin" correspond au Chef Pâtissier dans ce projet
        if (decoded.role !== 'admin') {
            return res.status(403).json({ 
                error: 'Seul le Chef Pâtissier peut supprimer une commande' 
            });
        }
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(401).json({ error: 'Token invalide ou expiré' });
    }
};

// GET toutes les commandes
router.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM orders ORDER BY created_at DESC');
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET statistiques
router.get('/stats', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                COUNT(*) as total_orders,
                COALESCE(SUM(CASE WHEN status != 'annulee' THEN price ELSE 0 END), 0) as total_revenue,
                COALESCE(SUM(CASE WHEN status != 'annulee' THEN advance_payment ELSE 0 END), 0) as total_encaisse,
                COALESCE(SUM(CASE WHEN status != 'annulee' THEN remaining_payment ELSE 0 END), 0) as total_restant,
                COUNT(CASE WHEN status = 'en_cours' THEN 1 END) as en_cours,
                COUNT(CASE WHEN status = 'prête' THEN 1 END) as prete,
                COUNT(CASE WHEN status = 'livree' THEN 1 END) as livree,
                COUNT(CASE WHEN status = 'annulee' THEN 1 END) as annulee
            FROM orders
        `);
        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET une commande
router.get('/:id', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM orders WHERE id=$1', [req.params.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Commande non trouvée' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST créer une commande (avec image optionnelle)
router.post('/', upload.single('design_image'), async (req, res) => {
    const client = await pool.connect();
    try {
        const {
            customer_name, customer_phone, product_id, product_name,
            customization_message, unit_price, quantity, price,
            advance_payment, delivery_datetime, delivery_type,
            delivery_address, status = 'en_cours'
        } = req.body;
        
        const qty = parseInt(quantity) || 1;
        const totalPrice = parseFloat(price) || (parseFloat(unit_price) * qty);
        const advance = parseFloat(advance_payment) || 0;
        const remaining = totalPrice - advance;
        
        if (advance > totalPrice) {
            return res.status(400).json({ error: 'Avance supérieure au total' });
        }
        
        const imagePath = req.file ? `/uploads/${req.file.filename}` : null;
        
        await client.query('BEGIN');
        
        const result = await client.query(
            `INSERT INTO orders (
                customer_name, customer_phone, product_id, product_name,
                customization_message, unit_price, quantity, price,
                advance_payment, remaining_payment, design_image_path,
                delivery_datetime, delivery_type, delivery_address, status
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
            RETURNING *`,
            [customer_name, customer_phone, product_id, product_name,
             customization_message, unit_price, qty, totalPrice,
             advance, remaining, imagePath,
             delivery_datetime, delivery_type, delivery_address, status]
        );
        
        // Décrémenter le stock
        if (status !== 'annulee' && product_id) {
            const stockRes = await client.query(
                'UPDATE products SET stock = stock - $1 WHERE id = $2 RETURNING stock',
                [qty, product_id]
            );
            const newStock = stockRes.rows[0]?.stock || 0;
            
            await client.query(
                `INSERT INTO stock_movements 
                 (product_id, product_name, type, quantity, stock_before, stock_after, reason, order_number)
                 VALUES ($1,$2,'remove',$3,$4,$5,'Commande',$6)`,
                [product_id, product_name, qty, newStock + qty, newStock, result.rows[0].order_number]
            );
            
            console.log(`📦 Stock décrémenté (-${qty}) - Nouvelle commande #${result.rows[0].order_number}`);
        }
        
        // Mettre à jour ou créer le client
        if (status !== 'annulee' && customer_phone) {
            const existing = await client.query(
                'SELECT * FROM customers WHERE phone = $1',
                [customer_phone]
            );
            
            if (existing.rows.length > 0) {
                await client.query(
                    `UPDATE customers SET 
                        total_orders = total_orders + 1,
                        total_spent = total_spent + $1, 
                        last_order_date = NOW()
                     WHERE phone = $2`,
                    [totalPrice, customer_phone]
                );
            } else if (customer_name) {
                await client.query(
                    `INSERT INTO customers (name, phone, total_orders, total_spent, last_order_date)
                     VALUES ($1,$2,1,$3,NOW())`,
                    [customer_name, customer_phone, totalPrice]
                );
            }
        }
        
        await client.query('COMMIT');
        console.log('✅ Commande créée:', result.rows[0].order_number);
        res.status(201).json(result.rows[0]);
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Erreur POST orders:', error);
        res.status(500).json({ error: error.message });
    } finally {
        client.release();
    }
});

// ============================================================
// PUT modifier une commande — GESTION COMPLÈTE DU STOCK
// ============================================================
router.put('/:id', async (req, res) => {
    const client = await pool.connect();
    try {
        const {
            customer_name, customer_phone, product_id, product_name,
            customization_message, quantity, unit_price, price,
            advance_payment, delivery_datetime, delivery_type, status
        } = req.body;
        
        const qty = parseInt(quantity) || 1;
        const totalPrice = parseFloat(price) || 0;
        const advance = parseFloat(advance_payment) || 0;
        const remaining = totalPrice - advance;
        
        // ⚠️ Capturer le nouveau produit (peut avoir changé)
        const newProductId = product_id ? parseInt(product_id) : null;
        
        await client.query('BEGIN');
        
        // Récupérer l'ancienne commande AVANT modification
        const oldOrder = await client.query(
            'SELECT status, product_id, product_name, quantity FROM orders WHERE id=$1',
            [req.params.id]
        );
        
        if (oldOrder.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Commande non trouvée' });
        }
        
        const oldStatus = oldOrder.rows[0].status;
        const oldProductId = oldOrder.rows[0].product_id ? parseInt(oldOrder.rows[0].product_id) : null;
        const oldQty = parseInt(oldOrder.rows[0].quantity) || 1;
        const oldProductName = oldOrder.rows[0].product_name;
        
        // Mettre à jour la commande (avec product_id)
        const result = await client.query(
            `UPDATE orders SET
                customer_name=$1, customer_phone=$2, product_id=$3, product_name=$4,
                customization_message=$5, quantity=$6, unit_price=$7,
                price=$8, advance_payment=$9, remaining_payment=$10,
                delivery_datetime=$11, delivery_type=$12, status=$13
             WHERE id=$14 RETURNING *`,
            [customer_name, customer_phone, newProductId, product_name,
             customization_message, qty, unit_price,
             totalPrice, advance, remaining,
             delivery_datetime, delivery_type, status, req.params.id]
        );
        
        // ============================================
        // 🔄 CAS 1 : CHANGEMENT DE PRODUIT
        // ============================================
        if (oldProductId && newProductId && oldProductId !== newProductId) {
            console.log(`🔀 Changement produit: ${oldProductName}(#${oldProductId}) → ${product_name}(#${newProductId})`);
            
            // 1. Restaurer l'ancien produit (sauf si la commande était déjà annulée)
            if (oldStatus !== 'annulee') {
                const restoreRes = await client.query(
                    'UPDATE products SET stock = stock + $1 WHERE id = $2 RETURNING stock',
                    [oldQty, oldProductId]
                );
                const stockAfter = restoreRes.rows[0]?.stock || 0;
                const stockBefore = stockAfter - oldQty;
                
                await client.query(
                    `INSERT INTO stock_movements 
                     (product_id, product_name, type, quantity, stock_before, stock_after, reason, order_number)
                     VALUES ($1,$2,'add',$3,$4,$5,'Changement produit - ancien restitué',$6)`,
                    [oldProductId, oldProductName, oldQty, stockBefore, stockAfter, result.rows[0].order_number]
                );
                
                console.log(`📦 Ancien produit restauré (+${oldQty}) → stock: ${stockAfter}`);
            }
            
            // 2. Déduire le nouveau produit (sauf si la commande est annulée)
            if (status !== 'annulee') {
                const deductRes = await client.query(
                    'UPDATE products SET stock = stock - $1 WHERE id = $2 RETURNING stock',
                    [qty, newProductId]
                );
                const stockAfter = deductRes.rows[0]?.stock || 0;
                const stockBefore = stockAfter + qty;
                
                await client.query(
                    `INSERT INTO stock_movements 
                     (product_id, product_name, type, quantity, stock_before, stock_after, reason, order_number)
                     VALUES ($1,$2,'remove',$3,$4,$5,'Changement produit - nouveau déduit',$6)`,
                    [newProductId, product_name, qty, stockBefore, stockAfter, result.rows[0].order_number]
                );
                
                console.log(`📦 Nouveau produit déduit (-${qty}) → stock: ${stockAfter}`);
            }
        }
        // ============================================
        // 🔄 CAS 2 : MÊME PRODUIT
        // ============================================
        else if (oldProductId && newProductId && oldProductId === newProductId) {
            // 2a. Annulation
            if (status === 'annulee' && oldStatus !== 'annulee') {
                const stockRes = await client.query(
                    'UPDATE products SET stock = stock + $1 WHERE id = $2 RETURNING stock',
                    [oldQty, oldProductId]
                );
                const stockAfter = stockRes.rows[0]?.stock || 0;
                const stockBefore = stockAfter - oldQty;
                
                await client.query(
                    `INSERT INTO stock_movements 
                     (product_id, product_name, type, quantity, stock_before, stock_after, reason, order_number)
                     VALUES ($1,$2,'add',$3,$4,$5,'Annulation commande',$6)`,
                    [oldProductId, oldProductName, oldQty, stockBefore, stockAfter, result.rows[0].order_number]
                );
                
                console.log(`📦 Stock réapprovisionné (+${oldQty}) - Annulation #${result.rows[0].order_number}`);
            }
            
            // 2b. Réactivation (annulee → autre)
            else if (status !== 'annulee' && oldStatus === 'annulee') {
                const stockRes = await client.query(
                    'UPDATE products SET stock = stock - $1 WHERE id = $2 RETURNING stock',
                    [qty, newProductId]
                );
                const stockAfter = stockRes.rows[0]?.stock || 0;
                const stockBefore = stockAfter + qty;
                
                await client.query(
                    `INSERT INTO stock_movements 
                     (product_id, product_name, type, quantity, stock_before, stock_after, reason, order_number)
                     VALUES ($1,$2,'remove',$3,$4,$5,'Réactivation commande',$6)`,
                    [newProductId, product_name, qty, stockBefore, stockAfter, result.rows[0].order_number]
                );
                
                console.log(`📦 Stock redécrémenté (-${qty}) - Réactivation #${result.rows[0].order_number}`);
            }
            
            // 2c. Modification de quantité (statut actif → actif)
            else if (status !== 'annulee' && oldStatus !== 'annulee' && qty !== oldQty) {
                const diff = qty - oldQty;
                
                if (diff > 0) {
                    // Quantité augmentée → retirer du stock
                    const stockRes = await client.query(
                        'UPDATE products SET stock = stock - $1 WHERE id = $2 RETURNING stock',
                        [diff, newProductId]
                    );
                    const stockAfter = stockRes.rows[0]?.stock || 0;
                    const stockBefore = stockAfter + diff;
                    
                    await client.query(
                        `INSERT INTO stock_movements 
                         (product_id, product_name, type, quantity, stock_before, stock_after, reason, order_number)
                         VALUES ($1,$2,'remove',$3,$4,$5,'Modification quantité',$6)`,
                        [newProductId, product_name, diff, stockBefore, stockAfter, result.rows[0].order_number]
                    );
                    
                    console.log(`📦 Stock ajusté (-${diff}) - Modification quantité #${result.rows[0].order_number}`);
                } else {
                    // Quantité diminuée → remettre au stock
                    const absDiff = Math.abs(diff);
                    const stockRes = await client.query(
                        'UPDATE products SET stock = stock + $1 WHERE id = $2 RETURNING stock',
                        [absDiff, newProductId]
                    );
                    const stockAfter = stockRes.rows[0]?.stock || 0;
                    const stockBefore = stockAfter - absDiff;
                    
                    await client.query(
                        `INSERT INTO stock_movements 
                         (product_id, product_name, type, quantity, stock_before, stock_after, reason, order_number)
                         VALUES ($1,$2,'add',$3,$4,$5,'Modification quantité',$6)`,
                        [newProductId, product_name, absDiff, stockBefore, stockAfter, result.rows[0].order_number]
                    );
                    
                    console.log(`📦 Stock ajusté (+${absDiff}) - Modification quantité #${result.rows[0].order_number}`);
                }
            }
        }
        
        // ============================================
        // VALIDATION PAIEMENT COMPLET
        // ============================================
        if (status === 'livree' && remaining === 0) {
            await client.query(
                'UPDATE orders SET is_paid = TRUE WHERE id = $1',
                [req.params.id]
            );
            console.log(`💰 Paiement complet validé - Commande #${result.rows[0].order_number}`);
        }
        
        await client.query('COMMIT');
        res.json(result.rows[0]);
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Erreur PUT orders:', error);
        res.status(500).json({ error: error.message });
    } finally {
        client.release();
    }
});

// ============================================================
// DELETE une commande — 🔒 RÉSERVÉ AU CHEF PÂTISSIER
// ============================================================
router.delete('/:id', requireChef, async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const order = await client.query('SELECT * FROM orders WHERE id=$1', [req.params.id]);
        
        if (order.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Commande non trouvée' });
        }
        
        const o = order.rows[0];
        
        // Réapprovisionner si la commande n'était pas déjà annulée
        if (o.status !== 'annulee' && o.product_id) {
            const stockRes = await client.query(
                'UPDATE products SET stock = stock + $1 WHERE id = $2 RETURNING stock',
                [o.quantity, o.product_id]
            );
            const stockAfter = stockRes.rows[0]?.stock || 0;
            const stockBefore = stockAfter - o.quantity;
            
            await client.query(
                `INSERT INTO stock_movements 
                 (product_id, product_name, type, quantity, stock_before, stock_after, reason, order_number)
                 VALUES ($1,$2,'add',$3,$4,$5,'Suppression commande',$6)`,
                [o.product_id, o.product_name, o.quantity, stockBefore, stockAfter, o.order_number]
            );
            
            console.log(`📦 Stock réapprovisionné (+${o.quantity}) - Suppression #${o.order_number} par admin #${req.user.id}`);
        }
        
        await client.query('DELETE FROM orders WHERE id=$1', [req.params.id]);
        await client.query('COMMIT');
        res.json({ message: 'Commande supprimée' });
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Erreur DELETE orders:', error);
        res.status(500).json({ error: error.message });
    } finally {
        client.release();
    }
});

module.exports = router;