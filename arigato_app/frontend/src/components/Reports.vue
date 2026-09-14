<template>
    <div class="reports">
        <div class="filters-card">
            <h3><i class="fas fa-filter"></i> Filtres</h3>
            <div class="filters-row">
                <select v-model="period" class="filter">
                    <option value="week">Cette semaine</option>
                    <option value="month">Ce mois</option>
                    <option value="year">Cette année</option>
                    <option value="all">Tout</option>
                </select>
                <input v-model="searchProduct" type="text" placeholder="Filtrer par produit..." class="filter">
                <button class="btn-export excel" @click="exportExcel">
                    <i class="fas fa-file-excel"></i> Excel
                </button>
                <button class="btn-export pdf" @click="exportPDF">
                    <i class="fas fa-file-pdf"></i> PDF
                </button>
            </div>
        </div>

        <div class="stats-summary">
            <div class="stat">
                <i class="fas fa-shopping-cart"></i>
                <div>
                    <span>Commandes</span>
                    <strong>{{ filteredOrders.length }}</strong>
                </div>
            </div>
            <div class="stat">
                <i class="fas fa-coins"></i>
                <div>
                    <span>CA total</span>
                    <strong>{{ totalCA.toLocaleString() }} CFA</strong>
                </div>
            </div>
            <div class="stat">
                <i class="fas fa-hand-holding-usd"></i>
                <div>
                    <span>Encaissé</span>
                    <strong class="green">{{ totalEncaisse.toLocaleString() }} CFA</strong>
                </div>
            </div>
            <div class="stat">
                <i class="fas fa-hourglass-half"></i>
                <div>
                    <span>Restant</span>
                    <strong class="orange">{{ totalRestant.toLocaleString() }} CFA</strong>
                </div>
            </div>
        </div>

        <div class="table-wrapper">
            <table class="report-table">
                <thead>
                    <tr>
                        <th>N°</th>
                        <th>Date</th>
                        <th>Client</th>
                        <th>Produit</th>
                        <th>Qté</th>
                        <th>Total</th>
                        <th>Avance</th>
                        <th>Reste</th>
                        <th>Statut</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="o in filteredOrders" :key="o.id">
                        <td>{{ o.order_number }}</td>
                        <td>{{ formatDate(o.created_at) }}</td>
                        <td>{{ o.customer_name }}</td>
                        <td>{{ o.product_name }}</td>
                        <td class="center">{{ o.quantity }}</td>
                        <td class="right">{{ Number(o.price).toLocaleString() }}</td>
                        <td class="right green">{{ Number(o.advance_payment).toLocaleString() }}</td>
                        <td class="right orange">{{ Number(o.remaining_payment).toLocaleString() }}</td>
                        <td>{{ o.status }}</td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>
</template>

<script>
import api from '../services/api';
import * as XLSX from 'xlsx';
import html2pdf from 'html2pdf.js';

export default {
    name: 'Reports',
    data() {
        return {
            orders: [],
            period: 'month',
            searchProduct: ''
        };
    },
    computed: {
        filteredOrders() {
            let list = [...this.orders];
            
            // Filtre période
            const now = new Date();
            if (this.period === 'week') {
                const weekAgo = new Date(now.setDate(now.getDate() - 7));
                list = list.filter(o => new Date(o.created_at) >= weekAgo);
            } else if (this.period === 'month') {
                list = list.filter(o => {
                    const d = new Date(o.created_at);
                    return d.getMonth() === new Date().getMonth() && 
                           d.getFullYear() === new Date().getFullYear();
                });
            } else if (this.period === 'year') {
                list = list.filter(o => 
                    new Date(o.created_at).getFullYear() === new Date().getFullYear()
                );
            }
            
            // Filtre produit
            if (this.searchProduct) {
                const t = this.searchProduct.toLowerCase();
                list = list.filter(o => o.product_name?.toLowerCase().includes(t));
            }
            
            return list;
        },
        totalCA() {
            return this.filteredOrders
                .filter(o => o.status !== 'annulee')
                .reduce((s, o) => s + parseFloat(o.price || 0), 0);
        },
        totalEncaisse() {
            return this.filteredOrders
                .filter(o => o.status !== 'annulee')
                .reduce((s, o) => s + parseFloat(o.advance_payment || 0), 0);
        },
        totalRestant() {
            return this.filteredOrders
                .filter(o => o.status !== 'annulee')
                .reduce((s, o) => s + parseFloat(o.remaining_payment || 0), 0);
        }
    },
    async mounted() {
        const res = await api.get('/orders');
        this.orders = res.data;
    },
    methods: {
        formatDate(d) {
            return new Date(d).toLocaleDateString('fr-FR');
        },
        exportExcel() {
            const data = this.filteredOrders.map(o => ({
                'N° Commande': o.order_number,
                'Date': this.formatDate(o.created_at),
                'Client': o.customer_name,
                'Téléphone': o.customer_phone,
                'Produit': o.product_name,
                'Quantité': o.quantity,
                'Prix unitaire': o.unit_price,
                'Total': o.price,
                'Avance': o.advance_payment,
                'Reste': o.remaining_payment,
                'Statut': o.status
            }));
            
            const ws = XLSX.utils.json_to_sheet(data);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'Rapport');
            
            XLSX.writeFile(wb, `Arigato_Rapport_${Date.now()}.xlsx`);
        },
        async exportPDF() {
            const element = this.$el;
            await html2pdf().set({
                margin: 0.5,
                filename: `Arigato_Rapport_${Date.now()}.pdf`,
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: { scale: 2 },
                jsPDF: { unit: 'in', format: 'a4', orientation: 'landscape' }
            }).from(element).save();
        }
    }
};
</script>

<style scoped>
.filters-card {
    background: white;
    padding: 1.25rem;
    border-radius: 16px;
    margin-bottom: 1.5rem;
    box-shadow: 0 2px 10px rgba(0,0,0,0.05);
}

.filters-card h3 {
    margin-bottom: 1rem;
    font-size: 1rem;
    color: #333;
}

.filters-row {
    display: flex;
    gap: 0.75rem;
    flex-wrap: wrap;
}

.filter {
    padding: 0.65rem 1rem;
    border: 2px solid #eee;
    border-radius: 10px;
    font-size: 0.9rem;
    flex: 1;
    min-width: 150px;
}

.btn-export {
    padding: 0.65rem 1.25rem;
    border: none;
    border-radius: 10px;
    cursor: pointer;
    font-weight: 500;
    color: white;
    display: flex;
    align-items: center;
    gap: 0.4rem;
}

.btn-export.excel { background: #217346; }
.btn-export.pdf { background: #dc3545; }

.stats-summary {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 1rem;
    margin-bottom: 1.5rem;
}

.stat {
    background: white;
    padding: 1rem;
    border-radius: 12px;
    display: flex;
    align-items: center;
    gap: 0.75rem;
    box-shadow: 0 2px 8px rgba(0,0,0,0.05);
}

.stat i {
    font-size: 1.5rem;
    color: #e91e63;
}

.stat span {
    display: block;
    font-size: 0.75rem;
    color: #999;
}

.stat strong {
    color: #333;
    font-size: 1.05rem;
}

.stat .green { color: #48bb78; }
.stat .orange { color: #ed8936; }

.table-wrapper {
    background: white;
    border-radius: 16px;
    overflow-x: auto;
    box-shadow: 0 2px 10px rgba(0,0,0,0.05);
}

.report-table {
    width: 100%;
    border-collapse: collapse;
    min-width: 800px;
}

.report-table th, .report-table td {
    padding: 0.75rem 1rem;
    border-bottom: 1px solid #f0f0f0;
    font-size: 0.85rem;
    text-align: left;
}

.report-table th {
    background: #f8f9fa;
    font-weight: 600;
    color: #666;
}

.center { text-align: center; }
.right { text-align: right; }
.green { color: #48bb78; }
.orange { color: #ed8936; }
</style>