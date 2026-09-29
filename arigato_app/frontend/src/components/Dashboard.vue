<!--

<template>
    <div class="dashboard">
   
        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-icon pink"><i class="fas fa-shopping-cart"></i></div>
                <div>
                    <div class="stat-label">Commandes aujourd'hui</div>
                    <div class="stat-value">{{ stats.total_orders_today }}</div>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon green"><i class="fas fa-chart-line"></i></div>
                <div>
                    <div class="stat-label">CA aujourd'hui</div>
                    <div class="stat-value">{{ Number(stats.revenue_today).toLocaleString() }} CFA</div>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon orange"><i class="fas fa-clock"></i></div>
                <div>
                    <div class="stat-label">En cours</div>
                    <div class="stat-value">{{ stats.orders_in_progress }}</div>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon blue"><i class="fas fa-check-circle"></i></div>
                <div>
                    <div class="stat-label">Livrées</div>
                    <div class="stat-value">{{ stats.orders_delivered }}</div>
                </div>
            </div>
        </div>

       
        <div v-if="urgentOrders && urgentOrders.length > 0" class="urgent-alert">
            <div class="urgent-alert-header">
                <i class="fas fa-exclamation-triangle"></i>
                <strong>{{ urgentOrders.length }} commande(s) urgente(s) à traiter</strong>
            </div>
            <div class="urgent-alert-list">
                <div v-for="order in urgentOrders.slice(0, 3)" :key="order.id" class="ua-item">
                    <span>#{{ order.order_number }} - {{ order.customer_name }}</span>
                    <span class="ua-time">{{ getTimeRemaining(order.delivery_datetime) }}</span>
                </div>
                <div v-if="urgentOrders.length > 3" class="ua-more">
                    + {{ urgentOrders.length - 3 }} autre(s)
                </div>
            </div>
        </div>

      
        <div class="financial-summary">
            <div class="fin-card">
                <i class="fas fa-coins"></i>
                <div>
                    <div class="fin-label">Total CA</div>
                    <div class="fin-value">{{ Number(stats.total_revenue).toLocaleString() }} CFA</div>
                </div>
            </div>
            <div class="fin-card">
                <i class="fas fa-hand-holding-usd"></i>
                <div>
                    <div class="fin-label">Encaissé</div>
                    <div class="fin-value green">{{ Number(stats.total_encaisse).toLocaleString() }} CFA</div>
                </div>
            </div>
            <div class="fin-card">
                <i class="fas fa-hourglass-half"></i>
                <div>
                    <div class="fin-label">Restant à encaisser</div>
                    <div class="fin-value orange">{{ Number(stats.total_restant).toLocaleString() }} CFA</div>
                </div>
            </div>
        </div>

       
        <div class="chart-card">
            <div class="chart-header">
                <h3><i class="fas fa-chart-line"></i> Évolution des ventes</h3>
                <select v-model="salesPeriod" class="period-select" @change="onPeriodChange">
                    <option value="week">Cette semaine</option>
                    <option value="month">Ce mois</option>
                    <option value="year">Cette année</option>
                </select>
            </div>
            <div id="salesChart" ref="salesChartContainer"></div>
            <div v-if="!salesChartReady" class="chart-loading">
                <i class="fas fa-spinner fa-spin"></i> Chargement...
            </div>
        </div>

      
        <div class="chart-card">
            <h3><i class="fas fa-trophy"></i> Top 5 des produits</h3>
            <div v-if="stats.top_products && stats.top_products.length" class="top-products">
                <div v-for="(p, i) in stats.top_products" :key="p.product_name" class="product-row">
                    <span class="rank">#{{ i + 1 }}</span>
                    <span class="name">{{ p.product_name }}</span>
                    <span class="count">{{ p.count }} commande(s)</span>
                </div>
            </div>
            <div v-else class="empty">
                <i class="fas fa-inbox"></i>
                <p>Aucune donnée pour le moment</p>
            </div>
        </div>
    </div>
</template>

<script>
import api from '../services/api';
import notificationService from '../services/notifications';
import ApexCharts from 'apexcharts';

export default {
    name: 'Dashboard',
    data() {
        return {
            stats: {
                total_orders_today: 0,
                revenue_today: 0,
                orders_in_progress: 0,
                orders_delivered: 0,
                total_revenue: 0,
                total_encaisse: 0,
                total_restant: 0,
                top_products: []
            },
            allOrders: [],
            urgentOrders: [],
            salesPeriod: 'week',
            salesChart: null,
            salesChartReady: false,
            unsubscribe: null,
            salesData: {
                week: { labels: [], revenue: [], ordersCount: [] },
                month: { labels: [], revenue: [], ordersCount: [] },
                year: { labels: [], revenue: [], ordersCount: [] }
            }
        };
    },
    async mounted() {
        await this.loadAllData();

        // Initialiser le graphique après le rendu
        this.$nextTick(() => {
            setTimeout(() => {
                this.initSalesChart();
            }, 300);
        });

        // S'abonner aux urgences
        this.unsubscribe = notificationService.onUpdate((orders) => {
            this.urgentOrders = orders;
        });
    },
    beforeUnmount() {
        if (this.unsubscribe) this.unsubscribe();
        if (this.salesChart) {
            this.salesChart.destroy();
            this.salesChart = null;
        }
    },
    methods: {
        async loadAllData() {
            await Promise.all([
                this.loadStats(),
                this.loadOrders()
            ]);
            this.calculateSalesEvolution();
            this.updateChart();
        },
        async loadStats() {
            try {
                const res = await api.get('/dashboard/stats');
                this.stats = res.data;
            } catch (error) {
                console.error('Erreur stats:', error);
            }
        },
        async loadOrders() {
            try {
                const res = await api.get('/orders');
                this.allOrders = res.data;
            } catch (error) {
                console.error('Erreur commandes:', error);
            }
        },
        calculateSalesEvolution() {
            const activeOrders = this.allOrders.filter(o => o.status !== 'annulee');
            const today = new Date();

            // === SEMAINE (Lundi → Dimanche) ===
            const weekDays = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
            const weekRevenue = new Array(7).fill(0);
            const weekCount = new Array(7).fill(0);

            const startOfWeek = new Date(today);
            const dayOfWeek = today.getDay();
            const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
            startOfWeek.setDate(today.getDate() - daysToMonday);
            startOfWeek.setHours(0, 0, 0, 0);

            activeOrders.forEach(order => {
                if (!order.created_at) return;
                const orderDate = new Date(order.created_at);
                orderDate.setHours(0, 0, 0, 0);

                if (orderDate >= startOfWeek) {
                    const diffDays = Math.floor((orderDate - startOfWeek) / (1000 * 60 * 60 * 24));
                    if (diffDays >= 0 && diffDays < 7) {
                        weekRevenue[diffDays] += parseFloat(order.price || 0);
                        weekCount[diffDays] += 1;
                    }
                }
            });

            // === MOIS (4 semaines) ===
            const monthLabels = ['Semaine 1', 'Semaine 2', 'Semaine 3', 'Semaine 4'];
            const monthRevenue = new Array(4).fill(0);
            const monthCount = new Array(4).fill(0);

            const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
            const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);

            activeOrders.forEach(order => {
                if (!order.created_at) return;
                const orderDate = new Date(order.created_at);
                orderDate.setHours(0, 0, 0, 0);

                if (orderDate >= startOfMonth && orderDate <= endOfMonth) {
                    const dayOfMonth = orderDate.getDate();
                    const weekIndex = Math.min(3, Math.floor((dayOfMonth - 1) / 7));
                    monthRevenue[weekIndex] += parseFloat(order.price || 0);
                    monthCount[weekIndex] += 1;
                }
            });

            // === ANNÉE (12 mois) ===
            const yearLabels = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
            const yearRevenue = new Array(12).fill(0);
            const yearCount = new Array(12).fill(0);

            activeOrders.forEach(order => {
                if (!order.created_at) return;
                const date = new Date(order.created_at);
                const month = date.getMonth();
                yearRevenue[month] += parseFloat(order.price || 0);
                yearCount[month] += 1;
            });

            this.salesData = {
                week: { labels: weekDays, revenue: weekRevenue, ordersCount: weekCount },
                month: { labels: monthLabels, revenue: monthRevenue, ordersCount: monthCount },
                year: { labels: yearLabels, revenue: yearRevenue, ordersCount: yearCount }
            };
        },
        initSalesChart() {
            if (!this.$refs.salesChartContainer) return;

            const currentData = this.salesData[this.salesPeriod];
            const options = {
                series: [
                    {
                        name: 'Chiffre d\'affaires (CFA)',
                        type: 'area',
                        data: currentData.revenue
                    },
                    {
                        name: 'Nombre de commandes',
                        type: 'line',
                        data: currentData.ordersCount
                    }
                ],
                chart: {
                    height: 380,
                    type: 'line',
                    toolbar: { show: false },
                    background: 'transparent',
                    zoom: { enabled: true }
                },
                colors: ['#e91e63', '#ff9800'],
                stroke: {
                    width: [3, 2],
                    curve: 'smooth',
                    dashArray: [0, 5]
                },
                fill: {
                    type: 'gradient',
                    gradient: {
                        shadeIntensity: 0.5,
                        opacityFrom: 0.7,
                        opacityTo: 0.1,
                        stops: [0, 90, 100]
                    }
                },
                markers: {
                    size: [5, 4],
                    hover: { size: [8, 6] },
                    colors: ['#e91e63', '#ff9800'],
                    strokeColors: '#fff',
                    strokeWidth: 2
                },
                dataLabels: { enabled: false },
                xaxis: {
                    categories: currentData.labels,
                    labels: {
                        style: { fontSize: '11px', fontWeight: 500 },
                        rotate: -45,
                        rotateAlways: false
                    }
                },
                yaxis: [
                    {
                        title: { text: 'CA (CFA)', style: { color: '#e91e63' } },
                        labels: {
                            formatter: val => {
                                if (val >= 1000000) return (val / 1000000).toFixed(1) + 'M';
                                if (val >= 1000) return (val / 1000).toFixed(0) + 'k';
                                return val.toString();
                            },
                            style: { fontSize: '11px' }
                        }
                    },
                    {
                        opposite: true,
                        title: { text: 'Commandes', style: { color: '#ff9800' } },
                        labels: {
                            formatter: val => Math.round(val).toString(),
                            style: { fontSize: '11px' }
                        },
                        min: 0
                    }
                ],
                tooltip: {
                    shared: true,
                    intersect: false,
                    theme: 'light',
                    y: [
                        { formatter: val => val.toLocaleString() + ' CFA' },
                        { formatter: val => Math.round(val) + ' commande(s)' }
                    ]
                },
                grid: {
                    borderColor: '#e2e8f0',
                    strokeDashArray: 5
                },
                title: {
                    text: 'Évolution des ventes',
                    align: 'left',
                    style: { fontSize: '13px', fontWeight: 600, color: '#333' }
                },
                subtitle: {
                    text: this.getSubtitle(),
                    align: 'left',
                    style: { fontSize: '11px', color: '#999' }
                },
                legend: {
                    position: 'top',
                    horizontalAlign: 'right',
                    fontSize: '11px'
                }
            };

            try {
                if (this.salesChart) this.salesChart.destroy();
                this.salesChart = new ApexCharts(this.$refs.salesChartContainer, options);
                this.salesChart.render();
                this.salesChartReady = true;
            } catch (error) {
                console.error('Erreur création graphique:', error);
            }
        },
        getSubtitle() {
            const currentData = this.salesData[this.salesPeriod];
            const totalRevenue = currentData.revenue.reduce((a, b) => a + b, 0);
            const totalOrders = currentData.ordersCount.reduce((a, b) => a + b, 0);
            return `Total: ${totalRevenue.toLocaleString()} CFA | ${totalOrders} commandes`;
        },
        updateChart() {
            if (!this.salesChart || !this.salesChartReady) {
                // Si le graphique n'est pas prêt, l'initialiser
                this.$nextTick(() => {
                    if (!this.salesChart) this.initSalesChart();
                });
                return;
            }

            const currentData = this.salesData[this.salesPeriod];
            try {
                this.salesChart.updateOptions({
                    xaxis: { categories: currentData.labels },
                    subtitle: { text: this.getSubtitle() }
                });
                this.salesChart.updateSeries([
                    { name: 'Chiffre d\'affaires (CFA)', data: currentData.revenue },
                    { name: 'Nombre de commandes', data: currentData.ordersCount }
                ]);
            } catch (error) {
                console.error('Erreur mise à jour graphique:', error);
            }
        },
        onPeriodChange() {
            this.updateChart();
        },
        getTimeRemaining(deliveryDate) {
            const diff = new Date(deliveryDate) - new Date();
            const hours = Math.floor(diff / (1000 * 60 * 60));
            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            if (hours <= 0 && minutes <= 0) return 'En retard !';
            if (hours > 0) return `${hours}h${minutes}min`;
            return `${minutes} min`;
        }
    }
};
</script>

<style scoped>
.dashboard { animation: fadeIn 0.3s ease; }
@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }

.stats-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 1rem;
    margin-bottom: 1.5rem;
}

.stat-card {
    background: white;
    padding: 1.25rem;
    border-radius: 16px;
    display: flex;
    align-items: center;
    gap: 1rem;
    box-shadow: 0 2px 10px rgba(0,0,0,0.05);
}

.stat-icon {
    width: 50px;
    height: 50px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-size: 1.3rem;
}

.stat-icon.pink { background: linear-gradient(135deg, #e91e63, #c2185b); }
.stat-icon.green { background: linear-gradient(135deg, #48bb78, #38a169); }
.stat-icon.orange { background: linear-gradient(135deg, #ed8936, #dd6b20); }
.stat-icon.blue { background: linear-gradient(135deg, #4299e1, #3182ce); }

.stat-label {
    font-size: 0.75rem;
    color: #999;
    text-transform: uppercase;
    letter-spacing: 0.5px;
}

.stat-value {
    font-size: 1.4rem;
    font-weight: bold;
    color: #333;
    margin-top: 0.25rem;
}

/* Alerte urgente */
.urgent-alert {
    background: linear-gradient(135deg, #f44336, #e91e63);
    color: white;
    padding: 1rem 1.25rem;
    border-radius: 16px;
    margin-bottom: 1.5rem;
    animation: pulseAlert 2s infinite;
}

@keyframes pulseAlert {
    0%, 100% { box-shadow: 0 4px 15px rgba(244, 67, 54, 0.3); }
    50% { box-shadow: 0 4px 25px rgba(244, 67, 54, 0.6); }
}

.urgent-alert-header {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 0.75rem;
    font-size: 1rem;
}

.urgent-alert-list {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
}

.ua-item {
    display: flex;
    justify-content: space-between;
    padding: 0.4rem 0.75rem;
    background: rgba(255,255,255,0.15);
    border-radius: 8px;
    font-size: 0.85rem;
}

.ua-time { font-weight: bold; }

.ua-more {
    text-align: center;
    padding: 0.3rem;
    font-size: 0.8rem;
    opacity: 0.9;
}

.financial-summary {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 1rem;
    margin-bottom: 1.5rem;
}

.fin-card {
    background: white;
    padding: 1.25rem;
    border-radius: 16px;
    display: flex;
    align-items: center;
    gap: 1rem;
    box-shadow: 0 2px 10px rgba(0,0,0,0.05);
}

.fin-card i {
    font-size: 1.5rem;
    color: #e91e63;
}

.fin-label {
    font-size: 0.75rem;
    color: #999;
    text-transform: uppercase;
}

.fin-value {
    font-size: 1.2rem;
    font-weight: bold;
    color: #333;
}

.fin-value.green { color: #48bb78; }
.fin-value.orange { color: #ed8936; }

/* Chart */
.chart-card {
    background: white;
    padding: 1.5rem;
    border-radius: 16px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.05);
    margin-bottom: 1.5rem;
    position: relative;
    min-height: 450px;
}

.chart-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1rem;
    flex-wrap: wrap;
    gap: 0.5rem;
}

.chart-card h3 {
    font-size: 1rem;
    color: #333;
    display: flex;
    align-items: center;
    gap: 0.5rem;
}

.chart-card h3 i { color: #e91e63; }

.period-select {
    padding: 0.5rem 1rem;
    border: 2px solid #eee;
    border-radius: 10px;
    font-size: 0.85rem;
    cursor: pointer;
    background: white;
}

.period-select:focus {
    outline: none;
    border-color: #e91e63;
}

#salesChart {
    min-height: 380px;
    width: 100%;
}

.chart-loading {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background: rgba(255,255,255,0.9);
    padding: 1rem 2rem;
    border-radius: 10px;
    color: #e91e63;
    font-size: 0.9rem;
}

.top-products {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
}

.product-row {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 0.75rem;
    background: #f8f9fa;
    border-radius: 12px;
}

.rank {
    font-weight: bold;
    color: #e91e63;
    min-width: 30px;
}

.name {
    flex: 1;
    color: #333;
    font-weight: 500;
}

.count {
    font-size: 0.85rem;
    color: #666;
}

.empty {
    text-align: center;
    padding: 2rem;
    color: #999;
}

.empty i {
    font-size: 2rem;
    margin-bottom: 0.5rem;
}

@media (max-width: 768px) {
    .stats-grid { grid-template-columns: 1fr 1fr; }
    .financial-summary { grid-template-columns: 1fr; }
    .chart-card { padding: 1rem; min-height: 400px; }
    .period-select { width: 100%; }
}
</style>
-->

<template>
    <div class="dashboard">
        <!-- Cartes statistiques -->
        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-icon pink"><i class="fas fa-shopping-cart"></i></div>
                <div>
                    <div class="stat-label">Commandes aujourd'hui</div>
                    <div class="stat-value">{{ stats.total_orders_today }}</div>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon green"><i class="fas fa-chart-line"></i></div>
                <div>
                    <div class="stat-label">CA aujourd'hui</div>
                    <div class="stat-value">{{ Number(stats.revenue_today).toLocaleString() }} CFA</div>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon orange"><i class="fas fa-clock"></i></div>
                <div>
                    <div class="stat-label">En cours</div>
                    <div class="stat-value">{{ stats.orders_in_progress }}</div>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon blue"><i class="fas fa-check-circle"></i></div>
                <div>
                    <div class="stat-label">Livrées</div>
                    <div class="stat-value">{{ stats.orders_delivered }}</div>
                </div>
            </div>
        </div>

        <!-- 🚨 ALERTE URGENTE -->
        <div v-if="urgentOrders && urgentOrders.length > 0" class="urgent-alert">
            <div class="urgent-alert-header">
                <i class="fas fa-exclamation-triangle"></i>
                <strong>
                    {{ urgentOrders.length }} commande(s) urgente(s) à traiter
                    <span v-if="lateUrgentCount > 0" class="header-late">
                        — {{ lateUrgentCount }} en retard !
                    </span>
                </strong>
            </div>
            <div class="urgent-alert-list">
                <div v-for="order in sortedUrgentOrders.slice(0, 3)" :key="order.id"
                     class="ua-item"
                     :class="{ 'ua-item-late': isLate(order) }">
                    <span class="ua-left">
                        <span v-if="isLate(order)" class="late-badge">
                            <i class="fas fa-fire"></i> EN RETARD
                        </span>
                        <span v-else-if="!isReady(order)" class="pending-badge">
                            URGENT
                        </span>
                        #{{ order.order_number }} - {{ order.customer_name }}
                    </span>
                    <span class="ua-time">{{ getTimeRemaining(order.delivery_datetime) }}</span>
                </div>
                <div v-if="urgentOrders.length > 3" class="ua-more">
                    + {{ urgentOrders.length - 3 }} autre(s)
                </div>
            </div>
        </div>

        <!-- Résumé financier -->
        <div class="financial-summary">
            <div class="fin-card">
                <i class="fas fa-coins"></i>
                <div>
                    <div class="fin-label">Total CA</div>
                    <div class="fin-value">{{ Number(stats.total_revenue).toLocaleString() }} CFA</div>
                </div>
            </div>
            <div class="fin-card">
                <i class="fas fa-hand-holding-usd"></i>
                <div>
                    <div class="fin-label">Encaissé</div>
                    <div class="fin-value green">{{ Number(stats.total_encaisse).toLocaleString() }} CFA</div>
                </div>
            </div>
            <div class="fin-card">
                <i class="fas fa-hourglass-half"></i>
                <div>
                    <div class="fin-label">Restant à encaisser</div>
                    <div class="fin-value orange">{{ Number(stats.total_restant).toLocaleString() }} CFA</div>
                </div>
            </div>
        </div>

        <!-- 📈 GRAPHIQUE ÉVOLUTION DES VENTES -->
        <div class="chart-card">
            <div class="chart-header">
                <h3><i class="fas fa-chart-line"></i> Évolution des ventes</h3>
                <select v-model="salesPeriod" class="period-select" @change="onPeriodChange">
                    <option value="week">Cette semaine</option>
                    <option value="month">Ce mois</option>
                    <option value="year">Cette année</option>
                </select>
            </div>
            <div id="salesChart" ref="salesChartContainer"></div>
            <div v-if="!salesChartReady" class="chart-loading">
                <i class="fas fa-spinner fa-spin"></i> Chargement...
            </div>
        </div>

        <!-- Top produits -->
        <div class="chart-card">
            <h3><i class="fas fa-trophy"></i> Top 5 des produits</h3>
            <div v-if="stats.top_products && stats.top_products.length" class="top-products">
                <div v-for="(p, i) in stats.top_products" :key="p.product_name" class="product-row">
                    <span class="rank">#{{ i + 1 }}</span>
                    <span class="name">{{ p.product_name }}</span>
                    <span class="count">{{ p.count }} commande(s)</span>
                </div>
            </div>
            <div v-else class="empty">
                <i class="fas fa-inbox"></i>
                <p>Aucune donnée pour le moment</p>
            </div>
        </div>
    </div>
</template>

<script>
import api from '../services/api';
import notificationService from '../services/notifications';
import ApexCharts from 'apexcharts';

export default {
    name: 'Dashboard',
    data() {
        return {
            stats: {
                total_orders_today: 0,
                revenue_today: 0,
                orders_in_progress: 0,
                orders_delivered: 0,
                total_revenue: 0,
                total_encaisse: 0,
                total_restant: 0,
                top_products: []
            },
            allOrders: [],
            urgentOrders: [],
            salesPeriod: 'week',
            salesChart: null,
            salesChartReady: false,
            unsubscribe: null,
            salesData: {
                week: { labels: [], revenue: [], ordersCount: [] },
                month: { labels: [], revenue: [], ordersCount: [] },
                year: { labels: [], revenue: [], ordersCount: [] }
            }
        };
    },
    computed: {
        // Commandes urgentes triées : les retards d'abord
        sortedUrgentOrders() {
            return [...this.urgentOrders].sort((a, b) => {
                const aLate = this.isLate(a) ? 0 : 1;
                const bLate = this.isLate(b) ? 0 : 1;
                if (aLate !== bLate) return aLate - bLate;
                // puis par date de livraison la plus proche
                return new Date(a.delivery_datetime || 0) - new Date(b.delivery_datetime || 0);
            });
        },
        // Nombre de commandes urgentes en retard
        lateUrgentCount() {
            return this.urgentOrders.filter(o => this.isLate(o)).length;
        }
    },
    async mounted() {
        await this.loadAllData();

        // Initialiser le graphique après le rendu
        this.$nextTick(() => {
            setTimeout(() => {
                this.initSalesChart();
            }, 300);
        });

        // S'abonner aux urgences
        this.unsubscribe = notificationService.onUpdate((orders) => {
            this.urgentOrders = orders;
        });
    },
    beforeUnmount() {
        if (this.unsubscribe) this.unsubscribe();
        if (this.salesChart) {
            this.salesChart.destroy();
            this.salesChart = null;
        }
    },
    methods: {
        async loadAllData() {
            await Promise.all([
                this.loadStats(),
                this.loadOrders()
            ]);
            this.calculateSalesEvolution();
            this.updateChart();
        },
        async loadStats() {
            try {
                const res = await api.get('/dashboard/stats');
                this.stats = res.data;
            } catch (error) {
                console.error('Erreur stats:', error);
            }
        },
        async loadOrders() {
            try {
                const res = await api.get('/orders');
                this.allOrders = res.data;
            } catch (error) {
                console.error('Erreur commandes:', error);
            }
        },
        // Vérifie si la commande a été marquée prête
        isReady(order) {
            if (!order) return false;
            const status = (order.status || '').toString().toLowerCase().trim();
            return ['prete', 'prête', 'ready', 'pret', 'prêt'].includes(status);
        },
        // Vérifie si une commande urgente est en retard
        // => urgente + NON marquée prête + délai dépassé
        isLate(order) {
            if (!order) return false;
            if (this.isReady(order)) return false;
            if (!order.delivery_datetime) return false;
            return new Date(order.delivery_datetime) < new Date();
        },
        calculateSalesEvolution() {
            const activeOrders = this.allOrders.filter(o => o.status !== 'annulee');
            const today = new Date();

            // === SEMAINE (Lundi → Dimanche) ===
            const weekDays = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
            const weekRevenue = new Array(7).fill(0);
            const weekCount = new Array(7).fill(0);

            const startOfWeek = new Date(today);
            const dayOfWeek = today.getDay();
            const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
            startOfWeek.setDate(today.getDate() - daysToMonday);
            startOfWeek.setHours(0, 0, 0, 0);

            activeOrders.forEach(order => {
                if (!order.created_at) return;
                const orderDate = new Date(order.created_at);
                orderDate.setHours(0, 0, 0, 0);

                if (orderDate >= startOfWeek) {
                    const diffDays = Math.floor((orderDate - startOfWeek) / (1000 * 60 * 60 * 24));
                    if (diffDays >= 0 && diffDays < 7) {
                        weekRevenue[diffDays] += parseFloat(order.price || 0);
                        weekCount[diffDays] += 1;
                    }
                }
            });

            // === MOIS (4 semaines) ===
            const monthLabels = ['Semaine 1', 'Semaine 2', 'Semaine 3', 'Semaine 4'];
            const monthRevenue = new Array(4).fill(0);
            const monthCount = new Array(4).fill(0);

            const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
            const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);

            activeOrders.forEach(order => {
                if (!order.created_at) return;
                const orderDate = new Date(order.created_at);
                orderDate.setHours(0, 0, 0, 0);

                if (orderDate >= startOfMonth && orderDate <= endOfMonth) {
                    const dayOfMonth = orderDate.getDate();
                    const weekIndex = Math.min(3, Math.floor((dayOfMonth - 1) / 7));
                    monthRevenue[weekIndex] += parseFloat(order.price || 0);
                    monthCount[weekIndex] += 1;
                }
            });

            // === ANNÉE (12 mois) ===
            const yearLabels = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
            const yearRevenue = new Array(12).fill(0);
            const yearCount = new Array(12).fill(0);

            activeOrders.forEach(order => {
                if (!order.created_at) return;
                const date = new Date(order.created_at);
                const month = date.getMonth();
                yearRevenue[month] += parseFloat(order.price || 0);
                yearCount[month] += 1;
            });

            this.salesData = {
                week: { labels: weekDays, revenue: weekRevenue, ordersCount: weekCount },
                month: { labels: monthLabels, revenue: monthRevenue, ordersCount: monthCount },
                year: { labels: yearLabels, revenue: yearRevenue, ordersCount: yearCount }
            };
        },
        initSalesChart() {
            if (!this.$refs.salesChartContainer) return;

            const currentData = this.salesData[this.salesPeriod];
            const options = {
                series: [
                    {
                        name: 'Chiffre d\'affaires (CFA)',
                        type: 'area',
                        data: currentData.revenue
                    },
                    {
                        name: 'Nombre de commandes',
                        type: 'line',
                        data: currentData.ordersCount
                    }
                ],
                chart: {
                    height: 380,
                    type: 'line',
                    toolbar: { show: false },
                    background: 'transparent',
                    zoom: { enabled: true }
                },
                colors: ['#e91e63', '#ff9800'],
                stroke: {
                    width: [3, 2],
                    curve: 'smooth',
                    dashArray: [0, 5]
                },
                fill: {
                    type: 'gradient',
                    gradient: {
                        shadeIntensity: 0.5,
                        opacityFrom: 0.7,
                        opacityTo: 0.1,
                        stops: [0, 90, 100]
                    }
                },
                markers: {
                    size: [5, 4],
                    hover: { size: [8, 6] },
                    colors: ['#e91e63', '#ff9800'],
                    strokeColors: '#fff',
                    strokeWidth: 2
                },
                dataLabels: { enabled: false },
                xaxis: {
                    categories: currentData.labels,
                    labels: {
                        style: { fontSize: '11px', fontWeight: 500 },
                        rotate: -45,
                        rotateAlways: false
                    }
                },
                yaxis: [
                    {
                        title: { text: 'CA (CFA)', style: { color: '#e91e63' } },
                        labels: {
                            formatter: val => {
                                if (val >= 1000000) return (val / 1000000).toFixed(1) + 'M';
                                if (val >= 1000) return (val / 1000).toFixed(0) + 'k';
                                return val.toString();
                            },
                            style: { fontSize: '11px' }
                        }
                    },
                    {
                        opposite: true,
                        title: { text: 'Commandes', style: { color: '#ff9800' } },
                        labels: {
                            formatter: val => Math.round(val).toString(),
                            style: { fontSize: '11px' }
                        },
                        min: 0
                    }
                ],
                tooltip: {
                    shared: true,
                    intersect: false,
                    theme: 'light',
                    y: [
                        { formatter: val => val.toLocaleString() + ' CFA' },
                        { formatter: val => Math.round(val) + ' commande(s)' }
                    ]
                },
                grid: {
                    borderColor: '#e2e8f0',
                    strokeDashArray: 5
                },
                title: {
                    text: 'Évolution des ventes',
                    align: 'left',
                    style: { fontSize: '13px', fontWeight: 600, color: '#333' }
                },
                subtitle: {
                    text: this.getSubtitle(),
                    align: 'left',
                    style: { fontSize: '11px', color: '#999' }
                },
                legend: {
                    position: 'top',
                    horizontalAlign: 'right',
                    fontSize: '11px'
                }
            };

            try {
                if (this.salesChart) this.salesChart.destroy();
                this.salesChart = new ApexCharts(this.$refs.salesChartContainer, options);
                this.salesChart.render();
                this.salesChartReady = true;
            } catch (error) {
                console.error('Erreur création graphique:', error);
            }
        },
        getSubtitle() {
            const currentData = this.salesData[this.salesPeriod];
            const totalRevenue = currentData.revenue.reduce((a, b) => a + b, 0);
            const totalOrders = currentData.ordersCount.reduce((a, b) => a + b, 0);
            return `Total: ${totalRevenue.toLocaleString()} CFA | ${totalOrders} commandes`;
        },
        updateChart() {
            if (!this.salesChart || !this.salesChartReady) {
                this.$nextTick(() => {
                    if (!this.salesChart) this.initSalesChart();
                });
                return;
            }

            const currentData = this.salesData[this.salesPeriod];
            try {
                this.salesChart.updateOptions({
                    xaxis: { categories: currentData.labels },
                    subtitle: { text: this.getSubtitle() }
                });
                this.salesChart.updateSeries([
                    { name: 'Chiffre d\'affaires (CFA)', data: currentData.revenue },
                    { name: 'Nombre de commandes', data: currentData.ordersCount }
                ]);
            } catch (error) {
                console.error('Erreur mise à jour graphique:', error);
            }
        },
        onPeriodChange() {
            this.updateChart();
        },
        getTimeRemaining(deliveryDate) {
            if (!deliveryDate) return '';
            const diff = new Date(deliveryDate) - new Date();
            const hours = Math.floor(diff / (1000 * 60 * 60));
            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            if (hours <= 0 && minutes <= 0) return 'En retard !';
            if (hours > 0) return `${hours}h${minutes}min`;
            return `${minutes} min`;
        }
    }
};
</script>

<style scoped>
.dashboard { animation: fadeIn 0.3s ease; }
@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }

.stats-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 1rem;
    margin-bottom: 1.5rem;
}

.stat-card {
    background: white;
    padding: 1.25rem;
    border-radius: 16px;
    display: flex;
    align-items: center;
    gap: 1rem;
    box-shadow: 0 2px 10px rgba(0,0,0,0.05);
}

.stat-icon {
    width: 50px;
    height: 50px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-size: 1.3rem;
}

.stat-icon.pink { background: linear-gradient(135deg, #e91e63, #c2185b); }
.stat-icon.green { background: linear-gradient(135deg, #48bb78, #38a169); }
.stat-icon.orange { background: linear-gradient(135deg, #ed8936, #dd6b20); }
.stat-icon.blue { background: linear-gradient(135deg, #4299e1, #3182ce); }

.stat-label {
    font-size: 0.75rem;
    color: #999;
    text-transform: uppercase;
    letter-spacing: 0.5px;
}

.stat-value {
    font-size: 1.4rem;
    font-weight: bold;
    color: #333;
    margin-top: 0.25rem;
}

/* Alerte urgente */
.urgent-alert {
    background: linear-gradient(135deg, #f44336, #e91e63);
    color: white;
    padding: 1rem 1.25rem;
    border-radius: 16px;
    margin-bottom: 1.5rem;
    animation: pulseAlert 2s infinite;
}

@keyframes pulseAlert {
    0%, 100% { box-shadow: 0 4px 15px rgba(244, 67, 54, 0.3); }
    50% { box-shadow: 0 4px 25px rgba(244, 67, 54, 0.6); }
}

.urgent-alert-header {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 0.75rem;
    font-size: 1rem;
    flex-wrap: wrap;
}

.header-late {
    background: rgba(0, 0, 0, 0.25);
    padding: 0.1rem 0.5rem;
    border-radius: 6px;
    font-size: 0.85rem;
    margin-left: 0.25rem;
}

.urgent-alert-list {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
}

.ua-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.4rem 0.75rem;
    background: rgba(255,255,255,0.15);
    border-radius: 8px;
    font-size: 0.85rem;
    gap: 0.5rem;
}

/* Commande en retard → fond plus sombre + contour */
.ua-item-late {
    background: rgba(0, 0, 0, 0.3);
    border-left: 4px solid #ffeb3b;
    animation: blinkLate 1.2s infinite;
}

@keyframes blinkLate {
    0%, 100% { background: rgba(0, 0, 0, 0.3); }
    50%      { background: rgba(0, 0, 0, 0.5); }
}

.ua-left {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
}

.late-badge {
    background: #ffeb3b;
    color: #b71c1c;
    font-weight: bold;
    font-size: 0.7rem;
    padding: 0.15rem 0.5rem;
    border-radius: 6px;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    box-shadow: 0 0 8px rgba(255, 235, 59, 0.7);
}

.pending-badge {
    background: rgba(255, 255, 255, 0.25);
    color: white;
    font-weight: bold;
    font-size: 0.65rem;
    padding: 0.15rem 0.5rem;
    border-radius: 6px;
    letter-spacing: 0.5px;
    text-transform: uppercase;
}

.ua-time { font-weight: bold; white-space: nowrap; }

.ua-more {
    text-align: center;
    padding: 0.3rem;
    font-size: 0.8rem;
    opacity: 0.9;
}

.financial-summary {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 1rem;
    margin-bottom: 1.5rem;
}

.fin-card {
    background: white;
    padding: 1.25rem;
    border-radius: 16px;
    display: flex;
    align-items: center;
    gap: 1rem;
    box-shadow: 0 2px 10px rgba(0,0,0,0.05);
}

.fin-card i {
    font-size: 1.5rem;
    color: #e91e63;
}

.fin-label {
    font-size: 0.75rem;
    color: #999;
    text-transform: uppercase;
}

.fin-value {
    font-size: 1.2rem;
    font-weight: bold;
    color: #333;
}

.fin-value.green { color: #48bb78; }
.fin-value.orange { color: #ed8936; }

/* Chart */
.chart-card {
    background: white;
    padding: 1.5rem;
    border-radius: 16px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.05);
    margin-bottom: 1.5rem;
    position: relative;
    min-height: 450px;
}

.chart-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1rem;
    flex-wrap: wrap;
    gap: 0.5rem;
}

.chart-card h3 {
    font-size: 1rem;
    color: #333;
    display: flex;
    align-items: center;
    gap: 0.5rem;
}

.chart-card h3 i { color: #e91e63; }

.period-select {
    padding: 0.5rem 1rem;
    border: 2px solid #eee;
    border-radius: 10px;
    font-size: 0.85rem;
    cursor: pointer;
    background: white;
}

.period-select:focus {
    outline: none;
    border-color: #e91e63;
}

#salesChart {
    min-height: 380px;
    width: 100%;
}

.chart-loading {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background: rgba(255,255,255,0.9);
    padding: 1rem 2rem;
    border-radius: 10px;
    color: #e91e63;
    font-size: 0.9rem;
}

.top-products {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
}

.product-row {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 0.75rem;
    background: #f8f9fa;
    border-radius: 12px;
}

.rank {
    font-weight: bold;
    color: #e91e63;
    min-width: 30px;
}

.name {
    flex: 1;
    color: #333;
    font-weight: 500;
}

.count {
    font-size: 0.85rem;
    color: #666;
}

.empty {
    text-align: center;
    padding: 2rem;
    color: #999;
}

.empty i {
    font-size: 2rem;
    margin-bottom: 0.5rem;
}

@media (max-width: 768px) {
    .stats-grid { grid-template-columns: 1fr 1fr; }
    .financial-summary { grid-template-columns: 1fr; }
    .chart-card { padding: 1rem; min-height: 400px; }
    .period-select { width: 100%; }
    .ua-item { flex-direction: column; align-items: flex-start; }
}
</style>