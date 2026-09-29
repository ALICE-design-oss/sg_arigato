/*const express = require('express');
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
*/

const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');

// GET /api/auth/check-admin - Vérifier si un admin existe déjà
router.get('/check-admin', async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT COUNT(*) as count FROM users WHERE role = 'admin' AND actif = TRUE"
        );
        res.json({
            adminExists: parseInt(result.rows[0].count) > 0
        });
    } catch (error) {
        console.error('Erreur check-admin:', error);
        res.status(500).json({ error: error.message });
    }
});

// POST /api/auth/register - Inscription
router.post('/register', async (req, res) => {
    try {
        const { email, nom, motDePasse, role } = req.body;
        
        // Validation
        if (!email || !nom || !motDePasse || !role) {
            return res.status(400).json({ error: 'Tous les champs sont requis' });
        }
        
        if (!['admin', 'secretaire'].includes(role)) {
            return res.status(400).json({ error: 'Rôle invalide' });
        }
        
        if (motDePasse.length < 6) {
            return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 6 caractères' });
        }
        
        // Vérifier l'email unique
        const emailCheck = await pool.query(
            'SELECT id FROM users WHERE email = $1',
            [email]
        );
        if (emailCheck.rows.length > 0) {
            return res.status(409).json({ error: 'Cet email est déjà utilisé' });
        }
        
        // Vérifier le nom unique
        const nomCheck = await pool.query(
            'SELECT id FROM users WHERE nom = $1',
            [nom]
        );
        if (nomCheck.rows.length > 0) {
            return res.status(409).json({ error: 'Ce nom est déjà utilisé' });
        }
        
        // 🚨 SI le rôle est "admin", vérifier qu'aucun admin n'existe
        if (role === 'admin') {
            const adminCheck = await pool.query(
                "SELECT COUNT(*) as count FROM users WHERE role = 'admin' AND actif = TRUE"
            );
            if (parseInt(adminCheck.rows[0].count) > 0) {
                return res.status(403).json({
                    error: 'Un compte Chef Pâtissier existe déjà. Veuillez vous connecter avec ce compte ou créer un compte Secrétaire.'
                });
            }
        }
        
        // Hash du mot de passe
        const hash = await bcrypt.hash(motDePasse, 10);
        
        // Créer l'utilisateur
        const result = await pool.query(
            `INSERT INTO users (email, nom, mot_de_passe, role) 
             VALUES ($1, $2, $3, $4) 
             RETURNING id, email, nom, role`,
            [email, nom, hash, role]
        );
        
        const user = result.rows[0];
        
        // Générer le token JWT
        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN }
        );
        
        console.log(`✅ Nouvel utilisateur inscrit: ${user.nom} (${user.role})`);
        
        res.status(201).json({
            token,
            user
        });
    } catch (error) {
        console.error('Erreur register:', error);
        res.status(500).json({ error: error.message });
    }
});

// POST /api/auth/login - Connexion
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

// GET /api/auth/me - Infos utilisateur connecté
router.get('/me', async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) return res.status(401).json({ error: 'Non authentifié' });
        
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const result = await pool.query(
            'SELECT id, email, nom, role FROM users WHERE id = $1',
            [decoded.id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Utilisateur non trouvé' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        res.status(401).json({ error: 'Token invalide' });
    }
});

module.exports = router;