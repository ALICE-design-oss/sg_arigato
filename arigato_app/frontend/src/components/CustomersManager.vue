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
                    <button class="btn-primary" @click="confirmInvoice">Générer la Facture</button>
                </div>
            </div>
        </div>

        <!-- 🧾 MODAL TICKET (Format Imprimante Thermique) -->
        <div v-if="showInvoiceModal" class="modal" @click.self="closeInvoiceModal">
            <div class="modal-content invoice-modal">
                <div class="modal-header">
                    <h2>🧾 Facture</h2>
                    <button @click="closeInvoiceModal" class="close-btn">&times;</button>
                </div>
                
                <div class="invoice-scroll">
                    <div class="invoice-container" ref="invoiceContainer">
                        <div class="invoice-header">
                            <!-- ✅ Utilisation du chemin absolu depuis le dossier public -->
                            <img src="/logo-arigato.jpeg" alt="ARIGATO - le pâtissier de l'amour" class="logo-ticket">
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
                            <div class="client-label">Client :</div>
                            <div>
                                <div class="client-name">{{ selectedCustomer?.name || 'Client' }}</div>
                                <div class="client-phone">📞 {{ selectedCustomer?.phone || '-' }}</div>
                            </div>
                        </div>
                        
                        <div class="section">
                            <div class="section-label">PRODUIT</div>
                            <div class="section-row">
                                <span>{{ invoiceItem?.name }}</span>
                                <span>{{ Number(invoiceItem?.total).toLocaleString() }} F</span>
                            </div>
                        </div>
                        
                        <div class="section">
                            <div class="section-label">LIVRAISON</div>
                            <div class="section-row">
                                <span>{{ invoiceDeliveryType }}</span>
                                <span>{{ invoiceDeliveryFee === 0 ? 'GRATUIT' : Number(invoiceDeliveryFee).toLocaleString() + ' F' }}</span>
                            </div>
                        </div>
                        
                        <div class="section payment-section">
                            <div class="section-label">PAIEMENT</div>
                            <div class="section-row">
                                <span>Prix total</span>
                                <strong>{{ Number(invoiceTotal).toLocaleString() }} F</strong>
                            </div>
                            <div class="section-row green-row">
                                <span>Avance versée</span>
                                <strong>{{ Number(invoiceAdvance).toLocaleString() }} F</strong>
                            </div>
                            <div class="section-row orange-row" v-if="invoiceRemaining > 0">
                                <span>Reste à payer</span>
                                <strong>{{ Number(invoiceRemaining).toLocaleString() }} F</strong>
                            </div>
                            <div class="section-row paid-row" v-else>
                                <span><i class="fas fa-check-circle"></i> Soldée</span>
                                <strong>PAYÉ</strong>
                            </div>
                        </div>
                        
                        <div class="total-section">
                            <span>TOTAL À PAYER</span>
                            <strong>{{ Number(invoiceTotal).toLocaleString() }} F</strong>
                        </div>
                        
                        <div class="invoice-footer">
                            <div class="thanks">Merci de votre confiance ! </div>
                            <div class="brand">ARIGATO</div>
                            <div class="qr-container">
                                <canvas ref="qrCanvas" width="80" height="80"></canvas>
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
        groupedCustomers() {
            const map = new Map();
            this.orders.forEach(o => {
                if (o.status === 'annulee') return;
                const rawName = (o.customer_name || '').trim();
                const rawPhone = (o.customer_phone || '').trim();
                if (!rawName && !rawPhone) return;
                const key = `${rawName.toLowerCase()}|${rawPhone}`;
                
                if (!map.has(key)) {
                    map.set(key, {
                        key,
                        name: rawName || 'Anonyme',
                        phone: rawPhone || null,
                        total_orders: 0,
                        total_spent: 0,
                        last_order_date: null,
                        orders: []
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
            
            return Array.from(map.values()).sort((a, b) =>
                new Date(b.last_order_date || 0) - new Date(a.last_order_date || 0)
            );
        },
        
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
        
        viewHistory(customer) {
            this.selectedCustomer = customer;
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
            
            this.invoiceDeliveryFee = parseFloat(deliveryFee || 0);
            this.invoiceTotal = parseFloat(order.price || 0) + this.invoiceDeliveryFee;
            this.invoiceAdvance = parseFloat(order.advance_payment || 0);
            this.invoiceRemaining = Math.max(0, this.invoiceTotal - this.invoiceAdvance);
            
            this.invoiceDeliveryType = order.delivery_type === 'livraison'
                ? 'Livraison'
                : 'Retrait';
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
                await QRCode.toCanvas(canvas, phone, { width: 80, margin: 1 });
            } catch (err) {
                console.error('Erreur QR code:', err);
            }
        },
        async generatePDF() {
            try {
                const element = this.$refs.invoiceContainer;
                await html2pdf().set({
                    margin: 0,
                    filename: `ARIGATO_Facture_${this.currentInvoice?.order_number}.pdf`,
                    image: { type: 'jpeg', quality: 0.98 },
                    html2canvas: { scale: 3, useCORS: true },
                    jsPDF: { unit: 'mm', format: [80, 200], orientation: 'portrait' }
                }).from(element).save();
                this.showToast('Facture généré', 'success');
            } catch (error) {
                this.showToast('Erreur génération PDF', 'error');
            }
        },
        printInvoice() {
            let content = this.$refs.invoiceContainer.innerHTML;
            
            // ✅ Sécurité pour l'impression : on remplace le chemin relatif par un chemin absolu
            // pour que l'image s'affiche correctement dans la nouvelle fenêtre d'impression.
            const absoluteLogoPath = window.location.origin + '/logo-arigato.jpeg';
            content = content.replace('src="/logo-arigato.jpeg"', `src="${absoluteLogoPath}"`);

            const w = window.open('', '_blank');
            w.document.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>ARIGATO - Facture</title>
                    <style>
                        @page { size: 80mm auto; margin: 0; }
                        body { 
                            font-family: 'Courier New', Courier, monospace; 
                            padding: 0; 
                            margin: 0; 
                            background: white; 
                            color: #000;
                        }
                        .invoice-container { 
                            width: 80mm; 
                            max-width: 100%;
                            margin: 0 auto; 
                            padding: 10px; 
                            box-sizing: border-box;
                            font-size: 12px;
                        }
                        .invoice-header { text-align: center; }
                        /* ✅ CSS pour le logo dans l'impression */
                        .invoice-header .logo-ticket { 
                            max-width: 70%; 
                            max-height: 80px; 
                            object-fit: contain; 
                            margin: 0 auto 5px auto; 
                            display: block; 
                        }
                        .header-line { border-top: 1px dashed #000; margin: 8px 0; }
                        .invoice-meta { display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px dashed #000; font-size: 11px; }
                        .meta-label { font-weight: bold; display: block; font-size: 9px; }
                        .invoice-client { padding: 8px 0; border-bottom: 1px dashed #000; }
                        .client-label { font-weight: bold; margin-bottom: 2px; }
                        .client-name { font-weight: bold; font-size: 13px; }
                        .client-phone { font-size: 11px; }
                        .section { padding: 8px 0; border-bottom: 1px dashed #000; }
                        .section-label { font-size: 10px; font-weight: bold; text-transform: uppercase; margin-bottom: 4px; }
                        .section-row { display: flex; justify-content: space-between; font-size: 12px; padding: 2px 0; }
                        .total-section { display: flex; justify-content: space-between; padding: 8px 0; font-size: 14px; font-weight: bold; border-bottom: 1px dashed #000; margin-bottom: 8px; }
                        .invoice-footer { text-align: center; padding-top: 10px; }
                        .thanks { font-size: 12px; font-weight: bold; margin-bottom: 4px; }
                        .brand { font-size: 10px; }
                        .qr-container { margin: 8px auto; width: 80px; }
                        .qr-container canvas { width: 80px !important; height: 80px !important; }
                        .ref { font-size: 9px; margin-top: 5px; }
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

/* FACTURE / TICKET STYLE */
.invoice-modal {
    max-width: 380px !important;
    padding: 0 !important;
}

.invoice-scroll {
    max-height: 70vh;
    overflow-y: auto;
    background: #f5f5f5;
    padding: 15px 0;
}

.invoice-container {
    width: 300px;
    margin: 0 auto;
    padding: 15px;
    font-family: 'Courier New', Courier, monospace;
    color: #000;
    background: white;
    box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    font-size: 12px;
}

.invoice-header { text-align: center; }

/* ✅ CSS pour le logo dans l'interface */
.invoice-header .logo-ticket {
    max-width: 70%; /* Réduit la largeur à 70% du ticket */
    max-height: 80px; /* Limite la hauteur */
    object-fit: contain; /* Garde les proportions */
    margin: 0 auto 5px auto; /* Centre l'image */
    display: block;
}

.header-line {
    border: none;
    border-top: 1px dashed #000;
    margin: 8px 0;
}

.invoice-meta {
    display: flex;
    justify-content: space-between;
    padding: 5px 0;
    border-bottom: 1px dashed #000;
    font-size: 11px;
}
.meta-label {
    display: block;
    font-size: 9px;
    color: #000;
    font-weight: bold;
    text-transform: uppercase;
}
.meta-value { font-weight: 500; }

.invoice-client {
    padding: 8px 0;
    border-bottom: 1px dashed #000;
}
.client-label { font-weight: bold; margin-bottom: 2px; }
.client-name { font-weight: bold; font-size: 13px; }
.client-phone { font-size: 11px; }

.section {
    padding: 8px 0;
    border-bottom: 1px dashed #000;
}
.section-label {
    font-size: 10px;
    font-weight: bold;
    color: #000;
    text-transform: uppercase;
    margin-bottom: 4px;
}
.section-row {
    display: flex;
    justify-content: space-between;
    font-size: 12px;
    padding: 2px 0;
}
.green-row { color: #000; }
.orange-row { color: #000; }
.paid-row { color: #000; font-weight: bold; }

.total-section {
    display: flex;
    justify-content: space-between;
    padding: 8px 0;
    font-size: 14px;
    font-weight: bold;
    border-bottom: 1px dashed #000;
    margin-bottom: 8px;
}

.invoice-footer {
    text-align: center;
    padding-top: 10px;
}
.thanks {
    font-size: 12px;
    font-weight: bold;
    margin-bottom: 4px;
}
.brand { font-size: 10px; color: #000; }
.qr-container {
    margin: 8px auto;
    width: 80px;
}
.qr-container canvas {
    width: 80px !important;
    height: 80px !important;
}
.ref {
    font-size: 9px;
    color: #000;
    margin-top: 5px;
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