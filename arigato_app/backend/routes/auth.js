const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');

// POST /api/auth/login
router.post('/login', async (req, res) => {
    try {
        const { identifiant, motDePasse } = req.body;
        
        if (!identifiant || !motDePasse) {
            return res.status(400).json({ error: 'Identifiant et mot de passe requis' });
        }
        
        const result = await pool.query(
            'SELECT * FROM users WHERE (email = $1 OR nom = $1) AND actif = TRUE',
            [identifiant]
        );
        
        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Identifiants invalides' });
        }
        
        const user = result.rows[0];
        const valid = await bcrypt.compare(motDePasse, user.mot_de_passe);
        
        if (!valid) {
            return res.status(401).json({ error: 'Identifiants invalides' });
        }
        
        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN }
        );
        
        await pool.query(
            'UPDATE users SET derniere_connexion = NOW() WHERE id = $1',
            [user.id]
        );
        
        res.json({
            token,
            user: {
                id: user.id,
                email: user.email,
                nom: user.nom,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Erreur login:', error);
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;