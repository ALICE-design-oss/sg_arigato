<!--
<template>
    <div class="customers-manager">
        <div class="header-actions">
            <input v-model="searchTerm" type="text" placeholder="Rechercher..." class="search-input">
        </div>

        <div class="customers-grid">
            <div v-for="customer in filteredCustomers" :key="customer.id" class="customer-card">
                <div class="avatar">
                    <i class="fas fa-user-circle"></i>
                </div>
                <h3>{{ customer.name || 'Anonyme' }}</h3>
                <p class="phone"><i class="fas fa-phone"></i> {{ customer.phone || 'Non renseigné' }}</p>
                <div class="stats">
                    <span class="badge"><i class="fas fa-box"></i> {{ customer.total_orders }} commandes</span>
                    <span class="badge gold"><i class="fas fa-coins"></i> {{ Number(customer.total_spent).toLocaleString() }} CFA</span>
                </div>
                <p class="last-order" v-if="customer.last_order_date">
                    Dernière commande: {{ formatDate(customer.last_order_date) }}
                </p>
                <button class="btn-history" @click="viewHistory(customer)">
                    <i class="fas fa-history"></i> Historique
                </button>
            </div>
            
            <div v-if="filteredCustomers.length === 0" class="empty">
                <i class="fas fa-users"></i>
                <p>Aucun client</p>
            </div>
        </div>

        
        <div v-if="showHistoryModal" class="modal" @click.self="showHistoryModal = false">
            <div class="modal-content large">
                <div class="modal-header">
                    <h2>Historique - {{ selectedCustomer?.name }}</h2>
                    <button @click="showHistoryModal = false" class="close-btn">&times;</button>
                </div>
                <div class="summary">
                    <div><span>Commandes</span><strong>{{ customerOrders.length }}</strong></div>
                    <div><span>Total dépensé</span><strong>{{ Number(totalCustomerSpent).toLocaleString() }} CFA</strong></div>
                </div>
                <div class="orders-list">
                    <div v-for="o in customerOrders" :key="o.id" class="order-item">
                        <div class="order-header">
                            <strong>#{{ o.order_number }}</strong>
                            <span :class="'status ' + o.status">{{ getStatusLabel(o.status) }}</span>
                        </div>
                        <div class="order-details">
                            <span><i class="fas fa-cake"></i> {{ o.product_name }}</span>
                            <span><i class="fas fa-coins"></i> {{ Number(o.price).toLocaleString() }} CFA</span>
                            <span><i class="fas fa-truck"></i> {{ o.delivery_type === 'livraison' ? 'Livraison' : 'Retrait' }}</span>
                            <span><i class="fas fa-calendar"></i> {{ formatDate(o.created_at) }}</span>
                        </div>
                        <div class="order-footer">
                            <div class="payment-info">
                                <span class="paid">
                                    Avance: <strong>{{ Number(o.advance_payment).toLocaleString() }} CFA</strong>
                                </span>
                                <span class="remaining" v-if="o.remaining_payment > 0">
                                    Reste: <strong>{{ Number(o.remaining_payment).toLocaleString() }} CFA</strong>
                                </span>
                                <span class="paid-total" v-else>
                                    <i class="fas fa-check-circle"></i> Payé
                                </span>
                            </div>
                            <button class="btn-invoice" @click="openDeliveryModal(o)">
                                <i class="fas fa-file-invoice"></i> Facture
                            </button>
                        </div>
                    </div>
                    <div v-if="customerOrders.length === 0" class="empty-orders">Aucune commande</div>
                </div>
            </div>
        </div>

       
        <div v-if="showDeliveryModal" class="modal" @click.self="showDeliveryModal = false">
            <div class="modal-content">
                <div class="modal-header">
                    <h2>🚚 Frais de livraison</h2>
                    <button @click="showDeliveryModal = false" class="close-btn">&times;</button>
                </div>
                <div class="delivery-info">
                    <p><strong>Produit:</strong> {{ tempOrder?.product_name }}</p>
                    <p><strong>Client:</strong> {{ selectedCustomer?.name }}</p>
                    <p><strong>Montant produit:</strong> {{ Number(tempOrder?.price).toLocaleString() }} CFA</p>
                </div>
                <div class="form-group">
                    <label>Frais de livraison (CFA)</label>
                    <input v-model.number="tempDeliveryFee" type="number" step="500" min="0">
                </div>
                <div class="form-actions">
                    <button class="btn-secondary" @click="showDeliveryModal = false">Annuler</button>
                    <button class="btn-primary" @click="confirmInvoice">Générer la facture</button>
                </div>
            </div>
        </div>

        
        <div v-if="showInvoiceModal" class="modal" @click.self="closeInvoiceModal">
            <div class="modal-content invoice-modal">
                <div class="modal-header">
                    <h2>🧾 Facture</h2>
                    <button @click="closeInvoiceModal" class="close-btn">&times;</button>
                </div>
                
                <div class="invoice-scroll">
                    <div class="invoice-container" ref="invoiceContainer">
                        <div class="invoice-header">
                            <h1>ARIGATO</h1>
                            <p>le pâtissier de l'amour</p>
                            <hr class="header-line">
                        </div>
                        
                        <div class="invoice-meta">
                            <div>
                                <span class="meta-label">FACTURE N°</span>
                                <span class="meta-value">{{ currentInvoice?.order_number }}</span>
                            </div>
                            <div>
                                <span class="meta-label">Date</span>
                                <span class="meta-value">{{ invoiceDate }}</span>
                            </div>
                        </div>
                        
                        <div class="invoice-client">
                            <div class="client-label">Facturé à :</div>
                            <div>
                                <div class="client-name">{{ selectedCustomer?.name || 'Client' }}</div>
                                <div class="client-phone">📞 {{ selectedCustomer?.phone || '-' }}</div>
                            </div>
                        </div>
                        
                        <div class="section">
                            <div class="section-label">PRODUIT COMMANDÉ</div>
                            <div class="section-row">
                                <span>{{ invoiceItem?.name }}</span>
                                <span>{{ Number(invoiceItem?.total).toLocaleString() }} FCFA</span>
                            </div>
                        </div>
                        
                        <div class="section">
                            <div class="section-label">MODE DE LIVRAISON</div>
                            <div class="section-row">
                                <span>{{ invoiceDeliveryType }}</span>
                                <span>{{ invoiceDeliveryFee === 0 ? 'GRATUIT' : Number(invoiceDeliveryFee).toLocaleString() + ' FCFA' }}</span>
                            </div>
                        </div>
                        
                        <div class="section payment-section">
                            <div class="section-label">PAIEMENT</div>
                            <div class="section-row">
                                <span>Prix total</span>
                                <strong>{{ Number(invoiceTotal).toLocaleString() }} FCFA</strong>
                            </div>
                            <div class="section-row green-row">
                                <span>Avance versée</span>
                                <strong>{{ Number(invoiceAdvance).toLocaleString() }} FCFA</strong>
                            </div>
                            <div class="section-row orange-row" v-if="invoiceRemaining > 0">
                                <span>Reste à payer</span>
                                <strong>{{ Number(invoiceRemaining).toLocaleString() }} FCFA</strong>
                            </div>
                            <div class="section-row paid-row" v-else>
                                <span><i class="fas fa-check-circle"></i> Commande soldée</span>
                                <strong>PAYÉ</strong>
                            </div>
                        </div>
                        
                        <div class="total-section">
                            <span>TOTAL À PAYER</span>
                            <strong>{{ Number(invoiceTotal).toLocaleString() }} FCFA</strong>
                        </div>
                        
                        <div class="company-info">
                            <div class="company-title">INFORMATIONS ENTREPRISE</div>
                            <div>📞 61 32 87 47 / 07 36 37 26</div>
                            <div>📍 Ouaga - BF</div>
                            <div>IFU : 0001234567890</div>
                            <div>RCCM : BF OUA 2026 B 12345</div>
                            <div>✉️ contact@arigato.bf</div>
                        </div>
                        
                        <div class="invoice-footer">
                            <div class="thanks">Merci de votre confiance ! 🥰</div>
                            <div class="brand">ARIGATO - le pâtissier de l'amour</div>
                            <div class="qr-container">
                                <canvas ref="qrCanvas" width="120" height="120"></canvas>
                            </div>
                            <div class="ref">
                                FAC-2026-{{ String(currentInvoice?.order_number || '0000').padStart(4, '0') }}
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="invoice-actions">
                    <button class="btn-pdf" @click="generatePDF">
                        <i class="fas fa-file-pdf"></i> PDF
                    </button>
                    <button class="btn-print" @click="printInvoice">
                        <i class="fas fa-print"></i> Imprimer
                    </button>
                    <button class="btn-secondary" @click="closeInvoiceModal">Fermer</button>
                </div>
            </div>
        </div>

        <div v-if="toast.show" class="toast" :class="toast.type">{{ toast.message }}</div>
    </div>
</template>

<script>
import api from '../services/api';
import html2pdf from 'html2pdf.js';
import QRCode from 'qrcode';

export default {
    name: 'CustomersManager',
    data() {
        return {
            customers: [],
            orders: [],
            searchTerm: '',
            selectedCustomer: null,
            customerOrders: [],
            showHistoryModal: false,
            
            // Facture
            showDeliveryModal: false,
            showInvoiceModal: false,
            tempOrder: null,
            tempDeliveryFee: 0,
            currentInvoice: null,
            invoiceItem: null,
            invoiceTotal: 0,
            invoiceAdvance: 0,
            invoiceRemaining: 0,
            invoiceDeliveryFee: 0,
            invoiceDeliveryType: 'Retrait en boutique',
            invoiceDate: '',
            
            toast: { show: false, message: '', type: 'success' }
        };
    },
    computed: {
        filteredCustomers() {
            if (!this.searchTerm) return this.customers;
            const t = this.searchTerm.toLowerCase();
            return this.customers.filter(c =>
                c.name?.toLowerCase().includes(t) ||
                c.phone?.includes(t)
            );
        },
        // ✅ Calcul du total dépensé sur les commandes affichées (plus fiable)
        totalCustomerSpent() {
            return this.customerOrders
                .filter(o => o.status !== 'annulee')
                .reduce((sum, o) => sum + parseFloat(o.price || 0), 0);
        }
    },
    async mounted() {
        await this.loadOrders();
        await this.loadCustomers();
        await this.syncCustomers();  // ✅ Appel automatique (plus de bouton visible)
    },
    methods: {
        async loadCustomers() {
            const res = await api.get('/customers');
            this.customers = res.data;
        },
        async loadOrders() {
            const res = await api.get('/orders');
            this.orders = res.data;
        },
        
        // ✅ SYNCHRONISATION AMÉLIORÉE
        async syncCustomers() {
            try {
                const stats = new Map();
                
                this.orders.forEach(o => {
                    if (o.status === 'annulee') return;
                    
                    // ✅ Clé de regroupement plus robuste
                    // Priorité : téléphone > nom
                    const phone = (o.customer_phone || '').trim();
                    const name = (o.customer_name || '').trim();
                    const key = phone || name;
                    
                    if (!key) return;
                    
                    if (!stats.has(key)) {
                        stats.set(key, {
                            name: name || 'Anonyme',
                            phone: phone || null,
                            total_orders: 0,
                            total_spent: 0,
                            last_order_date: null
                        });
                    }
                    
                    const s = stats.get(key);
                    s.total_orders++;
                    s.total_spent += parseFloat(o.price || 0);
                    
                    // Mettre à jour le nom si vide
                    if (!s.name || s.name === 'Anonyme') {
                        if (name) s.name = name;
                    }
                    
                    const d = new Date(o.created_at);
                    if (!s.last_order_date || d > new Date(s.last_order_date)) {
                        s.last_order_date = o.created_at;
                    }
                });
                
                // Mettre à jour ou créer chaque client
                for (const [key, s] of stats) {
                    const existing = this.customers.find(c => {
                        if (s.phone && c.phone) return c.phone === s.phone;
                        if (s.name && c.name) return c.name === s.name;
                        return false;
                    });
                    
                    const payload = {
                        name: s.name,
                        phone: s.phone,
                        total_orders: s.total_orders,
                        total_spent: s.total_spent,
                        last_order_date: s.last_order_date
                    };
                    
                    if (existing) {
                        await api.put(`/customers/${existing.id}`, payload);
                    } else if (s.phone || s.name) {
                        await api.post('/customers', payload);
                    }
                }
                
                // Supprimer les clients orphelins
                const activeKeys = new Set(stats.keys());
                for (const c of this.customers) {
                    const phone = (c.phone || '').trim();
                    const name = (c.name || '').trim();
                    const key = phone || name;
                    
                    if (!activeKeys.has(key)) {
                        await api.delete(`/customers/${c.id}`);
                    }
                }
                
                // Recharger la liste
                await this.loadCustomers();
            } catch (error) {
                console.error('Erreur synchronisation:', error);
            }
        },
        
        // ✅ HISTORIQUE CORRIGÉ — Affiche TOUTES les commandes du client
        viewHistory(customer) {
            this.selectedCustomer = customer;
            
            const customerPhone = (customer.phone || '').trim();
            const customerName = (customer.name || '').trim();
            
            this.customerOrders = this.orders
                .filter(o => {
                    const orderPhone = (o.customer_phone || '').trim();
                    const orderName = (o.customer_name || '').trim();
                    
                    // ✅ Priorité au téléphone s'il existe
                    if (customerPhone && orderPhone) {
                        return orderPhone === customerPhone;
                    }
                    
                    // ✅ Sinon, match par nom
                    if (customerName && customerName !== 'Anonyme' && orderName) {
                        return orderName.toLowerCase() === customerName.toLowerCase();
                    }
                    
                    // ✅ Fallback : match si l'un des deux correspond
                    if (customerPhone && orderPhone === customerPhone) return true;
                    if (customerName && orderName === customerName) return true;
                    
                    return false;
                })
                .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
            
            console.log(`📋 Client: ${customerName || customerPhone} → ${this.customerOrders.length} commande(s) trouvée(s)`);
            
            this.showHistoryModal = true;
        },
        
        // === FACTURE ===
        openDeliveryModal(order) {
            if (order.delivery_type === 'retrait' || order.delivery_type === 'sur_place') {
                this.generateInvoice(order, 0);
            } else {
                this.tempOrder = order;
                this.tempDeliveryFee = 0;
                this.showDeliveryModal = true;
            }
        },
        confirmInvoice() {
            if (this.tempOrder) {
                this.generateInvoice(this.tempOrder, this.tempDeliveryFee);
                this.showDeliveryModal = false;
            }
        },
        generateInvoice(order, deliveryFee) {
            this.currentInvoice = order;
            this.invoiceItem = {
                name: order.product_name,
                total: parseFloat(order.price || 0)
            };
            this.invoiceDeliveryFee = deliveryFee;
            this.invoiceTotal = parseFloat(order.price || 0) + deliveryFee;
            this.invoiceAdvance = parseFloat(order.advance_payment || 0);
            this.invoiceRemaining = this.invoiceTotal - this.invoiceAdvance;
            this.invoiceDeliveryType = order.delivery_type === 'livraison'
                ? 'Livraison à domicile'
                : 'Retrait en boutique';
            this.invoiceDate = this.formatDate(order.delivery_datetime || order.created_at);
            
            this.showInvoiceModal = true;
            
            this.$nextTick(() => {
                setTimeout(() => this.generateQRCode(), 100);
            });
        },
        async generateQRCode() {
            try {
                const canvas = this.$refs.qrCanvas;
                if (!canvas) return;
                const phone = '61 32 87 47 / 07 36 37 26';
                await QRCode.toCanvas(canvas, phone, { width: 120, margin: 1 });
            } catch (err) {
                console.error('Erreur QR code:', err);
            }
        },
        async generatePDF() {
            try {
                const element = this.$refs.invoiceContainer;
                await html2pdf().set({
                    margin: 0.3,
                    filename: `ARIGATO_Facture_${this.currentInvoice?.order_number}.pdf`,
                    image: { type: 'jpeg', quality: 0.98 },
                    html2canvas: { scale: 2, useCORS: true },
                    jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' }
                }).from(element).save();
                this.showToast('PDF généré', 'success');
            } catch (error) {
                this.showToast('Erreur génération PDF', 'error');
            }
        },
        printInvoice() {
            const content = this.$refs.invoiceContainer.innerHTML;
            const w = window.open('', '_blank');
            w.document.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>ARIGATO - Facture</title>
                    <style>
                        body { font-family: 'Segoe UI', sans-serif; padding: 20px; background: #f5f5f5; }
                        .invoice-container { max-width: 550px; margin: 0 auto; background: white; padding: 25px; border: 1px solid #ccc; }
                        .invoice-header { text-align: center; }
                        .invoice-header h1 { font-size: 28px; letter-spacing: 2px; }
                        .header-line { border-top: 2px solid #000; margin: 8px 0; }
                        .invoice-meta { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #ddd; font-size: 13px; }
                        .meta-label { font-weight: bold; display: block; font-size: 10px; color: #777; }
                        .invoice-client { padding: 15px 0; border-bottom: 1px solid #ddd; display: flex; gap: 15px; }
                        .client-label { font-weight: bold; min-width: 100px; }
                        .client-name { font-weight: bold; font-size: 15px; }
                        .section { padding: 12px 0; border-bottom: 1px solid #ddd; }
                        .section-label { font-size: 11px; font-weight: bold; color: #777; text-transform: uppercase; margin-bottom: 6px; }
                        .section-row { display: flex; justify-content: space-between; font-size: 14px; padding: 3px 0; }
                        .green-row { color: #2e7d32; }
                        .orange-row { color: #e65100; }
                        .paid-row { color: #2e7d32; font-weight: bold; }
                        .total-section { display: flex; justify-content: space-between; padding: 15px 0; font-size: 18px; font-weight: bold; border-bottom: 2px solid #000; margin-bottom: 15px; }
                        .company-info { padding: 12px 0; font-size: 12px; color: #555; line-height: 1.6; border-top: 1px solid #ddd; }
                        .company-title { font-weight: bold; font-size: 11px; color: #777; margin-bottom: 6px; }
                        .invoice-footer { text-align: center; padding-top: 15px; }
                        .thanks { font-size: 14px; font-weight: bold; margin-bottom: 6px; }
                        .brand { font-size: 12px; color: #555; }
                        .qr-container { margin: 10px auto; width: 120px; }
                        .ref { font-size: 10px; color: #999; margin-top: 8px; }
                        @media print { body { background: white; padding: 0; } }
                    </style>
                </head>
                <body>
                    <div class="invoice-container">${content}</div>
                    <script>window.onload = () => { window.print(); window.onafterprint = () => window.close(); }<\/script>
                </body>
                </html>
            `);
            w.document.close();
        },
        closeInvoiceModal() {
            this.showInvoiceModal = false;
            this.currentInvoice = null;
            this.invoiceItem = null;
            this.invoiceTotal = 0;
            this.invoiceAdvance = 0;
            this.invoiceRemaining = 0;
            this.invoiceDeliveryFee = 0;
        },
        
        // === HELPERS ===
        getStatusLabel(status) {
            const labels = {
                'en_cours': 'En cours',
                'prête': 'Prête',
                'livree': 'Livrée',
                'annulee': 'Annulée'
            };
            return labels[status] || status;
        },
        formatDate(d) {
            if (!d) return '';
            return new Date(d).toLocaleDateString('fr-FR');
        },
        showToast(message, type) {
            this.toast = { show: true, message, type };
            setTimeout(() => this.toast.show = false, 3000);
        }
    }
};
</script>

<style scoped>
.header-actions {
    display: flex;
    gap: 1rem;
    margin-bottom: 1.5rem;
    flex-wrap: wrap;
}

.search-input {
    flex: 1;
    min-width: 200px;
    padding: 0.7rem 1rem;
    border: 2px solid #eee;
    border-radius: 10px;
    font-size: 0.9rem;
}

.search-input:focus {
    outline: none;
    border-color: #e91e63;
}

.customers-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 1rem;
}

.customer-card {
    background: white;
    padding: 1.25rem;
    border-radius: 16px;
    text-align: center;
    box-shadow: 0 2px 10px rgba(0,0,0,0.05);
    transition: all 0.3s;
}

.customer-card:hover {
    transform: translateY(-3px);
    box-shadow: 0 8px 25px rgba(233, 30, 99, 0.15);
}

.avatar {
    font-size: 3rem;
    color: #e91e63;
    margin-bottom: 0.5rem;
}

.customer-card h3 {
    font-size: 1rem;
    color: #333;
    margin-bottom: 0.5rem;
}

.phone {
    font-size: 0.85rem;
    color: #666;
    margin-bottom: 0.75rem;
}

.stats {
    display: flex;
    justify-content: center;
    flex-wrap: wrap;
    gap: 0.4rem;
    margin-bottom: 0.75rem;
}

.badge {
    background: #fff0f3;
    color: #e91e63;
    padding: 0.25rem 0.6rem;
    border-radius: 20px;
    font-size: 0.7rem;
}

.badge.gold {
    background: #fff8e1;
    color: #f57c00;
}

.last-order {
    font-size: 0.75rem;
    color: #999;
    margin-bottom: 0.75rem;
}

.btn-history {
    background: linear-gradient(135deg, #e91e63, #c2185b);
    color: white;
    border: none;
    padding: 0.6rem 1.2rem;
    border-radius: 10px;
    cursor: pointer;
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
}

.empty {
    grid-column: 1 / -1;
    text-align: center;
    padding: 3rem;
    color: #999;
}

.empty i { font-size: 3rem; margin-bottom: 1rem; }

/* Modal */
.modal {
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    padding: 1rem;
}

.modal-content {
    background: white;
    border-radius: 20px;
    padding: 1.5rem;
    width: 100%;
    max-width: 550px;
    max-height: 90vh;
    overflow-y: auto;
}

.modal-content.large { max-width: 700px; }

.modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1rem;
}

.close-btn {
    background: none;
    border: none;
    font-size: 1.8rem;
    cursor: pointer;
    color: #999;
}

.summary {
    display: flex;
    justify-content: space-around;
    padding: 1rem;
    background: #fff0f3;
    border-radius: 12px;
    margin-bottom: 1rem;
    flex-wrap: wrap;
    gap: 1rem;
}

.summary div { text-align: center; }
.summary span { display: block; font-size: 0.75rem; color: #999; }
.summary strong { color: #e91e63; font-size: 1.1rem; }

.orders-list {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
}

.order-item {
    padding: 0.85rem;
    background: #f8f9fa;
    border-radius: 10px;
}

.order-header {
    display: flex;
    justify-content: space-between;
    margin-bottom: 0.5rem;
}

.order-details {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    font-size: 0.8rem;
    color: #666;
    margin-bottom: 0.5rem;
}

.order-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.5rem;
    padding-top: 0.5rem;
    border-top: 1px dashed #ddd;
}

.payment-info {
    display: flex;
    gap: 1rem;
    flex-wrap: wrap;
    font-size: 0.8rem;
}

.paid { color: #2e7d32; }
.remaining { color: #e65100; }
.paid-total { color: #2e7d32; font-weight: 500; }

.btn-invoice {
    background: linear-gradient(135deg, #48bb78, #38a169);
    color: white;
    border: none;
    padding: 0.5rem 1rem;
    border-radius: 8px;
    cursor: pointer;
    font-size: 0.8rem;
    display: flex;
    align-items: center;
    gap: 0.3rem;
    font-weight: 500;
}

.btn-invoice:hover {
    transform: scale(1.05);
    box-shadow: 0 3px 10px rgba(72, 187, 120, 0.3);
}

.status {
    padding: 0.2rem 0.6rem;
    border-radius: 20px;
    font-size: 0.7rem;
    font-weight: 500;
}

.status.en_cours { background: #fff3cd; color: #856404; }
.status.prête { background: #d4edda; color: #155724; }
.status.livree { background: #d1ecf1; color: #0c5460; }
.status.annulee { background: #f8d7da; color: #721c24; }

.empty-orders {
    text-align: center;
    padding: 2rem;
    color: #999;
}

/* Delivery modal */
.delivery-info {
    background: #f8f9fa;
    padding: 0.75rem;
    border-radius: 10px;
    margin-bottom: 1rem;
    font-size: 0.9rem;
}

.delivery-info p { margin: 0.25rem 0; }

.form-group {
    margin-bottom: 1rem;
}

.form-group label {
    display: block;
    margin-bottom: 0.4rem;
    font-size: 0.85rem;
    color: #666;
}

.form-group input {
    width: 100%;
    padding: 0.75rem;
    border: 2px solid #eee;
    border-radius: 10px;
    font-size: 1rem;
}

.form-actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.75rem;
    margin-top: 1rem;
}

.btn-primary {
    background: linear-gradient(135deg, #e91e63, #c2185b);
    color: white;
    border: none;
    padding: 0.7rem 1.4rem;
    border-radius: 12px;
    cursor: pointer;
    font-weight: 500;
}

.btn-secondary {
    background: #e2e8f0;
    color: #333;
    border: none;
    padding: 0.7rem 1.4rem;
    border-radius: 12px;
    cursor: pointer;
}

/* FACTURE */
.invoice-modal {
    max-width: 600px !important;
    padding: 0 !important;
}

.invoice-scroll {
    max-height: 70vh;
    overflow-y: auto;
}

.invoice-container {
    padding: 25px;
    font-family: 'Segoe UI', sans-serif;
    color: #000;
    background: white;
}

.invoice-header { text-align: center; }
.invoice-header h1 {
    font-size: 28px;
    letter-spacing: 2px;
    font-weight: 600;
}
.invoice-header p {
    font-size: 13px;
    color: #555;
    margin-top: 4px;
}
.header-line {
    border: none;
    border-top: 2px solid #000;
    margin: 10px 0;
}

.invoice-meta {
    display: flex;
    justify-content: space-between;
    padding: 10px 0;
    border-bottom: 1px solid #ddd;
    font-size: 13px;
}
.meta-label {
    display: block;
    font-size: 10px;
    color: #777;
    font-weight: bold;
    text-transform: uppercase;
}
.meta-value { font-weight: 500; }

.invoice-client {
    padding: 15px 0;
    border-bottom: 1px solid #ddd;
    display: flex;
    gap: 15px;
}
.client-label { font-weight: bold; min-width: 100px; }
.client-name { font-weight: bold; font-size: 15px; }
.client-phone { font-size: 13px; color: #555; }

.section {
    padding: 12px 0;
    border-bottom: 1px solid #ddd;
}
.section-label {
    font-size: 11px;
    font-weight: bold;
    color: #777;
    text-transform: uppercase;
    margin-bottom: 6px;
}
.section-row {
    display: flex;
    justify-content: space-between;
    font-size: 14px;
    padding: 3px 0;
}
.green-row { color: #2e7d32; }
.orange-row { color: #e65100; }
.paid-row { color: #2e7d32; font-weight: bold; }

.total-section {
    display: flex;
    justify-content: space-between;
    padding: 15px 0;
    font-size: 18px;
    font-weight: bold;
    border-bottom: 2px solid #000;
    margin-bottom: 15px;
}

.company-info {
    padding: 12px 0;
    font-size: 12px;
    color: #555;
    line-height: 1.6;
    border-top: 1px solid #ddd;
}
.company-title {
    font-weight: bold;
    font-size: 11px;
    color: #777;
    margin-bottom: 6px;
}

.invoice-footer {
    text-align: center;
    padding-top: 15px;
}
.thanks {
    font-size: 14px;
    font-weight: bold;
    margin-bottom: 6px;
}
.brand { font-size: 12px; color: #555; }
.qr-container {
    margin: 10px auto;
    width: 120px;
}
.ref {
    font-size: 10px;
    color: #999;
    margin-top: 8px;
}

.invoice-actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.5rem;
    padding: 1rem 1.5rem;
    background: white;
    border-top: 1px solid #eee;
    flex-shrink: 0;
}

.btn-pdf {
    background: #dc3545;
    color: white;
    border: none;
    padding: 0.5rem 1rem;
    border-radius: 8px;
    cursor: pointer;
    font-size: 0.85rem;
    display: flex;
    align-items: center;
    gap: 0.4rem;
}

.btn-print {
    background: linear-gradient(135deg, #e91e63, #c2185b);
    color: white;
    border: none;
    padding: 0.5rem 1rem;
    border-radius: 8px;
    cursor: pointer;
    font-size: 0.85rem;
    display: flex;
    align-items: center;
    gap: 0.4rem;
}

.toast {
    position: fixed;
    bottom: 1.5rem;
    right: 1.5rem;
    padding: 0.85rem 1.25rem;
    border-radius: 12px;
    color: white;
    z-index: 3000;
}
.toast.success { background: #48bb78; }
.toast.error { background: #f56565; }

@media (max-width: 768px) {
    .invoice-modal { max-width: 95% !important; }
    .order-footer { flex-direction: column; align-items: stretch; }
    .payment-info { justify-content: center; }
}
</style>
-->

<template>
    <div class="customers-manager">
        <div class="header-actions">
            <input v-model="searchTerm" type="text" placeholder="Rechercher..." class="search-input">
        </div>

        <div class="customers-grid">
            <div v-for="customer in filteredCustomers" :key="customer.key" class="customer-card">
                <div class="avatar">
                    <i class="fas fa-user-circle"></i>
                </div>
                <h3>{{ customer.name || 'Anonyme' }}</h3>
                <p class="phone"><i class="fas fa-phone"></i> {{ customer.phone || 'Non renseigné' }}</p>
                <div class="stats">
                    <span class="badge"><i class="fas fa-box"></i> {{ customer.total_orders }} commandes</span>
                    <span class="badge gold"><i class="fas fa-coins"></i> {{ Number(customer.total_spent).toLocaleString() }} CFA</span>
                </div>
                <p class="last-order" v-if="customer.last_order_date">
                    Dernière commande: {{ formatDate(customer.last_order_date) }}
                </p>
                <button class="btn-history" @click="viewHistory(customer)">
                    <i class="fas fa-history"></i> Historique
                </button>
            </div>
            
            <div v-if="filteredCustomers.length === 0" class="empty">
                <i class="fas fa-users"></i>
                <p>Aucun client</p>
            </div>
        </div>

        <!-- Modal Historique avec bouton Facture -->
        <div v-if="showHistoryModal" class="modal" @click.self="showHistoryModal = false">
            <div class="modal-content large">
                <div class="modal-header">
                    <h2>Historique - {{ selectedCustomer?.name }}</h2>
                    <button @click="showHistoryModal = false" class="close-btn">&times;</button>
                </div>
                <div class="summary">
                    <!-- ✅ Cohérent avec la carte : mêmes valeurs -->
                    <div><span>Commandes</span><strong>{{ selectedCustomer?.total_orders || 0 }}</strong></div>
                    <div><span>Total dépensé</span><strong>{{ Number(selectedCustomer?.total_spent || 0).toLocaleString() }} CFA</strong></div>
                </div>
                <div class="orders-list">
                    <div v-for="o in customerOrders" :key="o.id" class="order-item">
                        <div class="order-header">
                            <strong>#{{ o.order_number }}</strong>
                            <span :class="'status ' + o.status">{{ getStatusLabel(o.status) }}</span>
                        </div>
                        <div class="order-details">
                            <span><i class="fas fa-cake"></i> {{ o.product_name }}</span>
                            <span><i class="fas fa-coins"></i> {{ Number(o.price).toLocaleString() }} CFA</span>
                            <span><i class="fas fa-truck"></i> {{ o.delivery_type === 'livraison' ? 'Livraison' : 'Retrait' }}</span>
                            <span><i class="fas fa-calendar"></i> {{ formatDate(o.created_at) }}</span>
                        </div>
                        <div class="order-footer">
                            <div class="payment-info">
                                <span class="paid">
                                    Avance: <strong>{{ Number(o.advance_payment).toLocaleString() }} CFA</strong>
                                </span>
                                <span class="remaining" v-if="o.remaining_payment > 0">
                                    Reste: <strong>{{ Number(o.remaining_payment).toLocaleString() }} CFA</strong>
                                </span>
                                <span class="paid-total" v-else>
                                    <i class="fas fa-check-circle"></i> Payé
                                </span>
                            </div>
                            <button class="btn-invoice" @click="openDeliveryModal(o)">
                                <i class="fas fa-file-invoice"></i> Facture
                            </button>
                        </div>
                    </div>
                    <div v-if="customerOrders.length === 0" class="empty-orders">Aucune commande</div>
                </div>
            </div>
        </div>

        <!-- Modal saisie frais livraison -->
        <div v-if="showDeliveryModal" class="modal" @click.self="showDeliveryModal = false">
            <div class="modal-content">
                <div class="modal-header">
                    <h2>🚚 Frais de livraison</h2>
                    <button @click="showDeliveryModal = false" class="close-btn">&times;</button>
                </div>
                <div class="delivery-info">
                    <p><strong>Produit:</strong> {{ tempOrder?.product_name }}</p>
                    <p><strong>Client:</strong> {{ selectedCustomer?.name }}</p>
                    <p><strong>Montant produit:</strong> {{ Number(tempOrder?.price).toLocaleString() }} CFA</p>
                </div>
                <div class="form-group">
                    <label>Frais de livraison (CFA)</label>
                    <input v-model.number="tempDeliveryFee" type="number" step="500" min="0">
                </div>
                <div class="form-actions">
                    <button class="btn-secondary" @click="showDeliveryModal = false">Annuler</button>
                    <button class="btn-primary" @click="confirmInvoice">Générer la facture</button>
                </div>
            </div>
        </div>

        <!-- 🧾 MODAL FACTURE -->
        <div v-if="showInvoiceModal" class="modal" @click.self="closeInvoiceModal">
            <div class="modal-content invoice-modal">
                <div class="modal-header">
                    <h2>🧾 Facture</h2>
                    <button @click="closeInvoiceModal" class="close-btn">&times;</button>
                </div>
                
                <div class="invoice-scroll">
                    <div class="invoice-container" ref="invoiceContainer">
                        <div class="invoice-header">
                            <h1>ARIGATO</h1>
                            <p>le pâtissier de l'amour</p>
                            <hr class="header-line">
                        </div>
                        
                        <div class="invoice-meta">
                            <div>
                                <span class="meta-label">FACTURE N°</span>
                                <span class="meta-value">{{ currentInvoice?.order_number }}</span>
                            </div>
                            <div>
                                <span class="meta-label">Date</span>
                                <span class="meta-value">{{ invoiceDate }}</span>
                            </div>
                        </div>
                        
                        <div class="invoice-client">
                            <div class="client-label">Facturé à :</div>
                            <div>
                                <div class="client-name">{{ selectedCustomer?.name || 'Client' }}</div>
                                <div class="client-phone">📞 {{ selectedCustomer?.phone || '-' }}</div>
                            </div>
                        </div>
                        
                        <div class="section">
                            <div class="section-label">PRODUIT COMMANDÉ</div>
                            <div class="section-row">
                                <span>{{ invoiceItem?.name }}</span>
                                <span>{{ Number(invoiceItem?.total).toLocaleString() }} FCFA</span>
                            </div>
                        </div>
                        
                        <div class="section">
                            <div class="section-label">MODE DE LIVRAISON</div>
                            <div class="section-row">
                                <span>{{ invoiceDeliveryType }}</span>
                                <span>{{ invoiceDeliveryFee === 0 ? 'GRATUIT' : Number(invoiceDeliveryFee).toLocaleString() + ' FCFA' }}</span>
                            </div>
                        </div>
                        
                        <div class="section payment-section">
                            <div class="section-label">PAIEMENT</div>
                            <div class="section-row">
                                <span>Prix total</span>
                                <strong>{{ Number(invoiceTotal).toLocaleString() }} FCFA</strong>
                            </div>
                            <div class="section-row green-row">
                                <span>Avance versée</span>
                                <strong>{{ Number(invoiceAdvance).toLocaleString() }} FCFA</strong>
                            </div>
                            <div class="section-row orange-row" v-if="invoiceRemaining > 0">
                                <span>Reste à payer</span>
                                <strong>{{ Number(invoiceRemaining).toLocaleString() }} FCFA</strong>
                            </div>
                            <div class="section-row paid-row" v-else>
                                <span><i class="fas fa-check-circle"></i> Commande soldée</span>
                                <strong>PAYÉ</strong>
                            </div>
                        </div>
                        
                        <div class="total-section">
                            <span>TOTAL À PAYER</span>
                            <strong>{{ Number(invoiceTotal).toLocaleString() }} FCFA</strong>
                        </div>
                        
                        <div class="company-info">
                            <div class="company-title">INFORMATIONS ENTREPRISE</div>
                            <div>📞 61 32 87 47 / 07 36 37 26</div>
                            <div>📍 Ouaga - BF</div>
                            <div>IFU : 0001234567890</div>
                            <div>RCCM : BF OUA 2026 B 12345</div>
                            <div>✉️ contact@arigato.bf</div>
                        </div>
                        
                        <div class="invoice-footer">
                            <div class="thanks">Merci de votre confiance ! 🥰</div>
                            <div class="brand">ARIGATO - le pâtissier de l'amour</div>
                            <div class="qr-container">
                                <canvas ref="qrCanvas" width="120" height="120"></canvas>
                            </div>
                            <div class="ref">
                                FAC-2026-{{ String(currentInvoice?.order_number || '0000').padStart(4, '0') }}
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="invoice-actions">
                    <button class="btn-pdf" @click="generatePDF">
                        <i class="fas fa-file-pdf"></i> PDF
                    </button>
                    <button class="btn-print" @click="printInvoice">
                        <i class="fas fa-print"></i> Imprimer
                    </button>
                    <button class="btn-secondary" @click="closeInvoiceModal">Fermer</button>
                </div>
            </div>
        </div>

        <div v-if="toast.show" class="toast" :class="toast.type">{{ toast.message }}</div>
    </div>
</template>

<script>
import api from '../services/api';
import html2pdf from 'html2pdf.js';
import QRCode from 'qrcode';

export default {
    name: 'CustomersManager',
    data() {
        return {
            customers: [],
            orders: [],
            searchTerm: '',
            selectedCustomer: null,
            customerOrders: [],
            showHistoryModal: false,
            
            // Facture
            showDeliveryModal: false,
            showInvoiceModal: false,
            tempOrder: null,
            tempDeliveryFee: 0,
            currentInvoice: null,
            invoiceItem: null,
            invoiceTotal: 0,
            invoiceAdvance: 0,
            invoiceRemaining: 0,
            invoiceDeliveryFee: 0,
            invoiceDeliveryType: 'Retrait en boutique',
            invoiceDate: '',
            
            toast: { show: false, message: '', type: 'success' }
        };
    },
    computed: {
        // ✅ SOURCE UNIQUE DE VÉRITÉ : on regroupe les commandes
        //    Règle : même nom (insensible casse) + même téléphone → même client
        groupedCustomers() {
            const map = new Map();
            
            this.orders.forEach(o => {
                // On exclut les commandes annulées partout (cohérence carte ↔ historique)
                if (o.status === 'annulee') return;
                
                const rawName = (o.customer_name || '').trim();
                const rawPhone = (o.customer_phone || '').trim();
                
                // Ignorer les commandes sans aucun identifiant
                if (!rawName && !rawPhone) return;
                
                // 🔑 Clé de regroupement : nom normalisé + téléphone
                //    Deux commandes sont dans le même groupe SSI elles ont
                //    le même nom ET le même numéro.
                const key = `${rawName.toLowerCase()}|${rawPhone}`;
                
                if (!map.has(key)) {
                    map.set(key, {
                        key,
                        name: rawName || 'Anonyme',
                        phone: rawPhone || null,
                        total_orders: 0,
                        total_spent: 0,
                        last_order_date: null,
                        orders: []       // 👈 on garde les commandes pour l'historique
                    });
                }
                
                const c = map.get(key);
                c.orders.push(o);
                c.total_orders += 1;
                c.total_spent += parseFloat(o.price || 0);
                
                const d = new Date(o.created_at || o.delivery_datetime);
                if (!c.last_order_date || d > new Date(c.last_order_date)) {
                    c.last_order_date = o.created_at || o.delivery_datetime;
                }
            });
            
            // Tri par date de dernière commande (plus récent en premier)
            return Array.from(map.values()).sort((a, b) =>
                new Date(b.last_order_date || 0) - new Date(a.last_order_date || 0)
            );
        },
        
        // ✅ Filtre de recherche appliqué sur les groupes
        filteredCustomers() {
            const list = this.groupedCustomers;
            if (!this.searchTerm) return list;
            const t = this.searchTerm.toLowerCase();
            return list.filter(c =>
                c.name?.toLowerCase().includes(t) ||
                c.phone?.includes(t)
            );
        }
    },
    async mounted() {
        await this.loadOrders();
        // On garde le chargement /customers pour compatibilité mais il n'est plus utilisé pour l'affichage
        await this.loadCustomers();
    },
    methods: {
        async loadCustomers() {
            try {
                const res = await api.get('/customers');
                this.customers = res.data;
            } catch (e) {
                console.warn('Chargement clients (API) échoué, on utilise uniquement les commandes:', e.message);
                this.customers = [];
            }
        },
        async loadOrders() {
            const res = await api.get('/orders');
            this.orders = res.data;
        },
        
        // ✅ HISTORIQUE : on réutilise exactement le même groupe que la carte
        viewHistory(customer) {
            this.selectedCustomer = customer;
            // Trie par date décroissante (plus récent en premier)
            this.customerOrders = [...customer.orders].sort(
                (a, b) => new Date(b.created_at) - new Date(a.created_at)
            );
            this.showHistoryModal = true;
        },
        
        // === FACTURE ===
        openDeliveryModal(order) {
            if (order.delivery_type === 'retrait' || order.delivery_type === 'sur_place') {
                this.generateInvoice(order, 0);
            } else {
                this.tempOrder = order;
                this.tempDeliveryFee = 0;
                this.showDeliveryModal = true;
            }
        },
        confirmInvoice() {
            if (this.tempOrder) {
                this.generateInvoice(this.tempOrder, this.tempDeliveryFee);
                this.showDeliveryModal = false;
            }
        },
        generateInvoice(order, deliveryFee) {
            this.currentInvoice = order;
            this.invoiceItem = {
                name: order.product_name,
                total: parseFloat(order.price || 0)
            };
            this.invoiceDeliveryFee = deliveryFee;
            this.invoiceTotal = parseFloat(order.price || 0) + deliveryFee;
            this.invoiceAdvance = parseFloat(order.advance_payment || 0);
            this.invoiceRemaining = this.invoiceTotal - this.invoiceAdvance;
            this.invoiceDeliveryType = order.delivery_type === 'livraison'
                ? 'Livraison à domicile'
                : 'Retrait en boutique';
            this.invoiceDate = this.formatDate(order.delivery_datetime || order.created_at);
            
            this.showInvoiceModal = true;
            
            this.$nextTick(() => {
                setTimeout(() => this.generateQRCode(), 100);
            });
        },
        async generateQRCode() {
            try {
                const canvas = this.$refs.qrCanvas;
                if (!canvas) return;
                const phone = '61 32 87 47 / 07 36 37 26';
                await QRCode.toCanvas(canvas, phone, { width: 120, margin: 1 });
            } catch (err) {
                console.error('Erreur QR code:', err);
            }
        },
        async generatePDF() {
            try {
                const element = this.$refs.invoiceContainer;
                await html2pdf().set({
                    margin: 0.3,
                    filename: `ARIGATO_Facture_${this.currentInvoice?.order_number}.pdf`,
                    image: { type: 'jpeg', quality: 0.98 },
                    html2canvas: { scale: 2, useCORS: true },
                    jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' }
                }).from(element).save();
                this.showToast('PDF généré', 'success');
            } catch (error) {
                this.showToast('Erreur génération PDF', 'error');
            }
        },
        printInvoice() {
            const content = this.$refs.invoiceContainer.innerHTML;
            const w = window.open('', '_blank');
            w.document.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>ARIGATO - Facture</title>
                    <style>
                        body { font-family: 'Segoe UI', sans-serif; padding: 20px; background: #f5f5f5; }
                        .invoice-container { max-width: 550px; margin: 0 auto; background: white; padding: 25px; border: 1px solid #ccc; }
                        .invoice-header { text-align: center; }
                        .invoice-header h1 { font-size: 28px; letter-spacing: 2px; }
                        .header-line { border-top: 2px solid #000; margin: 8px 0; }
                        .invoice-meta { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #ddd; font-size: 13px; }
                        .meta-label { font-weight: bold; display: block; font-size: 10px; color: #777; }
                        .invoice-client { padding: 15px 0; border-bottom: 1px solid #ddd; display: flex; gap: 15px; }
                        .client-label { font-weight: bold; min-width: 100px; }
                        .client-name { font-weight: bold; font-size: 15px; }
                        .section { padding: 12px 0; border-bottom: 1px solid #ddd; }
                        .section-label { font-size: 11px; font-weight: bold; color: #777; text-transform: uppercase; margin-bottom: 6px; }
                        .section-row { display: flex; justify-content: space-between; font-size: 14px; padding: 3px 0; }
                        .green-row { color: #2e7d32; }
                        .orange-row { color: #e65100; }
                        .paid-row { color: #2e7d32; font-weight: bold; }
                        .total-section { display: flex; justify-content: space-between; padding: 15px 0; font-size: 18px; font-weight: bold; border-bottom: 2px solid #000; margin-bottom: 15px; }
                        .company-info { padding: 12px 0; font-size: 12px; color: #555; line-height: 1.6; border-top: 1px solid #ddd; }
                        .company-title { font-weight: bold; font-size: 11px; color: #777; margin-bottom: 6px; }
                        .invoice-footer { text-align: center; padding-top: 15px; }
                        .thanks { font-size: 14px; font-weight: bold; margin-bottom: 6px; }
                        .brand { font-size: 12px; color: #555; }
                        .qr-container { margin: 10px auto; width: 120px; }
                        .ref { font-size: 10px; color: #999; margin-top: 8px; }
                        @media print { body { background: white; padding: 0; } }
                    </style>
                </head>
                <body>
                    <div class="invoice-container">${content}</div>
                    <script>window.onload = () => { window.print(); window.onafterprint = () => window.close(); }<\/script>
                </body>
                </html>
            `);
            w.document.close();
        },
        closeInvoiceModal() {
            this.showInvoiceModal = false;
            this.currentInvoice = null;
            this.invoiceItem = null;
            this.invoiceTotal = 0;
            this.invoiceAdvance = 0;
            this.invoiceRemaining = 0;
            this.invoiceDeliveryFee = 0;
        },
        
        // === HELPERS ===
        getStatusLabel(status) {
            const labels = {
                'en_cours': 'En cours',
                'prête': 'Prête',
                'livree': 'Livrée',
                'annulee': 'Annulée'
            };
            return labels[status] || status;
        },
        formatDate(d) {
            if (!d) return '';
            return new Date(d).toLocaleDateString('fr-FR');
        },
        showToast(message, type) {
            this.toast = { show: true, message, type };
            setTimeout(() => this.toast.show = false, 3000);
        }
    }
};
</script>

<style scoped>
.header-actions {
    display: flex;
    gap: 1rem;
    margin-bottom: 1.5rem;
    flex-wrap: wrap;
}

.search-input {
    flex: 1;
    min-width: 200px;
    padding: 0.7rem 1rem;
    border: 2px solid #eee;
    border-radius: 10px;
    font-size: 0.9rem;
}

.search-input:focus {
    outline: none;
    border-color: #e91e63;
}

.customers-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 1rem;
}

.customer-card {
    background: white;
    padding: 1.25rem;
    border-radius: 16px;
    text-align: center;
    box-shadow: 0 2px 10px rgba(0,0,0,0.05);
    transition: all 0.3s;
}

.customer-card:hover {
    transform: translateY(-3px);
    box-shadow: 0 8px 25px rgba(233, 30, 99, 0.15);
}

.avatar {
    font-size: 3rem;
    color: #e91e63;
    margin-bottom: 0.5rem;
}

.customer-card h3 {
    font-size: 1rem;
    color: #333;
    margin-bottom: 0.5rem;
}

.phone {
    font-size: 0.85rem;
    color: #666;
    margin-bottom: 0.75rem;
}

.stats {
    display: flex;
    justify-content: center;
    flex-wrap: wrap;
    gap: 0.4rem;
    margin-bottom: 0.75rem;
}

.badge {
    background: #fff0f3;
    color: #e91e63;
    padding: 0.25rem 0.6rem;
    border-radius: 20px;
    font-size: 0.7rem;
}

.badge.gold {
    background: #fff8e1;
    color: #f57c00;
}

.last-order {
    font-size: 0.75rem;
    color: #999;
    margin-bottom: 0.75rem;
}

.btn-history {
    background: linear-gradient(135deg, #e91e63, #c2185b);
    color: white;
    border: none;
    padding: 0.6rem 1.2rem;
    border-radius: 10px;
    cursor: pointer;
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
}

.empty {
    grid-column: 1 / -1;
    text-align: center;
    padding: 3rem;
    color: #999;
}

.empty i { font-size: 3rem; margin-bottom: 1rem; }

/* Modal */
.modal {
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    padding: 1rem;
}

.modal-content {
    background: white;
    border-radius: 20px;
    padding: 1.5rem;
    width: 100%;
    max-width: 550px;
    max-height: 90vh;
    overflow-y: auto;
}

.modal-content.large { max-width: 700px; }

.modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1rem;
}

.close-btn {
    background: none;
    border: none;
    font-size: 1.8rem;
    cursor: pointer;
    color: #999;
}

.summary {
    display: flex;
    justify-content: space-around;
    padding: 1rem;
    background: #fff0f3;
    border-radius: 12px;
    margin-bottom: 1rem;
    flex-wrap: wrap;
    gap: 1rem;
}

.summary div { text-align: center; }
.summary span { display: block; font-size: 0.75rem; color: #999; }
.summary strong { color: #e91e63; font-size: 1.1rem; }

.orders-list {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
}

.order-item {
    padding: 0.85rem;
    background: #f8f9fa;
    border-radius: 10px;
}

.order-header {
    display: flex;
    justify-content: space-between;
    margin-bottom: 0.5rem;
}

.order-details {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    font-size: 0.8rem;
    color: #666;
    margin-bottom: 0.5rem;
}

.order-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.5rem;
    padding-top: 0.5rem;
    border-top: 1px dashed #ddd;
}

.payment-info {
    display: flex;
    gap: 1rem;
    flex-wrap: wrap;
    font-size: 0.8rem;
}

.paid { color: #2e7d32; }
.remaining { color: #e65100; }
.paid-total { color: #2e7d32; font-weight: 500; }

.btn-invoice {
    background: linear-gradient(135deg, #48bb78, #38a169);
    color: white;
    border: none;
    padding: 0.5rem 1rem;
    border-radius: 8px;
    cursor: pointer;
    font-size: 0.8rem;
    display: flex;
    align-items: center;
    gap: 0.3rem;
    font-weight: 500;
}

.btn-invoice:hover {
    transform: scale(1.05);
    box-shadow: 0 3px 10px rgba(72, 187, 120, 0.3);
}

.status {
    padding: 0.2rem 0.6rem;
    border-radius: 20px;
    font-size: 0.7rem;
    font-weight: 500;
}

.status.en_cours { background: #fff3cd; color: #856404; }
.status.prête { background: #d4edda; color: #155724; }
.status.livree { background: #d1ecf1; color: #0c5460; }
.status.annulee { background: #f8d7da; color: #721c24; }

.empty-orders {
    text-align: center;
    padding: 2rem;
    color: #999;
}

/* Delivery modal */
.delivery-info {
    background: #f8f9fa;
    padding: 0.75rem;
    border-radius: 10px;
    margin-bottom: 1rem;
    font-size: 0.9rem;
}

.delivery-info p { margin: 0.25rem 0; }

.form-group {
    margin-bottom: 1rem;
}

.form-group label {
    display: block;
    margin-bottom: 0.4rem;
    font-size: 0.85rem;
    color: #666;
}

.form-group input {
    width: 100%;
    padding: 0.75rem;
    border: 2px solid #eee;
    border-radius: 10px;
    font-size: 1rem;
}

.form-actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.75rem;
    margin-top: 1rem;
}

.btn-primary {
    background: linear-gradient(135deg, #e91e63, #c2185b);
    color: white;
    border: none;
    padding: 0.7rem 1.4rem;
    border-radius: 12px;
    cursor: pointer;
    font-weight: 500;
}

.btn-secondary {
    background: #e2e8f0;
    color: #333;
    border: none;
    padding: 0.7rem 1.4rem;
    border-radius: 12px;
    cursor: pointer;
}

/* FACTURE */
.invoice-modal {
    max-width: 600px !important;
    padding: 0 !important;
}

.invoice-scroll {
    max-height: 70vh;
    overflow-y: auto;
}

.invoice-container {
    padding: 25px;
    font-family: 'Segoe UI', sans-serif;
    color: #000;
    background: white;
}

.invoice-header { text-align: center; }
.invoice-header h1 {
    font-size: 28px;
    letter-spacing: 2px;
    font-weight: 600;
}
.invoice-header p {
    font-size: 13px;
    color: #555;
    margin-top: 4px;
}
.header-line {
    border: none;
    border-top: 2px solid #000;
    margin: 10px 0;
}

.invoice-meta {
    display: flex;
    justify-content: space-between;
    padding: 10px 0;
    border-bottom: 1px solid #ddd;
    font-size: 13px;
}
.meta-label {
    display: block;
    font-size: 10px;
    color: #777;
    font-weight: bold;
    text-transform: uppercase;
}
.meta-value { font-weight: 500; }

.invoice-client {
    padding: 15px 0;
    border-bottom: 1px solid #ddd;
    display: flex;
    gap: 15px;
}
.client-label { font-weight: bold; min-width: 100px; }
.client-name { font-weight: bold; font-size: 15px; }
.client-phone { font-size: 13px; color: #555; }

.section {
    padding: 12px 0;
    border-bottom: 1px solid #ddd;
}
.section-label {
    font-size: 11px;
    font-weight: bold;
    color: #777;
    text-transform: uppercase;
    margin-bottom: 6px;
}
.section-row {
    display: flex;
    justify-content: space-between;
    font-size: 14px;
    padding: 3px 0;
}
.green-row { color: #2e7d32; }
.orange-row { color: #e65100; }
.paid-row { color: #2e7d32; font-weight: bold; }

.total-section {
    display: flex;
    justify-content: space-between;
    padding: 15px 0;
    font-size: 18px;
    font-weight: bold;
    border-bottom: 2px solid #000;
    margin-bottom: 15px;
}

.company-info {
    padding: 12px 0;
    font-size: 12px;
    color: #555;
    line-height: 1.6;
    border-top: 1px solid #ddd;
}
.company-title {
    font-weight: bold;
    font-size: 11px;
    color: #777;
    margin-bottom: 6px;
}

.invoice-footer {
    text-align: center;
    padding-top: 15px;
}
.thanks {
    font-size: 14px;
    font-weight: bold;
    margin-bottom: 6px;
}
.brand { font-size: 12px; color: #555; }
.qr-container {
    margin: 10px auto;
    width: 120px;
}
.ref {
    font-size: 10px;
    color: #999;
    margin-top: 8px;
}

.invoice-actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.5rem;
    padding: 1rem 1.5rem;
    background: white;
    border-top: 1px solid #eee;
    flex-shrink: 0;
}

.btn-pdf {
    background: #dc3545;
    color: white;
    border: none;
    padding: 0.5rem 1rem;
    border-radius: 8px;
    cursor: pointer;
    font-size: 0.85rem;
    display: flex;
    align-items: center;
    gap: 0.4rem;
}

.btn-print {
    background: linear-gradient(135deg, #e91e63, #c2185b);
    color: white;
    border: none;
    padding: 0.5rem 1rem;
    border-radius: 8px;
    cursor: pointer;
    font-size: 0.85rem;
    display: flex;
    align-items: center;
    gap: 0.4rem;
}

.toast {
    position: fixed;
    bottom: 1.5rem;
    right: 1.5rem;
    padding: 0.85rem 1.25rem;
    border-radius: 12px;
    color: white;
    z-index: 3000;
}
.toast.success { background: #48bb78; }
.toast.error { background: #f56565; }

@media (max-width: 768px) {
    .invoice-modal { max-width: 95% !important; }
    .order-footer { flex-direction: column; align-items: stretch; }
    .payment-info { justify-content: center; }
}
</style>