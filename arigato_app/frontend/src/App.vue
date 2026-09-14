<!--
<template>
    <div v-if="isLoginPage">
        <router-view />
    </div>
    
    <div v-else class="app-layout">
        
        <aside class="sidebar" :class="{ open: sidebarOpen }">
            <div class="logo">
                <i class="fas fa-cake-candles"></i>
                <h2>ARIGATO</h2>
            </div>
            
            <nav class="nav">
                <router-link to="/" @click="closeSidebar">
                    <i class="fas fa-chart-line"></i>
                    <span>Tableau de bord</span>
                </router-link>
                <router-link to="/orders" @click="closeSidebar">
                    <i class="fas fa-shopping-cart"></i>
                    <span>Commandes</span>
                    <span v-if="urgentCount > 0" class="nav-badge">{{ urgentCount }}</span>
                </router-link>
                <router-link to="/products" @click="closeSidebar">
                    <i class="fas fa-cake"></i>
                    <span>Produits</span>
                </router-link>
                <router-link to="/customers" @click="closeSidebar">
                    <i class="fas fa-users"></i>
                    <span>Clients</span>
                </router-link>
                <router-link to="/stock" @click="closeSidebar">
                    <i class="fas fa-boxes"></i>
                    <span>Stock</span>
                </router-link>
                <router-link to="/reports" @click="closeSidebar">
                    <i class="fas fa-chart-pie"></i>
                    <span>Rapports</span>
                </router-link>
            </nav>
            
            <div class="sidebar-footer">
                <div class="user-info">
                    <i class="fas fa-user-circle"></i>
                    <div>
                        <div class="user-name">{{ userName }}</div>
                        <div class="user-role">{{ userRole }}</div>
                    </div>
                </div>
                <button class="logout-btn" @click="logout">
                    <i class="fas fa-sign-out-alt"></i>
                </button>
            </div>
        </aside>
        
       
        <div v-if="sidebarOpen" class="overlay" @click="closeSidebar"></div>
        
        
        <main class="main">
            <header class="topbar">
                <button class="menu-btn" @click="toggleSidebar">
                    <i class="fas fa-bars"></i>
                </button>
                <h1>{{ pageTitle }}</h1>
                
                <div class="topbar-right">
                    
                    <button 
                        class="urgent-btn" 
                        :class="{ active: urgentCount > 0 }"
                        @click="openUrgentModal"
                    >
                        <i class="fas fa-exclamation-triangle"></i>
                        <span v-if="urgentCount > 0" class="urgent-badge">
                            {{ urgentCount }}
                        </span>
                        <span class="urgent-label">Urgent</span>
                    </button>
                    
                    <span class="date">{{ todayDate }}</span>
                </div>
            </header>
            
            <div class="content">
                <router-view :key="$route.fullPath" />
            </div>
        </main>
        
      
        <div v-if="showUrgentModal" class="modal" @click.self="showUrgentModal = false">
            <div class="modal-content urgent-modal">
                <div class="modal-header urgent-header">
                    <h2>
                        <i class="fas fa-exclamation-triangle"></i>
                        Commandes urgentes
                        <span v-if="urgentOrders.length" class="count-pill">
                            {{ urgentOrders.length }}
                        </span>
                    </h2>
                    <button class="close-btn" @click="showUrgentModal = false">&times;</button>
                </div>
                
                <div v-if="urgentOrders.length === 0" class="no-urgent">
                    <i class="fas fa-check-circle"></i>
                    <p>Aucune commande urgente</p>
                    <small>Toutes les commandes sont dans les délais</small>
                </div>
                
                <div v-else class="urgent-list">
                    <div 
                        v-for="order in urgentOrders" 
                        :key="order.id" 
                        class="urgent-item"
                        :class="getUrgencyLevel(order)"
                    >
                        <div class="urgent-icon">
                            {{ getUrgencyEmoji(order) }}
                        </div>
                        
                        <div class="urgent-info">
                            <div class="urgent-line-1">
                                <strong>#{{ order.order_number }}</strong>
                                <span class="time-badge">
                                    <i class="fas fa-clock"></i>
                                    {{ getTimeRemaining(order.delivery_datetime) }}
                                </span>
                            </div>
                            
                            <div class="urgent-line-2">
                                <span><i class="fas fa-user"></i> {{ order.customer_name || 'Anonyme' }}</span>
                                <span><i class="fas fa-phone"></i> {{ order.customer_phone || '-' }}</span>
                            </div>
                            
                            <div class="urgent-line-3">
                                <span><i class="fas fa-cake"></i> {{ order.product_name }}</span>
                                <span class="price">
                                    <i class="fas fa-coins"></i>
                                    {{ Number(order.price).toLocaleString() }} CFA
                                </span>
                            </div>
                            
                            <div class="urgent-line-4">
                                <span class="delivery-date">
                                    <i class="fas fa-calendar"></i>
                                    Livraison: {{ formatDateTime(order.delivery_datetime) }}
                                </span>
                            </div>
                        </div>
                        
                        <button 
                            class="btn-ready" 
                            @click="markAsReady(order)"
                            title="Marquer comme prête"
                        >
                            <i class="fas fa-check"></i>
                            Prête
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script>
import notificationService from './services/notifications';
import eventBus from './services/eventBus';
import api from './services/api';

export default {
    name: 'App',
    data() {
        return {
            sidebarOpen: false,
            urgentOrders: [],
            showUrgentModal: false,
            unsubscribeUrgent: null,
            unsubscribeRefresh: null
        };
    },
    computed: {
        isLoginPage() {
            return this.$route.path === '/login';
        },
        pageTitle() {
            const titles = {
                '/': 'Tableau de bord',
                '/orders': 'Gestion des commandes',
                '/products': 'Catalogue produits',
                '/customers': 'Fidélité clients',
                '/stock': 'Gestion du stock',
                '/reports': 'Rapports et analyses'
            };
            return titles[this.$route.path] || 'ARIGATO';
        },
        userName() {
            const user = JSON.parse(localStorage.getItem('user') || '{}');
            return user.nom || 'Utilisateur';
        },
        userRole() {
            const user = JSON.parse(localStorage.getItem('user') || '{}');
            return user.role === 'admin' ? 'Administrateur' : 'Secrétaire';
        },
        todayDate() {
            return new Date().toLocaleDateString('fr-FR', {
                weekday: 'long', day: 'numeric', month: 'long'
            });
        },
        urgentCount() {
            return this.urgentOrders.length;
        }
    },
    mounted() {
        // ⚡ S'abonner aux mises à jour des urgences
        this.unsubscribeUrgent = eventBus.on('urgent-updated', (orders) => {
            this.urgentOrders = orders;
        });
        
        // 🔄 S'abonner au rafraîchissement global (après modification commande)
        this.unsubscribeRefresh = eventBus.on('orders-changed', async () => {
            console.log('🔄 Orders changées, rafraîchissement urgences...');
            await notificationService.refresh();
        });
        
        // Démarrer la surveillance
        if (!this.isLoginPage) {
            notificationService.start();
        }
    },
    beforeUnmount() {
        if (this.unsubscribeUrgent) this.unsubscribeUrgent();
        if (this.unsubscribeRefresh) this.unsubscribeRefresh();
        notificationService.stop();
    },
    methods: {
        toggleSidebar() { this.sidebarOpen = !this.sidebarOpen; },
        closeSidebar() { this.sidebarOpen = false; },
        logout() {
            if (confirm('Voulez-vous vraiment vous déconnecter ?')) {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                notificationService.stop();
                this.$router.push('/login');
            }
        },
        openUrgentModal() { this.showUrgentModal = true; },
        
        async markAsReady(order) {
            try {
                // Marquer comme prête
                await api.put(`/orders/${order.id}`, {
                    ...order,
                    status: 'prête'
                });
                
                // ⚡ Rafraîchir immédiatement les urgences
                await notificationService.refresh();
                
                // 🔄 Notifier tous les composants abonnés (OrdersManager, Stock...)
                eventBus.emit('orders-changed');
                
                // Fermer la modale si plus d'urgences
                if (notificationService.getCount() === 0) {
                    this.showUrgentModal = false;
                }
                
                this.showToast('✅ Commande marquée comme prête', 'success');
            } catch (error) {
                console.error('Erreur:', error);
                this.showToast('❌ Erreur lors de la mise à jour', 'error');
            }
        },
        
        getTimeRemaining(deliveryDate) {
            const diff = new Date(deliveryDate) - new Date();
            const hours = Math.floor(diff / (1000 * 60 * 60));
            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            if (hours <= 0 && minutes <= 0) return 'En retard !';
            if (hours > 0) return `${hours}h${minutes}min`;
            return `${minutes} min`;
        },
        getUrgencyLevel(order) {
            const diff = new Date(order.delivery_datetime) - new Date();
            const hours = diff / (1000 * 60 * 60);
            if (hours <= 2) return 'critical';
            if (hours <= 6) return 'high';
            return 'medium';
        },
        getUrgencyEmoji(order) {
            const level = this.getUrgencyLevel(order);
            return { 'critical': '🔥', 'high': '⚠️', 'medium': '⏰' }[level];
        },
        formatDateTime(d) {
            if (!d) return '';
            return new Date(d).toLocaleString('fr-FR', {
                day: '2-digit', month: '2-digit',
                hour: '2-digit', minute: '2-digit'
            });
        },
        showToast(message, type) {
            const toast = document.createElement('div');
            toast.textContent = message;
            toast.style.cssText = `
                position: fixed; bottom: 2rem; right: 2rem;
                padding: 1rem 1.5rem;
                background: ${type === 'success' ? '#48bb78' : '#f56565'};
                color: white; border-radius: 12px;
                box-shadow: 0 5px 20px rgba(0,0,0,0.2);
                z-index: 3000; font-weight: 500;
            `;
            document.body.appendChild(toast);
            setTimeout(() => toast.remove(), 3000);
        }
    }
};
</script>

<style>
/* Styles existants + nouveaux */
.app-layout { display: flex; min-height: 100vh; }

.sidebar {
    width: 260px;
    background: linear-gradient(180deg, #e91e63 0%, #c2185b 100%);
    color: white;
    padding: 1.5rem 1rem;
    display: flex;
    flex-direction: column;
    position: fixed;
    height: 100vh;
    z-index: 100;
    transition: transform 0.3s ease;
}

.sidebar .logo {
    text-align: center;
    margin-bottom: 2rem;
    padding-bottom: 1.5rem;
    border-bottom: 1px solid rgba(255,255,255,0.2);
}

.sidebar .logo i { font-size: 2rem; color: #ffeb3b; }
.sidebar .logo h2 { margin-top: 0.5rem; letter-spacing: 3px; }

.sidebar .nav {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    overflow-y: auto;
}

.sidebar .nav a {
    display: flex;
    align-items: center;
    gap: 0.85rem;
    padding: 0.85rem 1rem;
    color: white;
    border-radius: 12px;
    transition: all 0.3s;
    position: relative;
}

.sidebar .nav a:hover {
    background: rgba(255,255,255,0.15);
    transform: translateX(5px);
}

.sidebar .nav a.router-link-active {
    background: rgba(255,255,255,0.25);
    font-weight: 600;
}

.nav-badge {
    margin-left: auto;
    background: #f44336;
    color: white;
    font-size: 0.7rem;
    padding: 0.15rem 0.5rem;
    border-radius: 20px;
    font-weight: bold;
    animation: pulse 1.5s infinite;
}

@keyframes pulse {
    0%, 100% { transform: scale(1); }
    50% { transform: scale(1.1); }
}

.sidebar-footer {
    border-top: 1px solid rgba(255,255,255,0.2);
    padding-top: 1rem;
    display: flex;
    align-items: center;
    gap: 0.75rem;
}

.user-info {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 0.75rem;
}

.user-info i { font-size: 1.8rem; }
.user-name { font-size: 0.85rem; font-weight: 600; }
.user-role { font-size: 0.7rem; opacity: 0.8; }

.logout-btn {
    background: rgba(255,255,255,0.15);
    border: none;
    color: white;
    width: 36px;
    height: 36px;
    border-radius: 8px;
    cursor: pointer;
}

.main { flex: 1; margin-left: 260px; display: flex; flex-direction: column; min-height: 100vh; }

.topbar {
    background: white;
    padding: 1rem 1.5rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
    box-shadow: 0 2px 10px rgba(0,0,0,0.05);
    position: sticky;
    top: 0;
    z-index: 50;
}

.topbar h1 { font-size: 1.3rem; color: #333; flex: 1; margin-left: 1rem; }

.menu-btn {
    display: none;
    background: none;
    border: none;
    font-size: 1.5rem;
    cursor: pointer;
    color: #e91e63;
}

.topbar-right { display: flex; align-items: center; gap: 1rem; }

.date { font-size: 0.85rem; color: #666; text-transform: capitalize; }

/* 🚨 BOUTON URGENT */
.urgent-btn {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.55rem 1rem;
    background: #e2e8f0;
    color: #666;
    border: none;
    border-radius: 30px;
    cursor: pointer;
    transition: all 0.3s;
    position: relative;
    font-weight: 500;
    font-size: 0.85rem;
}

.urgent-btn:hover {
    background: #cbd5e0;
}

.urgent-btn.active {
    background: linear-gradient(135deg, #f44336, #e91e63);
    color: white;
    animation: pulseBtn 2s infinite;
}

.urgent-btn.active:hover {
    animation: none;
    transform: scale(1.05);
    box-shadow: 0 5px 15px rgba(244, 67, 54, 0.4);
}

@keyframes pulseBtn {
    0%, 100% { box-shadow: 0 0 0 0 rgba(244, 67, 54, 0.7); }
    50% { box-shadow: 0 0 0 10px rgba(244, 67, 54, 0); }
}

.urgent-badge {
    background: white;
    color: #f44336;
    border-radius: 20px;
    padding: 0.1rem 0.45rem;
    font-size: 0.7rem;
    font-weight: bold;
    min-width: 20px;
    text-align: center;
}

.content { padding: 1.5rem; flex: 1; }
.overlay { display: none; }

/* MODALE URGENTE */
.modal {
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.6);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1500;
    padding: 1rem;
    animation: fadeIn 0.2s;
}

@keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
}

.modal-content {
    background: white;
    border-radius: 20px;
    width: 100%;
    max-width: 600px;
    max-height: 85vh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
}

.urgent-modal {
    max-width: 650px;
}

.modal-header {
    padding: 1.25rem 1.5rem;
    border-bottom: 1px solid #eee;
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.urgent-header {
    background: linear-gradient(135deg, #f44336, #e91e63);
    color: white;
    border-bottom: none;
}

.urgent-header h2 {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 1.1rem;
    margin: 0;
    color: white;
}

.count-pill {
    background: white;
    color: #f44336;
    border-radius: 20px;
    padding: 0.15rem 0.6rem;
    font-size: 0.85rem;
    margin-left: 0.5rem;
}

.close-btn {
    background: none;
    border: none;
    font-size: 1.8rem;
    cursor: pointer;
    color: white;
    opacity: 0.9;
}

.close-btn:hover { opacity: 1; }

.no-urgent {
    padding: 3rem 2rem;
    text-align: center;
    color: #48bb78;
}

.no-urgent i { font-size: 3rem; margin-bottom: 1rem; }
.no-urgent p { font-size: 1.1rem; margin-bottom: 0.25rem; color: #333; }
.no-urgent small { color: #999; }

.urgent-list {
    flex: 1;
    overflow-y: auto;
    padding: 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
}

.urgent-item {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 1rem;
    background: #fff3cd;
    border-radius: 12px;
    border-left: 5px solid #ff9800;
    transition: all 0.3s;
}

.urgent-item:hover {
    transform: translateX(3px);
    box-shadow: 0 4px 12px rgba(0,0,0,0.1);
}

.urgent-item.critical {
    background: #ffebee;
    border-left-color: #f44336;
}

.urgent-item.high {
    background: #fff3e0;
    border-left-color: #ff9800;
}

.urgent-item.medium {
    background: #fffde7;
    border-left-color: #ffc107;
}

.urgent-icon {
    font-size: 1.8rem;
    flex-shrink: 0;
}

.urgent-info {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
}

.urgent-line-1 {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    flex-wrap: wrap;
}

.urgent-line-1 strong {
    color: #e91e63;
    font-size: 0.95rem;
}

.time-badge {
    background: rgba(244, 67, 54, 0.15);
    color: #f44336;
    padding: 0.2rem 0.6rem;
    border-radius: 12px;
    font-size: 0.75rem;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
}

.urgent-item.critical .time-badge {
    background: #f44336;
    color: white;
}

.urgent-line-2,
.urgent-line-3,
.urgent-line-4 {
    display: flex;
    gap: 1rem;
    flex-wrap: wrap;
    font-size: 0.8rem;
    color: #666;
}

.urgent-line-2 span,
.urgent-line-3 span,
.urgent-line-4 span {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
}

.urgent-line-3 .price {
    color: #e91e63;
    font-weight: 600;
}

.urgent-line-4 .delivery-date {
    color: #333;
    font-weight: 500;
}

.urgent-info i {
    color: #999;
    font-size: 0.85rem;
}

.btn-ready {
    background: linear-gradient(135deg, #48bb78, #38a169);
    color: white;
    border: none;
    padding: 0.6rem 1rem;
    border-radius: 10px;
    cursor: pointer;
    font-weight: 500;
    font-size: 0.8rem;
    display: flex;
    align-items: center;
    gap: 0.3rem;
    flex-shrink: 0;
    transition: all 0.3s;
}

.btn-ready:hover {
    transform: scale(1.05);
    box-shadow: 0 4px 12px rgba(72, 187, 120, 0.4);
}

/* MOBILE */
@media (max-width: 768px) {
    .sidebar { transform: translateX(-100%); }
    .sidebar.open { transform: translateX(0); }
    .main { margin-left: 0; }
    .menu-btn { display: block; }
    .topbar h1 { font-size: 1rem; margin-left: 0.5rem; }
    .date { display: none; }
    .urgent-label { display: none; }
    .urgent-btn { padding: 0.5rem; }
    .content { padding: 1rem; }
    .overlay {
        display: block;
        position: fixed;
        inset: 0;
        background: rgba(0,0,0,0.5);
        z-index: 99;
    }
    .urgent-item { flex-direction: column; text-align: center; }
    .urgent-info { align-items: center; }
    .urgent-line-1,
    .urgent-line-2,
    .urgent-line-3,
    .urgent-line-4 { justify-content: center; }
}
</style>*-->


<template>
    <div v-if="isLoginPage">
        <router-view />
    </div>
    
    <div v-else class="app-layout">
        <!-- Sidebar -->
        <aside class="sidebar" :class="{ open: sidebarOpen, collapsed: sidebarCollapsed }">
            <div class="logo">
                <i class="fas fa-cake-candles"></i>
                <h2 v-if="!sidebarCollapsed">ARIGATO</h2>
                <button class="collapse-btn" @click="toggleCollapse" :title="sidebarCollapsed ? 'Agrandir' : 'Réduire'">
                    <i :class="sidebarCollapsed ? 'fas fa-chevron-right' : 'fas fa-chevron-left'"></i>
                </button>
            </div>
            
            <nav class="nav">
                <router-link to="/" @click="closeSidebar" :title="sidebarCollapsed ? 'Tableau de bord' : ''">
                    <i class="fas fa-chart-line"></i>
                    <span v-if="!sidebarCollapsed">Tableau de bord</span>
                </router-link>
                <router-link to="/orders" @click="closeSidebar" :title="sidebarCollapsed ? 'Commandes' : ''">
                    <i class="fas fa-shopping-cart"></i>
                    <span v-if="!sidebarCollapsed">Commandes</span>
                    <span v-if="urgentCount > 0 && !sidebarCollapsed" class="nav-badge">{{ urgentCount }}</span>
                </router-link>
                <router-link to="/products" @click="closeSidebar" :title="sidebarCollapsed ? 'Produits' : ''">
                    <i class="fas fa-cake"></i>
                    <span v-if="!sidebarCollapsed">Produits</span>
                </router-link>
                <router-link to="/customers" @click="closeSidebar" :title="sidebarCollapsed ? 'Clients' : ''">
                    <i class="fas fa-users"></i>
                    <span v-if="!sidebarCollapsed">Clients</span>
                </router-link>
                <router-link to="/stock" @click="closeSidebar" :title="sidebarCollapsed ? 'Stock' : ''">
                    <i class="fas fa-boxes"></i>
                    <span v-if="!sidebarCollapsed">Stock</span>
                </router-link>
                <router-link to="/reports" @click="closeSidebar" :title="sidebarCollapsed ? 'Rapports' : ''">
                    <i class="fas fa-chart-pie"></i>
                    <span v-if="!sidebarCollapsed">Rapports</span>
                </router-link>
            </nav>
            
            <div class="sidebar-footer" :class="{ collapsed: sidebarCollapsed }">
                <div class="user-info">
                    <i class="fas fa-user-circle"></i>
                    <div v-if="!sidebarCollapsed">
                        <div class="user-name">{{ userName }}</div>
                        <div class="user-role">{{ userRole }}</div>
                    </div>
                </div>
                <button class="logout-btn" @click="logout" :title="sidebarCollapsed ? 'Déconnexion' : ''">
                    <i class="fas fa-sign-out-alt"></i>
                </button>
            </div>
        </aside>
        
        <!-- Overlay mobile -->
        <div v-if="sidebarOpen" class="overlay" @click="closeSidebar"></div>
        
        <!-- Contenu principal -->
        <main class="main" :class="{ expanded: sidebarCollapsed }">
            <header class="topbar">
                <button class="menu-btn" @click="toggleSidebar">
                    <i class="fas fa-bars"></i>
                </button>
                <h1>{{ pageTitle }}</h1>
                
                <div class="topbar-right">
                    <button 
                        class="urgent-btn" 
                        :class="{ active: urgentCount > 0 }"
                        @click="openUrgentModal"
                    >
                        <i class="fas fa-exclamation-triangle"></i>
                        <span v-if="urgentCount > 0" class="urgent-badge">
                            {{ urgentCount }}
                        </span>
                        <span class="urgent-label">Urgent</span>
                    </button>
                    
                    <span class="date">{{ todayDate }}</span>
                </div>
            </header>
            
            <div class="content">
                <router-view :key="$route.fullPath" />
            </div>
        </main>
        
        <!-- Modale urgences -->
        <div v-if="showUrgentModal" class="modal" @click.self="showUrgentModal = false">
            <div class="modal-content urgent-modal">
                <div class="modal-header urgent-header">
                    <h2>
                        <i class="fas fa-exclamation-triangle"></i>
                        Commandes urgentes
                        <span v-if="urgentOrders.length" class="count-pill">{{ urgentOrders.length }}</span>
                    </h2>
                    <button class="close-btn" @click="showUrgentModal = false">&times;</button>
                </div>
                
                <div v-if="urgentOrders.length === 0" class="no-urgent">
                    <i class="fas fa-check-circle"></i>
                    <p>Aucune commande urgente</p>
                    <small>Toutes les commandes sont dans les délais</small>
                </div>
                
                <div v-else class="urgent-list">
                    <div 
                        v-for="order in urgentOrders" 
                        :key="order.id" 
                        class="urgent-item"
                        :class="getUrgencyLevel(order)"
                    >
                        <div class="urgent-icon">{{ getUrgencyEmoji(order) }}</div>
                        
                        <div class="urgent-info">
                            <div class="urgent-line-1">
                                <strong>#{{ order.order_number }}</strong>
                                <span class="time-badge">
                                    <i class="fas fa-clock"></i>
                                    {{ getTimeRemaining(order.delivery_datetime) }}
                                </span>
                            </div>
                            
                            <div class="urgent-line-2">
                                <span><i class="fas fa-user"></i> {{ order.customer_name || 'Anonyme' }}</span>
                                <span><i class="fas fa-phone"></i> {{ order.customer_phone || '-' }}</span>
                            </div>
                            
                            <div class="urgent-line-3">
                                <span><i class="fas fa-cake"></i> {{ order.product_name }}</span>
                                <span class="price"><i class="fas fa-coins"></i> {{ Number(order.price).toLocaleString() }} CFA</span>
                            </div>
                            
                            <div class="urgent-line-4">
                                <span class="delivery-date">
                                    <i class="fas fa-calendar"></i>
                                    Livraison: {{ formatDateTime(order.delivery_datetime) }}
                                </span>
                            </div>
                        </div>
                        
                        <button class="btn-ready" @click="markAsReady(order)" title="Marquer comme prête">
                            <i class="fas fa-check"></i>
                            <span>Prête</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script>
import notificationService from './services/notifications';
import eventBus from './services/eventBus';
import api from './services/api';

export default {
    name: 'App',
    data() {
        return {
            sidebarOpen: false,
            sidebarCollapsed: false,
            urgentOrders: [],
            showUrgentModal: false,
            unsubscribeUrgent: null,
            unsubscribeRefresh: null
        };
    },
    computed: {
        isLoginPage() {
            return this.$route.path === '/login';
        },
        pageTitle() {
            const titles = {
                '/': 'Tableau de bord',
                '/orders': 'Gestion des commandes',
                '/products': 'Catalogue produits',
                '/customers': 'Fidélité clients',
                '/stock': 'Gestion du stock',
                '/reports': 'Rapports et analyses'
            };
            return titles[this.$route.path] || 'ARIGATO';
        },
        userName() {
            const user = JSON.parse(localStorage.getItem('user') || '{}');
            return user.nom || 'Utilisateur';
        },
        userRole() {
            const user = JSON.parse(localStorage.getItem('user') || '{}');
            return user.role === 'admin' ? 'Administrateur' : 'Secrétaire';
        },
        todayDate() {
            return new Date().toLocaleDateString('fr-FR', {
                weekday: 'long', day: 'numeric', month: 'long'
            });
        },
        urgentCount() {
            return this.urgentOrders.length;
        }
    },
    mounted() {
        // Restaurer l'état de la sidebar depuis localStorage
        const saved = localStorage.getItem('sidebarCollapsed');
        if (saved === 'true') this.sidebarCollapsed = true;
        
        this.unsubscribeUrgent = eventBus.on('urgent-updated', (orders) => {
            this.urgentOrders = orders;
        });
        
        this.unsubscribeRefresh = eventBus.on('orders-changed', async () => {
            await notificationService.refresh();
        });
        
        if (!this.isLoginPage) {
            notificationService.start();
        }
    },
    beforeUnmount() {
        if (this.unsubscribeUrgent) this.unsubscribeUrgent();
        if (this.unsubscribeRefresh) this.unsubscribeRefresh();
        notificationService.stop();
    },
    methods: {
        toggleSidebar() { this.sidebarOpen = !this.sidebarOpen; },
        closeSidebar() { this.sidebarOpen = false; },
        
        toggleCollapse() {
            this.sidebarCollapsed = !this.sidebarCollapsed;
            localStorage.setItem('sidebarCollapsed', this.sidebarCollapsed);
        },
        
        logout() {
            if (confirm('Voulez-vous vraiment vous déconnecter ?')) {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                notificationService.stop();
                this.$router.push('/login');
            }
        },
        openUrgentModal() { this.showUrgentModal = true; },
        
        async markAsReady(order) {
            try {
                await api.put(`/orders/${order.id}`, { ...order, status: 'prête' });
                await notificationService.refresh();
                eventBus.emit('orders-changed');
                
                if (notificationService.getCount() === 0) {
                    this.showUrgentModal = false;
                }
                this.showToast('✅ Commande marquée comme prête', 'success');
            } catch (error) {
                this.showToast('❌ Erreur lors de la mise à jour', 'error');
            }
        },
        
        getTimeRemaining(deliveryDate) {
            const diff = new Date(deliveryDate) - new Date();
            const hours = Math.floor(diff / (1000 * 60 * 60));
            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            if (hours <= 0 && minutes <= 0) return 'En retard !';
            if (hours > 0) return `${hours}h${minutes}min`;
            return `${minutes} min`;
        },
        getUrgencyLevel(order) {
            const diff = new Date(order.delivery_datetime) - new Date();
            const hours = diff / (1000 * 60 * 60);
            if (hours <= 2) return 'critical';
            if (hours <= 6) return 'high';
            return 'medium';
        },
        getUrgencyEmoji(order) {
            const level = this.getUrgencyLevel(order);
            return { 'critical': '🔥', 'high': '⚠️', 'medium': '⏰' }[level];
        },
        formatDateTime(d) {
            if (!d) return '';
            return new Date(d).toLocaleString('fr-FR', {
                day: '2-digit', month: '2-digit',
                hour: '2-digit', minute: '2-digit'
            });
        },
        showToast(message, type) {
            const toast = document.createElement('div');
            toast.textContent = message;
            toast.style.cssText = `
                position: fixed; bottom: 2rem; right: 2rem;
                padding: 1rem 1.5rem;
                background: ${type === 'success' ? '#48bb78' : '#f56565'};
                color: white; border-radius: 12px;
                box-shadow: 0 5px 20px rgba(0,0,0,0.2);
                z-index: 3000; font-weight: 500;
            `;
            document.body.appendChild(toast);
            setTimeout(() => toast.remove(), 3000);
        }
    }
};
</script>

<style>
/* ============ RESET ============ */
* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

html, body {
    width: 100%;
    max-width: 100%;
    overflow-x: hidden;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    background: #f5f5f5;
}

#app {
    width: 100%;
    max-width: 100%;
    overflow-x: hidden;
}

/* ============ LAYOUT ============ */
.app-layout {
    display: flex;
    width: 100%;
    max-width: 100%;
    min-height: 100vh;
    overflow-x: hidden;
}

/* ============ SIDEBAR (compact, sans scroll interne) ============ */
.sidebar {
    width: 240px;
    height: 100vh;
    background: linear-gradient(180deg, #e91e63 0%, #c2185b 100%);
    color: white;
    padding: 1rem 0.75rem;
    display: flex;
    flex-direction: column;
    position: fixed;
    top: 0;
    left: 0;
    z-index: 100;
    transition: width 0.3s ease, transform 0.3s ease;
    overflow: hidden;
}

/* Sidebar réduite */
.sidebar.collapsed {
    width: 70px;
    padding: 1rem 0.5rem;
}

/* Logo */
.sidebar .logo {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    padding: 0.5rem 0 0.75rem;
    margin-bottom: 0.5rem;
    border-bottom: 1px solid rgba(255,255,255,0.2);
    position: relative;
    flex-shrink: 0;
}

.sidebar .logo i {
    font-size: 1.6rem;
    color: #ffeb3b;
}

.sidebar .logo h2 {
    letter-spacing: 2px;
    font-size: 1.1rem;
    white-space: nowrap;
}

.collapse-btn {
    position: absolute;
    right: -10px;
    top: 50%;
    transform: translateY(-50%);
    background: white;
    color: #e91e63;
    border: none;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.65rem;
    box-shadow: 0 2px 6px rgba(0,0,0,0.2);
    z-index: 10;
    transition: all 0.3s;
}

.collapse-btn:hover {
    background: #ffeb3b;
    transform: translateY(-50%) scale(1.1);
}

/* Navigation compacte */
.sidebar .nav {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    overflow: hidden;
    padding: 0.25rem 0;
    min-height: 0;
}

.sidebar .nav a {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.55rem 0.75rem;
    color: white;
    border-radius: 10px;
    transition: all 0.2s;
    font-size: 0.9rem;
    white-space: nowrap;
    position: relative;
    text-decoration: none;
}

.sidebar.collapsed .nav a {
    justify-content: center;
    padding: 0.65rem 0.5rem;
    gap: 0;
}

.sidebar .nav a:hover {
    background: rgba(255,255,255,0.15);
}

.sidebar .nav a.router-link-active {
    background: rgba(255,255,255,0.25);
    font-weight: 600;
}

.sidebar .nav i {
    font-size: 1.05rem;
    width: 22px;
    text-align: center;
    flex-shrink: 0;
}

.nav-badge {
    margin-left: auto;
    background: #f44336;
    color: white;
    font-size: 0.7rem;
    padding: 0.15rem 0.5rem;
    border-radius: 20px;
    font-weight: bold;
    animation: pulse 1.5s infinite;
}

@keyframes pulse {
    0%, 100% { transform: scale(1); }
    50% { transform: scale(1.1); }
}

/* Footer compact */
.sidebar-footer {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.75rem 0.5rem 0.25rem;
    border-top: 1px solid rgba(255,255,255,0.2);
    flex-shrink: 0;
}

.sidebar-footer.collapsed {
    flex-direction: column;
    padding: 0.5rem 0;
    gap: 0.5rem;
}

.user-info {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 0.6rem;
    overflow: hidden;
    min-width: 0;
}

.user-info i {
    font-size: 1.6rem;
    flex-shrink: 0;
}

.user-name {
    font-size: 0.8rem;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.user-role {
    font-size: 0.65rem;
    opacity: 0.8;
    white-space: nowrap;
}

.logout-btn {
    background: rgba(255,255,255,0.15);
    border: none;
    color: white;
    width: 32px;
    height: 32px;
    border-radius: 8px;
    cursor: pointer;
    flex-shrink: 0;
    transition: all 0.3s;
}

.logout-btn:hover {
    background: rgba(255,255,255,0.3);
}

/* ============ MAIN ============ */
.main {
    flex: 1;
    margin-left: 240px;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    transition: margin-left 0.3s ease;
    min-width: 0;
    max-width: 100%;
}

.main.expanded {
    margin-left: 70px;
}

/* Topbar */
.topbar {
    background: white;
    padding: 0.85rem 1.25rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    box-shadow: 0 2px 10px rgba(0,0,0,0.05);
    position: sticky;
    top: 0;
    z-index: 50;
}

.topbar h1 {
    font-size: 1.15rem;
    color: #333;
    flex: 1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.menu-btn {
    display: none;
    background: none;
    border: none;
    font-size: 1.4rem;
    cursor: pointer;
    color: #e91e63;
}

.topbar-right {
    display: flex;
    align-items: center;
    gap: 0.75rem;
}

.date {
    font-size: 0.8rem;
    color: #666;
    text-transform: capitalize;
}

/* Bouton urgent */
.urgent-btn {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.45rem 0.85rem;
    background: #e2e8f0;
    color: #666;
    border: none;
    border-radius: 30px;
    cursor: pointer;
    font-weight: 500;
    font-size: 0.8rem;
    transition: all 0.3s;
}

.urgent-btn.active {
    background: linear-gradient(135deg, #f44336, #e91e63);
    color: white;
    animation: pulseBtn 2s infinite;
}

@keyframes pulseBtn {
    0%, 100% { box-shadow: 0 0 0 0 rgba(244, 67, 54, 0.7); }
    50% { box-shadow: 0 0 0 8px rgba(244, 67, 54, 0); }
}

.urgent-badge {
    background: white;
    color: #f44336;
    border-radius: 20px;
    padding: 0.1rem 0.45rem;
    font-size: 0.7rem;
    font-weight: bold;
    min-width: 20px;
    text-align: center;
}

/* Contenu */
.content {
    padding: 1.25rem;
    flex: 1;
    width: 100%;
    max-width: 100%;
    min-width: 0;
    overflow-x: hidden;
}

/* Overlay mobile */
.overlay {
    display: none;
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.5);
    z-index: 99;
}

/* ============ MODALE URGENCES ============ */
.modal {
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.6);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1500;
    padding: 1rem;
}

.modal-content {
    background: white;
    border-radius: 20px;
    width: 100%;
    max-width: 650px;
    max-height: 85vh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
}

.urgent-modal {
    max-width: 650px;
}

.modal-header {
    padding: 1.1rem 1.25rem;
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.urgent-header {
    background: linear-gradient(135deg, #f44336, #e91e63);
    color: white;
}

.urgent-header h2 {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 1rem;
    margin: 0;
    color: white;
}

.count-pill {
    background: white;
    color: #f44336;
    border-radius: 20px;
    padding: 0.15rem 0.55rem;
    font-size: 0.8rem;
    margin-left: 0.5rem;
}

.close-btn {
    background: none;
    border: none;
    font-size: 1.6rem;
    cursor: pointer;
    color: white;
    opacity: 0.9;
}

.no-urgent {
    padding: 2.5rem 1.5rem;
    text-align: center;
    color: #48bb78;
}

.no-urgent i { font-size: 2.5rem; margin-bottom: 0.75rem; }
.no-urgent p { font-size: 1rem; margin-bottom: 0.25rem; color: #333; }
.no-urgent small { color: #999; }

.urgent-list {
    flex: 1;
    overflow-y: auto;
    padding: 0.85rem;
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
}

.urgent-item {
    display: flex;
    align-items: center;
    gap: 0.85rem;
    padding: 0.85rem;
    background: #fff3cd;
    border-radius: 12px;
    border-left: 4px solid #ff9800;
}

.urgent-item.critical { background: #ffebee; border-left-color: #f44336; }
.urgent-item.high { background: #fff3e0; border-left-color: #ff9800; }
.urgent-item.medium { background: #fffde7; border-left-color: #ffc107; }

.urgent-icon { font-size: 1.5rem; flex-shrink: 0; }

.urgent-info {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    min-width: 0;
}

.urgent-line-1 {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    flex-wrap: wrap;
}

.urgent-line-1 strong { color: #e91e63; font-size: 0.9rem; }

.time-badge {
    background: rgba(244, 67, 54, 0.15);
    color: #f44336;
    padding: 0.15rem 0.5rem;
    border-radius: 12px;
    font-size: 0.7rem;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
}

.urgent-line-2,
.urgent-line-3,
.urgent-line-4 {
    display: flex;
    gap: 0.75rem;
    flex-wrap: wrap;
    font-size: 0.75rem;
    color: #666;
}

.urgent-line-3 .price { color: #e91e63; font-weight: 600; }
.urgent-line-4 .delivery-date { color: #333; font-weight: 500; }

.btn-ready {
    background: linear-gradient(135deg, #48bb78, #38a169);
    color: white;
    border: none;
    padding: 0.5rem 0.85rem;
    border-radius: 10px;
    cursor: pointer;
    font-weight: 500;
    font-size: 0.75rem;
    display: flex;
    align-items: center;
    gap: 0.3rem;
    flex-shrink: 0;
}

/* ============ RESPONSIVE ============ */

/* Tablette */
@media (max-width: 1024px) {
    .sidebar {
        width: 220px;
    }
    .main {
        margin-left: 220px;
    }
}

/* Mobile */
@media (max-width: 768px) {
    .sidebar {
        width: 260px;
        transform: translateX(-100%);
    }
    
    .sidebar.open {
        transform: translateX(0);
    }
    
    /* Sur mobile, on désactive la version réduite */
    .sidebar.collapsed {
        width: 260px;
        padding: 1rem 0.75rem;
    }
    
    .sidebar.collapsed .logo h2,
    .sidebar.collapsed .nav span,
    .sidebar.collapsed .user-info > div {
        display: block !important;
    }
    
    .collapse-btn {
        display: none;
    }
    
    .main,
    .main.expanded {
        margin-left: 0;
    }
    
    .menu-btn {
        display: block;
    }
    
    .topbar h1 {
        font-size: 0.95rem;
    }
    
    .date {
        display: none;
    }
    
    .urgent-label {
        display: none;
    }
    
    .urgent-btn {
        padding: 0.45rem 0.6rem;
    }
    
    .content {
        padding: 1rem;
    }
    
    .overlay {
        display: block;
    }
    
    .urgent-item {
        flex-direction: column;
        text-align: center;
    }
    
    .urgent-info { align-items: center; }
}

/* Petit mobile */
@media (max-width: 480px) {
    .topbar {
        padding: 0.7rem 0.85rem;
    }
    
    .topbar h1 {
        font-size: 0.9rem;
    }
    
    .content {
        padding: 0.75rem;
    }
}
</style>