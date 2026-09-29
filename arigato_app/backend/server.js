const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5001;

const usersRouter = require('./routes/users');

// Middlewares
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Fichiers statiques (images)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Logger
app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
});

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/customers', require('./routes/customers'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/users', usersRouter);

// Test
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', message: 'Backend ARIGATO fonctionne' });
});

// Erreurs globales
app.use((err, req, res, next) => {
    console.error('❌ Erreur:', err.message);
    res.status(500).json({ error: err.message });
});

// Démarrage
app.listen(PORT, () => {
    console.log(`
    ═══════════════════════════════════════════
    🚀 Backend ARIGATO démarré
    ═══════════════════════════════════════════
    📡 URL: http://localhost:${PORT}
    🗄️  Base: ${process.env.DB_NAME}
    📁 Uploads: ${path.join(__dirname, 'uploads')}
    ═══════════════════════════════════════════
    `);
});