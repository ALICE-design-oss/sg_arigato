<!--
<template>
    <div v-if="isLoginPage">
        <router-view />
    </div>
    
    <div v-else class="app-layout">
        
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
        
       
        <div v-if="sidebarOpen" class="overlay" @click="closeSidebar"></div>
        
   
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
-->

<template>
    <div v-if="isLoginPage">
        <router-view />
    </div>
    
    <div v-else class="app-layout">
        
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
                
                <!-- 🔒 Réservé au Chef Pâtissier -->
                <router-link v-if="isChef" to="/stock" @click="closeSidebar" :title="sidebarCollapsed ? 'Stock' : ''">
                    <i class="fas fa-boxes"></i>
                    <span v-if="!sidebarCollapsed">Stock</span>
                </router-link>
                <router-link v-if="isChef" to="/reports" @click="closeSidebar" :title="sidebarCollapsed ? 'Rapports' : ''">
                    <i class="fas fa-chart-pie"></i>
                    <span v-if="!sidebarCollapsed">Rapports</span>
                </router-link>
                
                <!-- 🔒 Gestion utilisateurs (Chef uniquement) -->
                <a v-if="isChef" href="#" @click.prevent="openUsersModal" :title="sidebarCollapsed ? 'Utilisateurs' : ''">
                    <i class="fas fa-user-cog"></i>
                    <span v-if="!sidebarCollapsed">Utilisateurs</span>
                    <span v-if="usersCount > 0 && !sidebarCollapsed" class="nav-badge nav-badge-info">{{ usersCount }}</span>
                </a>
            </nav>
            
            <div class="sidebar-footer" :class="{ collapsed: sidebarCollapsed }">
                <div class="user-info">
                    <i class="fas fa-user-circle"></i>
                    <div v-if="!sidebarCollapsed">
                        <div class="user-name">{{ userName }}</div>
                        <div class="user-role" :class="isChef ? 'role-chef' : 'role-secretaire'">
                            <i :class="isChef ? 'fas fa-crown' : 'fas fa-user-tie'"></i>
                            {{ userRole }}
                        </div>
                    </div>
                </div>
                <button class="logout-btn" @click="logout" :title="sidebarCollapsed ? 'Déconnexion' : ''">
                    <i class="fas fa-sign-out-alt"></i>
                </button>
            </div>
        </aside>
        
        <div v-if="sidebarOpen" class="overlay" @click="closeSidebar"></div>
        
        <main class="main" :class="{ expanded: sidebarCollapsed }">
            <header class="topbar">
                <button class="menu-btn" @click="toggleSidebar">
                    <i class="fas fa-bars"></i>
                </button>
                <h1>{{ pageTitle }}</h1>
                
                <div class="topbar-right">
                    <span class="role-pill" :class="isChef ? 'role-chef' : 'role-secretaire'">
                        <i :class="isChef ? 'fas fa-crown' : 'fas fa-user-tie'"></i>
                        <span class="role-text">{{ userRole }}</span>
                    </span>
                    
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
        
        <!-- ============ MODALE URGENCES ============ -->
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
        
        <!-- ============ MODALE GESTION UTILISATEURS ============ -->
        <div v-if="showUsersModal" class="modal" @click.self="showUsersModal = false">
            <div class="modal-content users-modal">
                <div class="modal-header users-header">
                    <h2>
                        <i class="fas fa-user-cog"></i>
                        Gestion des utilisateurs
                        <span v-if="users.length" class="count-pill">{{ users.length }}</span>
                    </h2>
                    <button class="close-btn" @click="showUsersModal = false">&times;</button>
                </div>
                
                <!-- 🔄 Barre d'état + rafraîchir -->
                <div class="users-toolbar">
                    <button class="btn-refresh" @click="loadUsers" :disabled="loadingUsers">
                        <i :class="loadingUsers ? 'fas fa-spinner fa-spin' : 'fas fa-sync-alt'"></i>
                        {{ loadingUsers ? 'Chargement...' : 'Rafraîchir' }}
                    </button>
                    <span class="users-hint">
                        <i class="fas fa-info-circle"></i>
                        Seuls les comptes secrétaires peuvent être supprimés.
                    </span>
                </div>
                
                <!-- ⚠️ Bandeau d'erreur API -->
                <div v-if="usersError" class="users-error">
                    <i class="fas fa-exclamation-triangle"></i>
                    <div>
                        <strong>Impossible de charger les utilisateurs</strong>
                        <div class="err-detail">{{ usersError }}</div>
                    </div>
                </div>
                
                <div class="users-list">
                    <!-- Section Chef (non supprimable) -->
                    <div v-if="chefs.length" class="user-section">
                        <h3 class="section-title chef-section-title">
                            <i class="fas fa-crown"></i>
                            Chef Pâtissier ({{ chefs.length }})
                        </h3>
                        
                        <div v-for="u in chefs" :key="u.id || u._id" class="user-item">
                            <div class="user-avatar avatar-chef">
                                <i class="fas fa-crown"></i>
                            </div>
                            <div class="user-details">
                                <div class="user-name-row">
                                    <strong>{{ u.nom || u.name }}</strong>
                                    <span class="role-badge role-chef">Chef Pâtissier</span>
                                    <span v-if="isMe(u)" class="me-badge">(vous)</span>
                                </div>
                                <div class="user-email">
                                    <i class="fas fa-envelope"></i> {{ u.email }}
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <!-- Section Secrétaires (supprimables) -->
                    <div class="user-section">
                        <h3 class="section-title secretaire-section-title">
                            <i class="fas fa-user-tie"></i>
                            Secrétaires ({{ secretaires.length }})
                        </h3>
                        
                        <div v-if="secretaires.length === 0 && !loadingUsers && !usersError" class="empty-users">
                            <i class="fas fa-user-slash"></i>
                            <p>Aucun compte secrétaire enregistré</p>
                            <small>Les secrétaires pourront s'inscrire depuis la page de connexion.</small>
                        </div>
                        
                        <div v-else v-for="u in secretaires" :key="u.id || u._id" class="user-item">
                            <div class="user-avatar avatar-secretaire">
                                <i class="fas fa-user-tie"></i>
                            </div>
                            <div class="user-details">
                                <div class="user-name-row">
                                    <strong>{{ u.nom || u.name }}</strong>
                                    <span class="role-badge role-secretaire">Secrétaire</span>
                                    <span v-if="isMe(u)" class="me-badge">(vous)</span>
                                </div>
                                <div class="user-email">
                                    <i class="fas fa-envelope"></i> {{ u.email }}
                                </div>
                            </div>
                            <button 
                                class="btn-delete"
                                @click="deleteUser(u)"
                                :title="`Supprimer ${u.nom || u.name}`"
                            >
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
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
            unsubscribeRefresh: null,
            
            // État utilisateur local
            userState: null,
            
            // Liste des utilisateurs
            users: [],
            showUsersModal: false,
            loadingUsers: false,
            usersError: ''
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
        
        currentUser() {
            if (this.userState) return this.userState;
            try {
                const raw = localStorage.getItem('user');
                if (!raw) return {};
                const parsed = JSON.parse(raw);
                return parsed.user || parsed.data || parsed;
            } catch {
                return {};
            }
        },
        
        currentUserId() {
            const u = this.currentUser || {};
            return u.id || u._id || u.userId || null;
        },
        
        userName() {
            const u = this.currentUser || {};
            return u.nom || u.name || u.fullName || u.username || 'Utilisateur';
        },
        
        normalizedRole() {
            const u = this.currentUser || {};
            const raw = (
                u.role ||
                u.userRole ||
                u.user_role ||
                u.type ||
                u.profil ||
                u.profile ||
                u.roleName ||
                ''
            ).toString().toLowerCase().trim();
            
            if (!raw) return 'secretaire';
            const clean = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
            
            if (clean.includes('chef')) return 'chef';
            if (clean.includes('patissier') || clean.includes('pattissier')) return 'chef';
            if (clean.includes('admin')) return 'chef';
            if (clean.includes('cuisinier')) return 'chef';
            
            return 'secretaire';
        },
        
        userRole() {
            return this.normalizedRole === 'chef' ? 'Chef Pâtissier' : 'Secrétaire';
        },
        isChef() {
            return this.normalizedRole === 'chef';
        },
        isSecretaire() {
            return this.normalizedRole === 'secretaire';
        },
        
        todayDate() {
            return new Date().toLocaleDateString('fr-FR', {
                weekday: 'long', day: 'numeric', month: 'long'
            });
        },
        urgentCount() {
            return this.urgentOrders.length;
        },
        usersCount() {
            return this.users.length;
        },
        
        // ✅ Dédoublonnage par id pour éviter les doublons
        uniqueUsers() {
            const seen = new Set();
            return this.users.filter(u => {
                const id = u.id || u._id || u.email;
                if (!id || seen.has(id)) return false;
                seen.add(id);
                return true;
            });
        },
        
        chefs() {
            return this.uniqueUsers.filter(u => this.isChefRole(u.role));
        },
        secretaires() {
            return this.uniqueUsers.filter(u => !this.isChefRole(u.role));
        }
    },
    watch: {
        '$route.path'() {
            this.refreshUserFromStorage();
        }
    },
    async mounted() {
        const saved = localStorage.getItem('sidebarCollapsed');
        if (saved === 'true') this.sidebarCollapsed = true;
        
        await this.ensureUserHasRole();
        
        this.unsubscribeUrgent = eventBus.on('urgent-updated', (orders) => {
            this.urgentOrders = orders;
        });
        
        this.unsubscribeRefresh = eventBus.on('orders-changed', async () => {
            await notificationService.refresh();
        });
        
        if (!this.isLoginPage) {
            notificationService.start();
            this.loadUsers();
        }
    },
    beforeUnmount() {
        if (this.unsubscribeUrgent) this.unsubscribeUrgent();
        if (this.unsubscribeRefresh) this.unsubscribeRefresh();
        notificationService.stop();
    },
    methods: {
        isChefRole(roleValue) {
            if (!roleValue) return false;
            const raw = roleValue.toString().toLowerCase().trim();
            const clean = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
            return clean.includes('chef') 
                || clean.includes('patissier') 
                || clean.includes('pattissier')
                || clean.includes('admin')
                || clean.includes('cuisinier');
        },
        
        isMe(user) {
            if (!user) return false;
            const uid = user.id || user._id;
            return uid && uid === this.currentUserId;
        },
        
        refreshUserFromStorage() {
            try {
                const raw = localStorage.getItem('user');
                if (!raw) return;
                const parsed = JSON.parse(raw);
                this.userState = parsed.user || parsed.data || parsed;
            } catch {
                this.userState = null;
            }
        },
        
        async ensureUserHasRole() {
            this.refreshUserFromStorage();
            const u = this.currentUser || {};
            
            if (u.role || u.userRole || u.type || u.profil) return;
            
            const token = localStorage.getItem('token');
            if (!token) return;
            
            try {
                const res = await api.get('/auth/me');
                const fresh = res.data?.user || res.data?.data || res.data;
                if (fresh && (fresh.role || fresh.userRole)) {
                    const toStore = { ...u, ...fresh };
                    localStorage.setItem('user', JSON.stringify(toStore));
                    this.userState = toStore;
                }
            } catch (err) {
                console.warn('⚠️ Impossible de récupérer /auth/me :', err?.message);
            }
        },
        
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
                this.userState = null;
                notificationService.stop();
                this.$router.push('/login');
            }
        },
        
        openUrgentModal() { this.showUrgentModal = true; },
        
        // ============ GESTION UTILISATEURS ============
        async openUsersModal() {
            if (!this.isChef) return;
            this.showUsersModal = true;
            await this.loadUsers();
        },
        
        // ✅ Extraction universelle de la liste depuis la réponse API
        extractUsersArray(data) {
            if (!data) return [];
            if (Array.isArray(data)) return data;
            if (Array.isArray(data.users)) return data.users;
            if (Array.isArray(data.items)) return data.items;
            if (Array.isArray(data.results)) return data.results;
            if (Array.isArray(data.data)) return data.data;
            if (data.data) {
                if (Array.isArray(data.data.users)) return data.data.users;
                if (Array.isArray(data.data.items)) return data.data.items;
                if (Array.isArray(data.data.results)) return data.data.results;
            }
            // Parfois la réponse est un objet indexé { 1: {...}, 2: {...} }
            const values = Object.values(data).filter(v => v && typeof v === 'object' && (v.email || v.nom));
            if (values.length) return values;
            return [];
        },
        
        // ✅ Essai sur plusieurs endpoints
        async loadUsers() {
            this.loadingUsers = true;
            this.usersError = '';
            
            const endpoints = ['/users', '/auth/users', '/utilisateurs', '/api/users'];
            let lastError = null;
            let foundData = false;
            
            for (const endpoint of endpoints) {
                try {
                    const res = await api.get(endpoint);
                    const list = this.extractUsersArray(res.data);
                    
                    console.log(`👥 GET ${endpoint} →`, res.data);
                    
                    if (Array.isArray(list)) {
                        // On garde même si vide : la route a répondu correctement
                        this.users = list;
                        foundData = true;
                        console.log(`✅ ${list.length} utilisateur(s) chargé(s) via ${endpoint}`);
                        break;
                    }
                } catch (err) {
                    lastError = err;
                    const status = err?.response?.status;
                    console.warn(`⚠️ GET ${endpoint} → ${status || err.message}`);
                    // 401/403 : inutile de tester les autres endpoints
                    if (status === 401 || status === 403) break;
                }
            }
            
            if (!foundData) {
                // Fallback : on n'affiche que l'utilisateur courant
                if (this.currentUser?.nom || this.currentUser?.email) {
                    this.users = [this.currentUser];
                } else {
                    this.users = [];
                }
                
                const status = lastError?.response?.status;
                if (status === 401) {
                    this.usersError = 'Session expirée ou non autorisée. Reconnectez-vous.';
                } else if (status === 403) {
                    this.usersError = 'Accès refusé. Seul un Chef Pâtissier peut voir la liste des utilisateurs.';
                } else if (status === 404) {
                    this.usersError = 'La route /users est introuvable sur le serveur. Vérifiez votre backend.';
                } else if (lastError) {
                    this.usersError = lastError?.response?.data?.message 
                        || lastError?.message 
                        || 'Erreur inconnue lors du chargement.';
                } else {
                    this.usersError = 'Aucune donnée reçue. Vérifiez la console (F12).';
                }
            }
            
            this.loadingUsers = false;
        },
        
        async deleteUser(user) {
            if (!user) return;
            
            const uid = user.id || user._id;
            
            if (this.isChefRole(user.role)) {
                this.showToast('❌ Impossible de supprimer un compte Chef Pâtissier', 'error');
                return;
            }
            if (uid === this.currentUserId) {
                this.showToast('❌ Vous ne pouvez pas supprimer votre propre compte', 'error');
                return;
            }
            
            if (!confirm(`Supprimer définitivement le compte de "${user.nom || user.name}" ?\n\nCette action est irréversible.`)) return;
            
            try {
                await api.delete(`/users/${uid}`);
                this.showToast(`🗑️ Compte de ${user.nom || user.name} supprimé`, 'success');
                await this.loadUsers();
            } catch (error) {
                console.error('Erreur suppression:', error);
                const msg = error?.response?.data?.message 
                    || error?.response?.data?.error
                    || 'Erreur lors de la suppression';
                this.showToast(`❌ ${msg}`, 'error');
            }
        },
        
        // ============ URGENCES ============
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
                max-width: 90vw;
            `;
            document.body.appendChild(toast);
            setTimeout(() => toast.remove(), 3000);
        }
    }
};
</script>

<style>
/* ============ RESET ============ */
* { margin: 0; padding: 0; box-sizing: border-box; }

html, body {
    width: 100%; max-width: 100%; overflow-x: hidden;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    background: #f5f5f5;
}
#app { width: 100%; max-width: 100%; overflow-x: hidden; }

/* ============ LAYOUT ============ */
.app-layout {
    display: flex;
    width: 100%; max-width: 100%;
    min-height: 100vh;
    overflow-x: hidden;
}

/* ============ SIDEBAR ============ */
.sidebar {
    width: 240px;
    height: 100vh;
    background: linear-gradient(180deg, #e91e63 0%, #c2185b 100%);
    color: white;
    padding: 1rem 0.75rem;
    display: flex;
    flex-direction: column;
    position: fixed;
    top: 0; left: 0;
    z-index: 100;
    transition: width 0.3s ease, transform 0.3s ease;
    overflow: hidden;
}
.sidebar.collapsed { width: 70px; padding: 1rem 0.5rem; }

.sidebar .logo {
    display: flex; align-items: center; justify-content: center;
    gap: 0.5rem; padding: 0.5rem 0 0.75rem; margin-bottom: 0.5rem;
    border-bottom: 1px solid rgba(255,255,255,0.2);
    position: relative; flex-shrink: 0;
}
.sidebar .logo i { font-size: 1.6rem; color: #ffeb3b; }
.sidebar .logo h2 { letter-spacing: 2px; font-size: 1.1rem; white-space: nowrap; }

.collapse-btn {
    position: absolute; right: -10px; top: 50%;
    transform: translateY(-50%);
    background: white; color: #e91e63; border: none;
    width: 20px; height: 20px; border-radius: 50%;
    cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    font-size: 0.65rem;
    box-shadow: 0 2px 6px rgba(0,0,0,0.2);
    z-index: 10; transition: all 0.3s;
}
.collapse-btn:hover { background: #ffeb3b; transform: translateY(-50%) scale(1.1); }

.sidebar .nav {
    flex: 1;
    display: flex; flex-direction: column;
    gap: 0.25rem;
    overflow: hidden;
    padding: 0.25rem 0;
    min-height: 0;
}
.sidebar .nav a {
    display: flex; align-items: center;
    gap: 0.75rem;
    padding: 0.55rem 0.75rem;
    color: white; border-radius: 10px;
    transition: all 0.2s; font-size: 0.9rem;
    white-space: nowrap; position: relative;
    text-decoration: none; cursor: pointer;
}
.sidebar.collapsed .nav a { justify-content: center; padding: 0.65rem 0.5rem; gap: 0; }
.sidebar .nav a:hover { background: rgba(255,255,255,0.15); }
.sidebar .nav a.router-link-active { background: rgba(255,255,255,0.25); font-weight: 600; }
.sidebar .nav i { font-size: 1.05rem; width: 22px; text-align: center; flex-shrink: 0; }

.nav-badge {
    margin-left: auto;
    background: #f44336; color: white;
    font-size: 0.7rem;
    padding: 0.15rem 0.5rem;
    border-radius: 20px;
    font-weight: bold;
    animation: pulse 1.5s infinite;
}
.nav-badge-info { background: rgba(255,255,255,0.35); animation: none; }

@keyframes pulse {
    0%, 100% { transform: scale(1); }
    50% { transform: scale(1.1); }
}

.sidebar-footer {
    display: flex; align-items: center; gap: 0.5rem;
    padding: 0.75rem 0.5rem 0.25rem;
    border-top: 1px solid rgba(255,255,255,0.2);
    flex-shrink: 0;
}
.sidebar-footer.collapsed { flex-direction: column; padding: 0.5rem 0; gap: 0.5rem; }

.user-info { flex: 1; display: flex; align-items: center; gap: 0.6rem; overflow: hidden; min-width: 0; }
.user-info i { font-size: 1.6rem; flex-shrink: 0; }
.user-name {
    font-size: 0.8rem; font-weight: 600;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.user-role {
    font-size: 0.65rem; opacity: 0.95; white-space: nowrap;
    display: flex; align-items: center; gap: 0.25rem;
}
.user-role.role-chef { color: #ffeb3b; font-weight: 600; }
.user-role.role-secretaire { color: rgba(255,255,255,0.85); }

.logout-btn {
    background: rgba(255,255,255,0.15); border: none; color: white;
    width: 32px; height: 32px; border-radius: 8px;
    cursor: pointer; flex-shrink: 0; transition: all 0.3s;
}
.logout-btn:hover { background: rgba(255,255,255,0.3); }

/* ============ MAIN ============ */
.main {
    flex: 1;
    margin-left: 240px;
    min-height: 100vh;
    display: flex; flex-direction: column;
    transition: margin-left 0.3s ease;
    min-width: 0; max-width: 100%;
}
.main.expanded { margin-left: 70px; }

.topbar {
    background: white;
    padding: 0.85rem 1.25rem;
    display: flex; align-items: center; justify-content: space-between;
    gap: 1rem;
    box-shadow: 0 2px 10px rgba(0,0,0,0.05);
    position: sticky; top: 0; z-index: 50;
}
.topbar h1 {
    font-size: 1.15rem; color: #333; flex: 1;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.menu-btn {
    display: none; background: none; border: none;
    font-size: 1.4rem; cursor: pointer; color: #e91e63;
}
.topbar-right { display: flex; align-items: center; gap: 0.75rem; }

.role-pill {
    display: inline-flex; align-items: center; gap: 0.35rem;
    padding: 0.35rem 0.75rem; border-radius: 20px;
    font-size: 0.75rem; font-weight: 600;
}
.role-pill.role-chef {
    background: linear-gradient(135deg, #ffd54f, #ffb300);
    color: #6d4c00;
}
.role-pill.role-secretaire { background: #e2e8f0; color: #4a5568; }

.date { font-size: 0.8rem; color: #666; text-transform: capitalize; }

.urgent-btn {
    display: flex; align-items: center; gap: 0.4rem;
    padding: 0.45rem 0.85rem;
    background: #e2e8f0; color: #666;
    border: none; border-radius: 30px;
    cursor: pointer; font-weight: 500; font-size: 0.8rem;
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
    background: white; color: #f44336;
    border-radius: 20px;
    padding: 0.1rem 0.45rem;
    font-size: 0.7rem; font-weight: bold;
    min-width: 20px; text-align: center;
}

.content {
    padding: 1.25rem; flex: 1;
    width: 100%; max-width: 100%; min-width: 0;
    overflow-x: hidden;
}

.overlay {
    display: none; position: fixed; inset: 0;
    background: rgba(0,0,0,0.5); z-index: 99;
}

/* ============ MODALES ============ */
.modal {
    position: fixed; inset: 0;
    background: rgba(0,0,0,0.6);
    display: flex; align-items: center; justify-content: center;
    z-index: 1500; padding: 1rem;
}
.modal-content {
    background: white; border-radius: 20px;
    width: 100%; max-width: 650px;
    max-height: 85vh;
    display: flex; flex-direction: column; overflow: hidden;
}
.modal-header {
    padding: 1.1rem 1.25rem;
    display: flex; justify-content: space-between; align-items: center;
}
.urgent-header {
    background: linear-gradient(135deg, #f44336, #e91e63);
    color: white;
}
.urgent-header h2 {
    display: flex; align-items: center; gap: 0.5rem;
    font-size: 1rem; margin: 0; color: white;
}
.count-pill {
    background: white; color: #f44336;
    border-radius: 20px;
    padding: 0.15rem 0.55rem;
    font-size: 0.8rem; margin-left: 0.5rem;
}
.close-btn {
    background: none; border: none;
    font-size: 1.6rem; cursor: pointer;
    color: white; opacity: 0.9;
}

.no-urgent { padding: 2.5rem 1.5rem; text-align: center; color: #48bb78; }
.no-urgent i { font-size: 2.5rem; margin-bottom: 0.75rem; }
.no-urgent p { font-size: 1rem; margin-bottom: 0.25rem; color: #333; }
.no-urgent small { color: #999; }

.urgent-list {
    flex: 1; overflow-y: auto;
    padding: 0.85rem;
    display: flex; flex-direction: column; gap: 0.65rem;
}
.urgent-item {
    display: flex; align-items: center; gap: 0.85rem;
    padding: 0.85rem;
    background: #fff3cd;
    border-radius: 12px;
    border-left: 4px solid #ff9800;
}
.urgent-item.critical { background: #ffebee; border-left-color: #f44336; }
.urgent-item.high { background: #fff3e0; border-left-color: #ff9800; }
.urgent-item.medium { background: #fffde7; border-left-color: #ffc107; }

.urgent-icon { font-size: 1.5rem; flex-shrink: 0; }
.urgent-info { flex: 1; display: flex; flex-direction: column; gap: 0.25rem; min-width: 0; }
.urgent-line-1 { display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap; }
.urgent-line-1 strong { color: #e91e63; font-size: 0.9rem; }
.time-badge {
    background: rgba(244, 67, 54, 0.15); color: #f44336;
    padding: 0.15rem 0.5rem; border-radius: 12px;
    font-size: 0.7rem; font-weight: 600;
    display: inline-flex; align-items: center; gap: 0.25rem;
}
.urgent-line-2,
.urgent-line-3,
.urgent-line-4 {
    display: flex; gap: 0.75rem; flex-wrap: wrap;
    font-size: 0.75rem; color: #666;
}
.urgent-line-3 .price { color: #e91e63; font-weight: 600; }
.urgent-line-4 .delivery-date { color: #333; font-weight: 500; }

.btn-ready {
    background: linear-gradient(135deg, #48bb78, #38a169);
    color: white; border: none;
    padding: 0.5rem 0.85rem;
    border-radius: 10px; cursor: pointer;
    font-weight: 500; font-size: 0.75rem;
    display: flex; align-items: center; gap: 0.3rem;
    flex-shrink: 0;
}

/* ============ MODALE UTILISATEURS ============ */
.users-modal { max-width: 640px; max-height: 88vh; }
.users-header {
    background: linear-gradient(135deg, #4299e1, #3182ce);
    color: white;
}
.users-header h2 {
    display: flex; align-items: center; gap: 0.5rem;
    font-size: 1rem; margin: 0; color: white;
}
.users-header .count-pill { color: #3182ce; }

/* 🔄 Barre d'outils */
.users-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.75rem 1.25rem;
    background: #f8f9fa;
    border-bottom: 1px solid #e2e8f0;
    flex-wrap: wrap;
}

.btn-refresh {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.45rem 0.85rem;
    background: white;
    color: #3182ce;
    border: 2px solid #bee3f8;
    border-radius: 10px;
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s;
}
.btn-refresh:hover:not(:disabled) {
    background: #3182ce;
    color: white;
    border-color: #3182ce;
}
.btn-refresh:disabled { opacity: 0.6; cursor: not-allowed; }

.users-hint {
    font-size: 0.7rem;
    color: #718096;
    display: flex;
    align-items: center;
    gap: 0.3rem;
}
.users-hint i { color: #4299e1; }

/* ⚠️ Bandeau d'erreur */
.users-error {
    display: flex;
    align-items: flex-start;
    gap: 0.6rem;
    padding: 0.75rem 1rem;
    margin: 0.75rem 1.25rem 0;
    background: #fff5f5;
    border-left: 4px solid #f56565;
    border-radius: 8px;
    color: #c53030;
    font-size: 0.8rem;
}
.users-error i { font-size: 1.1rem; margin-top: 0.1rem; }
.users-error strong { display: block; margin-bottom: 0.15rem; }
.users-error .err-detail {
    font-size: 0.75rem;
    color: #742a2a;
    font-family: monospace;
    word-break: break-word;
}

.users-list {
    flex: 1; overflow-y: auto;
    padding: 1rem 1.25rem 1.25rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
}

.user-section {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
}

.section-title {
    font-size: 0.8rem;
    color: #4a5568;
    display: flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.35rem 0;
    border-bottom: 1px solid #e2e8f0;
    margin-bottom: 0.25rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
}

.chef-section-title i { color: #ffb300; }
.secretaire-section-title i { color: #4299e1; }

.empty-users {
    text-align: center;
    padding: 1.5rem;
    color: #a0aec0;
    background: #f8f9fa;
    border-radius: 12px;
}
.empty-users i { font-size: 1.8rem; margin-bottom: 0.5rem; display: block; }
.empty-users p { font-size: 0.85rem; color: #666; margin-bottom: 0.15rem; }
.empty-users small { font-size: 0.7rem; color: #a0aec0; }

.user-item {
    display: flex; align-items: center; gap: 0.75rem;
    padding: 0.75rem;
    background: #f8f9fa;
    border-radius: 12px;
    transition: background 0.2s;
}
.user-item:hover { background: #edf2f7; }

.user-avatar {
    width: 42px; height: 42px;
    border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    color: white; font-size: 1rem; flex-shrink: 0;
}
.avatar-chef { background: linear-gradient(135deg, #ffd54f, #ffb300); color: #6d4c00; }
.avatar-secretaire { background: linear-gradient(135deg, #4299e1, #3182ce); }

.user-details { flex: 1; min-width: 0; }
.user-name-row {
    display: flex; align-items: center; gap: 0.5rem;
    flex-wrap: wrap; margin-bottom: 0.15rem;
}
.user-name-row strong { color: #2d3748; font-size: 0.9rem; }

.role-badge {
    font-size: 0.65rem;
    padding: 0.1rem 0.5rem;
    border-radius: 20px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.3px;
}
.role-badge.role-chef { background: #fff3c4; color: #975a16; }
.role-badge.role-secretaire { background: #bee3f8; color: #2c5282; }

.me-badge { font-size: 0.7rem; color: #48bb78; font-style: italic; }

.user-email {
    font-size: 0.75rem; color: #718096;
    display: flex; align-items: center; gap: 0.3rem;
}

.btn-delete {
    background: #fed7d7; color: #c53030;
    border: none; width: 38px; height: 38px;
    border-radius: 8px; cursor: pointer;
    transition: all 0.2s; flex-shrink: 0;
    font-size: 0.9rem;
}
.btn-delete:hover { 
    background: #fc8181; 
    color: white;
    transform: scale(1.05);
}

/* ============ RESPONSIVE ============ */
@media (max-width: 1024px) {
    .sidebar { width: 220px; }
    .main { margin-left: 220px; }
}

@media (max-width: 768px) {
    .sidebar { width: 260px; transform: translateX(-100%); }
    .sidebar.open { transform: translateX(0); }
    .sidebar.collapsed { width: 260px; padding: 1rem 0.75rem; }
    .sidebar.collapsed .logo h2,
    .sidebar.collapsed .nav span,
    .sidebar.collapsed .user-info > div { display: block !important; }
    .collapse-btn { display: none; }
    .main, .main.expanded { margin-left: 0; }
    .menu-btn { display: block; }
    .topbar h1 { font-size: 0.95rem; }
    .date { display: none; }
    .role-pill .role-text { display: none; }
    .urgent-label { display: none; }
    .urgent-btn { padding: 0.45rem 0.6rem; }
    .content { padding: 1rem; }
    .overlay { display: block; }
    .urgent-item { flex-direction: column; text-align: center; }
    .urgent-info { align-items: center; }
}

@media (max-width: 480px) {
    .topbar { padding: 0.7rem 0.85rem; }
    .topbar h1 { font-size: 0.9rem; }
    .content { padding: 0.75rem; }
}
</style>