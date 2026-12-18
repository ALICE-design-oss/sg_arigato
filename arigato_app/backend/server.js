/*const express = require('express');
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
});*/


const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const usersRouter = require('./routes/users');

const app = express();
const PORT = process.env.PORT || 5001;

// Middlewares
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Fichiers statiques (images uploadées)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Logger
app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
});

// Routes API
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/customers', require('./routes/customers'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/users', usersRouter);

// Route de santé
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', message: 'Backend ARIGATO fonctionne' });
});

// 🚀 SERVIR LE FRONTEND (build de production)
const frontendPath = path.join(__dirname, '../frontend/dist');
if (fs.existsSync(frontendPath)) {
    app.use(express.static(frontendPath));
    
    // Solution corrigée pour Express 5 : utiliser un middleware, pas '*'
    app.use((req, res, next) => {
        // On ignore les routes API et uploads
        if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
            return next();
        }
        // Toutes les autres routes renvoient index.html
        res.sendFile(path.join(frontendPath, 'index.html'));
    });
    
    console.log('📦 Frontend servi depuis:', frontendPath);
} else {
    console.log('⚠️  Frontend non buildé. Lancez "npm run build" dans le dossier frontend.');
}

// Erreurs globales
app.use((err, req, res, next) => {
    console.error('❌ Erreur:', err.message);
    res.status(500).json({ error: err.message });
});

// Démarrage
app.listen(PORT, '0.0.0.0', () => {
    console.log(`
    ═══════════════════════════════════════════
    🚀 ARIGATO - Application complète
    ═══════════════════════════════════════════
    📡 Local:  http://localhost:${PORT}
    🌐 Réseau: http://${getLocalIP()}:${PORT}
    🗄️  Base:  ${process.env.DB_NAME}
    ═══════════════════════════════════════════
    `);
});

// Fonction pour récupérer l'IP locale
function getLocalIP() {
    const os = require('os');
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                return iface.address;
            }
        }
    }
    return 'localhost';
}