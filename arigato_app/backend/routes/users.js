// backend/routes/users.js
const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const pool = require('../config/database');

// ============================================================
//  Middleware : Vérifie le token JWT et exige le rôle admin (chef)
// ============================================================
const requireAdmin = (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) {
            return res.status(401).json({ error: 'Non authentifié' });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // Le rôle dans le token doit être 'admin' (chef pâtissier)
        if (decoded.role !== 'admin') {
            return res.status(403).json({ 
                error: 'Accès réservé au Chef Pâtissier' 
            });
        }

        req.user = decoded; // { id, email, role }
        next();
    } catch (error) {
        return res.status(401).json({ error: 'Token invalide ou expiré' });
    }
};

// ============================================================
//  GET /api/users — Liste tous les utilisateurs actifs
// ============================================================
router.get('/', requireAdmin, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, email, nom, role, actif, derniere_connexion, created_at
             FROM users
             WHERE actif = TRUE
             ORDER BY 
                CASE WHEN role = 'admin' THEN 0 ELSE 1 END,
                nom ASC`
        );
        res.json(result.rows);
    } catch (error) {
        console.error('❌ Erreur GET /users:', error);
        res.status(500).json({ error: error.message });
    }
});

// ============================================================
//  DELETE /api/users/:id — Supprime un utilisateur
//  ⚠️ Refuse la suppression :
//    - d'un compte admin (chef pâtissier)
//    - de son propre compte
// ============================================================
router.delete('/:id', requireAdmin, async (req, res) => {
    try {
        const targetId = parseInt(req.params.id, 10);
        
        if (isNaN(targetId)) {
            return res.status(400).json({ error: 'ID invalide' });
        }

        // On ne peut pas se supprimer soi-même
        if (targetId === req.user.id) {
            return res.status(403).json({ 
                error: 'Vous ne pouvez pas supprimer votre propre compte' 
            });
        }

        // Récupérer l'utilisateur cible
        const check = await pool.query(
            'SELECT id, nom, role FROM users WHERE id = $1',
            [targetId]
        );

        if (check.rows.length === 0) {
            return res.status(404).json({ error: 'Utilisateur introuvable' });
        }

        const target = check.rows[0];

        // Interdiction de supprimer un admin (chef)
        if (target.role === 'admin') {
            return res.status(403).json({ 
                error: 'Impossible de supprimer un compte Chef Pâtissier' 
            });
        }

        // Suppression définitive
        await pool.query('DELETE FROM users WHERE id = $1', [targetId]);

        console.log(`🗑️  Utilisateur supprimé : ${target.nom} (${target.role}) par admin ID ${req.user.id}`);

        res.json({ 
            message: 'Utilisateur supprimé avec succès',
            id: targetId 
        });
    } catch (error) {
        console.error('❌ Erreur DELETE /users/:id:', error);
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;