
<!--
<template>
    <div class="orders-manager">
        <div class="header-actions">
            <div class="filters">
                <input v-model="searchTerm" type="text" placeholder="Rechercher..." class="search-input">
                <select v-model="statusFilter" class="filter-select">
                    <option value="">Tous les statuts</option>
                    <option value="en_cours">En cours</option>
                    <option value="prête">Prête</option>
                    <option value="livree">Livrée</option>
                    <option value="annulee">Annulée</option>
                </select>
            </div>
            <button class="btn-primary" @click="openCreateModal">
                <i class="fas fa-plus"></i> Nouvelle commande
            </button>
        </div>

        <div class="quick-stats">
            <div class="qs"><span>Total</span><strong>{{ stats.total_orders || 0 }}</strong></div>
            <div class="qs"><span>En cours</span><strong class="orange">{{ stats.en_cours || 0 }}</strong></div>
            <div class="qs"><span>Prêtes</span><strong class="green">{{ stats.prete || 0 }}</strong></div>
            <div class="qs"><span>Livrées</span><strong class="blue">{{ stats.livree || 0 }}</strong></div>
            <div class="qs"><span>Annulées</span><strong class="red">{{ stats.annulee || 0 }}</strong></div>
            <div class="qs"><span>CA total</span><strong>{{ Number(stats.total_revenue || 0).toLocaleString() }} CFA</strong></div>
            <div class="qs"><span>Encaissé</span><strong class="green">{{ Number(stats.total_encaisse || 0).toLocaleString() }} CFA</strong></div>
            <div class="qs"><span>Restant</span><strong class="orange">{{ Number(stats.total_restant || 0).toLocaleString() }} CFA</strong></div>
        </div>

        <div class="table-wrapper">
            <table class="orders-table">
                <thead>
                    <tr>
                        <th>N°</th>
                        <th>Client</th>
                        <th>Produit</th>
                        <th>Qté</th>
                        <th>Prix unit.</th>
                        <th>Total</th>
                        <th>Avance</th>
                        <th>Reste</th>
                        <th>Statut</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="order in filteredOrders" :key="order.id">
                        <td><strong>{{ order.order_number }}</strong></td>
                        <td>
                            <a href="#" @click.prevent="showDetails(order)" class="client-link">
                                <i class="fas fa-user"></i>
                                {{ order.customer_name || 'Anonyme' }}
                            </a>
                            <small>{{ order.customer_phone || '-' }}</small>
                        </td>
                        <td>{{ order.product_name }}</td>
                        <td class="center">{{ order.quantity }}</td>
                        <td class="right">{{ Number(order.unit_price).toLocaleString() }}</td>
                        <td class="right bold">{{ Number(order.price).toLocaleString() }}</td>
                        <td class="right green">{{ Number(order.advance_payment).toLocaleString() }}</td>
                        <td class="right orange">{{ Number(order.remaining_payment).toLocaleString() }}</td>
                        <td>
                            <select :class="'status ' + order.status" v-model="order.status" @change="updateStatus(order)">
                                <option value="en_cours">En cours</option>
                                <option value="prête">Prête</option>
                                <option value="livree">Livrée</option>
                                <option value="annulee">Annulée</option>
                            </select>
                        </td>
                        <td class="actions">
                            <button @click="editOrder(order)" class="icon-btn edit">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button @click="deleteOrder(order)" class="icon-btn delete">
                                <i class="fas fa-trash"></i>
                            </button>
                        </td>
                    </tr>
                    <tr v-if="filteredOrders.length === 0">
                        <td colspan="10" class="empty">
                            <i class="fas fa-inbox"></i>
                            <p>Aucune commande</p>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>

       
        <div v-if="showModal" class="modal" @click.self="closeModal">
            <div class="modal-content large">
                <div class="modal-header">
                    <h2>{{ isEditing ? 'Modifier' : 'Nouvelle' }} commande</h2>
                    <button @click="closeModal" class="close-btn">&times;</button>
                </div>
                
                <form @submit.prevent="saveOrder">
                    <div class="form-row">
                        <div class="form-group">
                            <label>Nom client</label>
                            <input v-model="formData.customer_name" type="text">
                        </div>
                        <div class="form-group">
                            <label>Téléphone (8 chiffres — optionnel)</label>
                            <input 
                                v-model="formData.customer_phone" 
                                type="tel" 
                                maxlength="8"
                                inputmode="numeric"
                                pattern="[0-9]*"
                                placeholder=""
                                @input="onPhoneInput"
                            >
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>Produit</label>
                            <select v-model="formData.product_id" @change="onProductChange" required>
                                <option value="">-- Choisir --</option>
                                <option v-for="p in products" :key="p.id" :value="p.id">
                                    {{ p.name }} (Stock: {{ p.stock }})
                                </option>
                            </select>
                            <small v-if="selectedProduct" class="hint">
                                Stock disponible: {{ selectedProduct.stock }}
                            </small>
                        </div>
                        <div class="form-group">
                            <label>Quantité</label>
                            <div class="qty-control">
                                <button type="button" @click="qty--" :disabled="qty <= 1">-</button>
                                <span>{{ qty }}</span>
                                <button type="button" @click="qty++">+</button>
                            </div>
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>Prix unitaire (CFA)</label>
                            <input v-model.number="formData.unit_price" type="number" step="500" @input="calcTotal">
                        </div>
                        <div class="form-group">
                            <label>Prix total</label>
                            <input :value="totalPrice.toLocaleString() + ' CFA'" disabled class="total-display">
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>Avance (CFA)</label>
                            <input v-model.number="formData.advance_payment" type="number" step="500" @input="calcRemaining">
                        </div>
                        <div class="form-group">
                            <label>Reste à payer</label>
                            <input :value="remaining.toLocaleString() + ' CFA'" disabled class="reste-display">
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>Type de livraison</label>
                            <select v-model="formData.delivery_type">
                                <option value="sur_place">Retrait en boutique</option>
                                <option value="livraison">Livraison à domicile</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Date et heure</label>
                            <input v-model="formData.delivery_datetime" type="datetime-local" required>
                        </div>
                    </div>
                    
                    <div class="form-group" v-if="formData.delivery_type === 'livraison'">
                        <label>Adresse de livraison</label>
                        <input v-model="formData.delivery_address" type="text">
                    </div>
                    
                    <div class="form-group">
                        <label>Message personnalisé</label>
                        <textarea v-model="formData.customization_message" rows="2"></textarea>
                    </div>
                    
                    <div class="form-group">
                        <label>Image de design (JPG, PNG max 5 Mo)</label>
                        <input type="file" accept="image/*" @change="onFileChange" ref="fileInput">
                        <div v-if="imagePreview" class="image-preview">
                            <img :src="imagePreview" alt="Design">
                            <button type="button" @click="removeImage" class="remove-img">×</button>
                        </div>
                    </div>
                    
                    <div class="form-actions">
                        <button type="button" class="btn-secondary" @click="closeModal">Annuler</button>
                        <button type="submit" class="btn-primary">
                            <i class="fas fa-save"></i> Enregistrer
                        </button>
                    </div>
                </form>
            </div>
        </div>

        
        <div v-if="showDetailModal" class="modal" @click.self="showDetailModal = false">
            <div class="modal-content">
                <div class="modal-header">
                    <h2><i class="fas fa-user-circle"></i> Détails commande</h2>
                    <button @click="showDetailModal = false" class="close-btn">&times;</button>
                </div>
                <div v-if="selectedOrder" class="details">
                    <div class="detail-row"><strong>Client:</strong> {{ selectedOrder.customer_name }}</div>
                    <div class="detail-row"><strong>Téléphone:</strong> {{ selectedOrder.customer_phone || '-' }}</div>
                    <div class="detail-row"><strong>Produit:</strong> {{ selectedOrder.product_name }}</div>
                    <div class="detail-row"><strong>Quantité:</strong> {{ selectedOrder.quantity }}</div>
                    <div class="detail-row"><strong>Prix unitaire:</strong> {{ Number(selectedOrder.unit_price).toLocaleString() }} CFA</div>
                    <div class="detail-row"><strong>Prix total:</strong> {{ Number(selectedOrder.price).toLocaleString() }} CFA</div>
                    <div class="detail-row green"><strong>Avance:</strong> {{ Number(selectedOrder.advance_payment).toLocaleString() }} CFA</div>
                    <div class="detail-row orange"><strong>Reste à payer:</strong> {{ Number(selectedOrder.remaining_payment).toLocaleString() }} CFA</div>
                    <div class="detail-row"><strong>Statut:</strong> {{ selectedOrder.status }}</div>

                    
                    <div class="detail-row delivery-highlight">
                        <strong><i class="fas fa-calendar-alt"></i> Date et heure de livraison:</strong>
                        {{ formatDateTime(selectedOrder.delivery_datetime) }}
                    </div>

                    <div class="detail-row">
                        <strong>Type de livraison:</strong>
                        {{ selectedOrder.delivery_type === 'livraison' ? 'Livraison à domicile' : 'Retrait en boutique' }}
                    </div>

                    <div class="detail-row" v-if="selectedOrder.delivery_address">
                        <strong>Adresse:</strong> {{ selectedOrder.delivery_address }}
                    </div>
                    <div class="detail-row" v-if="selectedOrder.customization_message">
                        <strong>Message:</strong> {{ selectedOrder.customization_message }}
                    </div>
                    <div v-if="selectedOrder.design_image_path" class="detail-image">
                        <strong>Design:</strong>
                        <img :src="selectedOrder.design_image_path" alt="Design">
                    </div>
                </div>
            </div>
        </div>

        <div v-if="toast.show" class="toast" :class="toast.type">{{ toast.message }}</div>
    </div>
</template>

<script>
import api from '../services/api';
import eventBus from '../services/eventBus';

export default {
    name: 'OrdersManager',
    data() {
        return {
            orders: [],
            products: [],
            stats: {},
            searchTerm: '',
            statusFilter: '',
            showModal: false,
            showDetailModal: false,
            selectedOrder: null,
            isEditing: false,
            editingId: null,
            qty: 1,
            selectedProduct: null,
            imageFile: null,
            imagePreview: null,
            unsubscribe: null,
            formData: {
                customer_name: '',
                customer_phone: '',
                product_id: '',
                product_name: '',
                customization_message: '',
                unit_price: 0,
                price: 0,
                advance_payment: 0,
                delivery_datetime: '',
                delivery_type: 'sur_place',
                delivery_address: '',
                status: 'en_cours'
            },
            toast: { show: false, message: '', type: 'success' }
        };
    },
    computed: {
        filteredOrders() {
            let list = [...this.orders];
            if (this.searchTerm) {
                const t = this.searchTerm.toLowerCase();
                list = list.filter(o =>
                    o.customer_name?.toLowerCase().includes(t) ||
                    o.customer_phone?.includes(t) ||
                    o.order_number?.includes(t)
                );
            }
            if (this.statusFilter) {
                list = list.filter(o => o.status === this.statusFilter);
            }
            return list;
        },
        totalPrice() {
            return (this.formData.unit_price || 0) * this.qty;
        },
        remaining() {
            return this.totalPrice - (this.formData.advance_payment || 0);
        }
    },
    async mounted() {
        await this.loadOrders();
        await this.loadProducts();
        await this.loadStats();

        // ⚡ Écouter les modifications venant d'autres composants (urgences, etc.)
        this.unsubscribe = eventBus.on('orders-changed', async () => {
            console.log('🔄 OrdersManager: rechargement suite à un changement externe...');
            await this.loadOrders();
            await this.loadProducts();
            await this.loadStats();
        });
    },
    beforeUnmount() {
        if (this.unsubscribe) this.unsubscribe();
    },
    methods: {
        async loadOrders() {
            const res = await api.get('/orders');
            this.orders = res.data;
        },
        async loadProducts() {
            const res = await api.get('/products');
            this.products = res.data;
        },
        async loadStats() {
            const res = await api.get('/orders/stats');
            this.stats = res.data;
        },
        openCreateModal() {
            this.isEditing = false;
            this.editingId = null;
            this.qty = 1;
            this.selectedProduct = null;
            this.imageFile = null;
            this.imagePreview = null;
            
            const now = new Date();
            now.setHours(now.getHours() + 2);
            
            this.formData = {
                customer_name: '',
                customer_phone: '',
                product_id: '',
                product_name: '',
                customization_message: '',
                unit_price: 0,
                price: 0,
                advance_payment: 0,
                delivery_datetime: now.toISOString().slice(0, 16),
                delivery_type: 'sur_place',
                delivery_address: '',
                status: 'en_cours'
            };
            this.showModal = true;
        },
        onProductChange() {
            const p = this.products.find(x => x.id == this.formData.product_id);
            this.selectedProduct = p;
            if (p) {
                this.formData.product_name = p.name;
                this.formData.unit_price = p.price;
                this.calcTotal();
            }
        },
        calcTotal() {
            this.formData.price = this.totalPrice;
            this.calcRemaining();
        },
        calcRemaining() {
            // Le reste est calculé automatiquement via computed
        },
        onFileChange(e) {
            const file = e.target.files[0];
            if (!file) return;
            if (file.size > 5 * 1024 * 1024) {
                this.showToast('Image trop volumineuse (max 5 Mo)', 'error');
                return;
            }
            this.imageFile = file;
            const reader = new FileReader();
            reader.onload = ev => this.imagePreview = ev.target.result;
            reader.readAsDataURL(file);
        },
        removeImage() {
            this.imageFile = null;
            this.imagePreview = null;
            if (this.$refs.fileInput) this.$refs.fileInput.value = '';
        },
        async saveOrder() {
            try {
                if (this.formData.advance_payment > this.totalPrice) {
                    this.showToast('Avance supérieure au total', 'error');
                    return;
                }
                
                const fd = new FormData();
                fd.append('customer_name', this.formData.customer_name);
                fd.append('customer_phone', this.formData.customer_phone);
                fd.append('product_id', this.formData.product_id);
                fd.append('product_name', this.formData.product_name);
                fd.append('customization_message', this.formData.customization_message);
                fd.append('unit_price', this.formData.unit_price);
                fd.append('quantity', this.qty);
                fd.append('price', this.totalPrice);
                fd.append('advance_payment', this.formData.advance_payment || 0);
                fd.append('delivery_datetime', this.formData.delivery_datetime);
                fd.append('delivery_type', this.formData.delivery_type);
                fd.append('delivery_address', this.formData.delivery_address);
                fd.append('status', this.formData.status);
                
                if (this.imageFile) {
                    fd.append('design_image', this.imageFile);
                }
                
                if (this.isEditing) {
                    await api.put(`/orders/${this.editingId}`, {
                        ...this.formData,
                        quantity: this.qty,
                        price: this.totalPrice,
                        remaining_payment: this.remaining
                    });
                    this.showToast('Commande modifiée', 'success');
                } else {
                    await api.post('/orders', fd, {
                        headers: { 'Content-Type': 'multipart/form-data' }
                    });
                    this.showToast('Commande créée', 'success');
                }
                
                await this.loadOrders();
                await this.loadProducts();
                await this.loadStats();
                
                eventBus.emit('orders-changed');
                
                this.closeModal();
            } catch (error) {
                this.showToast(error.response?.data?.error || 'Erreur', 'error');
            }
        },
        editOrder(order) {
            this.isEditing = true;
            this.editingId = order.id;
            this.qty = order.quantity || 1;
            this.selectedProduct = this.products.find(p => p.id === order.product_id);
            this.imagePreview = order.design_image_path || null;
            this.imageFile = null;
            this.formData = { ...order };
            this.showModal = true;
        },
        async updateStatus(order) {
            try {
                await api.put(`/orders/${order.id}`, order);
                await this.loadOrders();
                await this.loadProducts();
                await this.loadStats();
                
                eventBus.emit('orders-changed');
                
                this.showToast('Statut mis à jour', 'success');
            } catch (error) {
                this.showToast('Erreur', 'error');
                await this.loadOrders();
            }
        },
        async deleteOrder(order) {
            if (!confirm(`Supprimer la commande ${order.order_number} ?`)) return;
            try {
                await api.delete(`/orders/${order.id}`);
                await this.loadOrders();
                await this.loadProducts();
                await this.loadStats();
                
                eventBus.emit('orders-changed');
                
                this.showToast('Commande supprimée', 'success');
            } catch (error) {
                this.showToast('Erreur', 'error');
            }
        },
        showDetails(order) {
            this.selectedOrder = order;
            this.showDetailModal = true;
        },
        closeModal() {
            this.showModal = false;
            this.imagePreview = null;
            this.imageFile = null;
        },
        // ✅ NOUVELLE MÉTHODE : Formate proprement la date et l'heure
        formatDateTime(datetime) {
            if (!datetime) return 'Non renseignée';
            try {
                const d = new Date(datetime);
                if (isNaN(d.getTime())) return datetime;
                return d.toLocaleString('fr-FR', {
                    weekday: 'long',
                    day: '2-digit',
                    month: 'long',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                });
            } catch {
                return datetime;
            }
        },
        showToast(message, type) {
            this.toast = { show: true, message, type };
            setTimeout(() => this.toast.show = false, 3000);
        }
    }
};
</script>

<style scoped>
.orders-manager { animation: fadeIn 0.3s; }
@keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }

.header-actions {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1.5rem;
    gap: 1rem;
    flex-wrap: wrap;
}

.filters {
    display: flex;
    gap: 0.75rem;
    flex: 1;
    min-width: 250px;
}

.search-input, .filter-select {
    padding: 0.65rem 1rem;
    border: 2px solid #eee;
    border-radius: 10px;
    font-size: 0.9rem;
    flex: 1;
}

.search-input:focus, .filter-select:focus {
    outline: none;
    border-color: #e91e63;
}

.btn-primary {
    background: linear-gradient(135deg, #e91e63, #c2185b);
    color: white;
    border: none;
    padding: 0.7rem 1.4rem;
    border-radius: 12px;
    cursor: pointer;
    font-weight: 500;
    display: flex;
    align-items: center;
    gap: 0.5rem;
}

.btn-secondary {
    background: #e2e8f0;
    color: #333;
    border: none;
    padding: 0.7rem 1.4rem;
    border-radius: 12px;
    cursor: pointer;
}

.quick-stats {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    margin-bottom: 1.5rem;
}

.qs {
    background: white;
    padding: 0.65rem 1rem;
    border-radius: 10px;
    box-shadow: 0 1px 4px rgba(0,0,0,0.08);
    font-size: 0.85rem;
    display: flex;
    gap: 0.5rem;
    align-items: baseline;
}

.qs span { color: #999; }
.qs strong { color: #333; }
.qs .orange { color: #ed8936; }
.qs .green { color: #48bb78; }
.qs .blue { color: #4299e1; }
.qs .red { color: #f56565; }

.table-wrapper {
    background: white;
    border-radius: 16px;
    overflow-x: auto;
    box-shadow: 0 2px 10px rgba(0,0,0,0.05);
}

.orders-table {
    width: 100%;
    border-collapse: collapse;
    min-width: 900px;
}

.orders-table th, .orders-table td {
    padding: 0.85rem 1rem;
    text-align: left;
    border-bottom: 1px solid #f0f0f0;
    font-size: 0.85rem;
}

.orders-table th {
    background: #f8f9fa;
    font-weight: 600;
    color: #666;
}

.center { text-align: center; }
.right { text-align: right; }
.bold { font-weight: bold; }
.green { color: #48bb78; }
.orange { color: #ed8936; }

.client-link {
    color: #e91e63;
    text-decoration: none;
    font-weight: 500;
    display: flex;
    align-items: center;
    gap: 0.4rem;
}

.client-link:hover { text-decoration: underline; }

.orders-table small {
    display: block;
    color: #999;
    font-size: 0.7rem;
    margin-top: 0.2rem;
}

.status {
    padding: 0.35rem 0.7rem;
    border: none;
    border-radius: 20px;
    font-size: 0.75rem;
    cursor: pointer;
    font-weight: 500;
}

.status.en_cours { background: #fff3cd; color: #856404; }
.status.prête { background: #d4edda; color: #155724; }
.status.livree { background: #d1ecf1; color: #0c5460; }
.status.annulee { background: #f8d7da; color: #721c24; }

.actions { display: flex; gap: 0.35rem; }

.icon-btn {
    background: none;
    border: none;
    padding: 0.4rem 0.6rem;
    border-radius: 8px;
    cursor: pointer;
    font-size: 0.9rem;
}

.icon-btn.edit { color: #4299e1; background: #ebf8ff; }
.icon-btn.edit:hover { background: #4299e1; color: white; }
.icon-btn.delete { color: #f56565; background: #fff5f5; }
.icon-btn.delete:hover { background: #f56565; color: white; }

.empty {
    text-align: center;
    padding: 3rem;
    color: #999;
}

.empty i { font-size: 2.5rem; margin-bottom: 0.5rem; }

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
    overflow-y: auto;
}

.modal-content {
    background: white;
    border-radius: 20px;
    width: 100%;
    max-width: 500px;
    padding: 1.5rem;
    max-height: 90vh;
    overflow-y: auto;
}

.modal-content.large { max-width: 650px; }

.modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1.5rem;
}

.modal-header h2 { font-size: 1.2rem; color: #333; }

.close-btn {
    background: none;
    border: none;
    font-size: 1.8rem;
    cursor: pointer;
    color: #999;
}

.form-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
    margin-bottom: 1rem;
}

.form-group { margin-bottom: 1rem; }

.form-group label {
    display: block;
    margin-bottom: 0.4rem;
    font-size: 0.8rem;
    color: #666;
    font-weight: 500;
}

.form-group input, .form-group select, .form-group textarea {
    width: 100%;
    padding: 0.7rem;
    border: 2px solid #eee;
    border-radius: 10px;
    font-size: 0.9rem;
}

.form-group input:focus, .form-group select:focus, .form-group textarea:focus {
    outline: none;
    border-color: #e91e63;
}

.form-group input:disabled { background: #f8f9fa; }

.hint { font-size: 0.75rem; color: #999; margin-top: 0.25rem; display: block; }

.qty-control {
    display: flex;
    align-items: center;
    gap: 0.75rem;
}

.qty-control button {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: #f0f0f0;
    border: none;
    cursor: pointer;
    font-size: 1.1rem;
    font-weight: bold;
}

.qty-control button:hover:not(:disabled) {
    background: #e91e63;
    color: white;
}

.qty-control span {
    font-size: 1.2rem;
    font-weight: bold;
    min-width: 40px;
    text-align: center;
}

.total-display {
    background: #fff0f3 !important;
    color: #e91e63 !important;
    font-weight: bold;
}

.reste-display {
    background: #fff3cd !important;
    color: #856404 !important;
    font-weight: bold;
}

.image-preview {
    position: relative;
    margin-top: 0.75rem;
    max-width: 200px;
}

.image-preview img {
    width: 100%;
    border-radius: 10px;
    border: 2px solid #eee;
}

.remove-img {
    position: absolute;
    top: -8px;
    right: -8px;
    width: 25px;
    height: 25px;
    border-radius: 50%;
    background: #f56565;
    color: white;
    border: none;
    cursor: pointer;
    font-size: 1rem;
}

.form-actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.75rem;
    margin-top: 1.5rem;
}

.details {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
}

.detail-row {
    padding: 0.65rem;
    background: #f8f9fa;
    border-radius: 8px;
    font-size: 0.9rem;
}

.detail-row.green { background: #d4edda; color: #155724; }
.detail-row.orange { background: #fff3cd; color: #856404; }

/* ✅ Style mis en avant pour la date de livraison */
.detail-row.delivery-highlight {
    background: linear-gradient(135deg, #e0f2ff, #d4ecff);
    color: #0c5460;
    border-left: 4px solid #4299e1;
    font-weight: 500;
}

.detail-row.delivery-highlight i {
    color: #4299e1;
    margin-right: 0.25rem;
}

.detail-image {
    padding: 0.65rem;
    background: #f8f9fa;
    border-radius: 8px;
}

.detail-image img {
    width: 100%;
    max-width: 300px;
    margin-top: 0.5rem;
    border-radius: 10px;
}

.toast {
    position: fixed;
    bottom: 1.5rem;
    right: 1.5rem;
    padding: 0.85rem 1.25rem;
    border-radius: 12px;
    color: white;
    z-index: 2000;
}

.toast.success { background: #48bb78; }
.toast.error { background: #f56565; }

@media (max-width: 768px) {
    .form-row { grid-template-columns: 1fr; }
    .header-actions { flex-direction: column; align-items: stretch; }
    .filters { flex-direction: column; }
}
</style>
-->

<template>
    <div class="orders-manager">
        <div class="header-actions">
            <div class="filters">
                <input v-model="searchTerm" type="text" placeholder="Rechercher..." class="search-input">
                <select v-model="statusFilter" class="filter-select">
                    <option value="">Tous les statuts</option>
                    <option value="en_cours">En cours</option>
                    <option value="prête">Prête</option>
                    <option value="livree">Livrée</option>
                    <option value="annulee">Annulée</option>
                </select>
            </div>
            <button class="btn-primary" @click="openCreateModal">
                <i class="fas fa-plus"></i> Nouvelle commande
            </button>
        </div>

        <div class="quick-stats">
            <div class="qs"><span>Total</span><strong>{{ stats.total_orders || 0 }}</strong></div>
            <div class="qs"><span>En cours</span><strong class="orange">{{ stats.en_cours || 0 }}</strong></div>
            <div class="qs"><span>Prêtes</span><strong class="green">{{ stats.prete || 0 }}</strong></div>
            <div class="qs"><span>Livrées</span><strong class="blue">{{ stats.livree || 0 }}</strong></div>
            <div class="qs"><span>Annulées</span><strong class="red">{{ stats.annulee || 0 }}</strong></div>
            <div class="qs"><span>CA total</span><strong>{{ Number(stats.total_revenue || 0).toLocaleString() }} CFA</strong></div>
            <div class="qs"><span>Encaissé</span><strong class="green">{{ Number(stats.total_encaisse || 0).toLocaleString() }} CFA</strong></div>
            <div class="qs"><span>Restant</span><strong class="orange">{{ Number(stats.total_restant || 0).toLocaleString() }} CFA</strong></div>
        </div>

        <div class="table-wrapper">
            <table class="orders-table">
                <thead>
                    <tr>
                        <th>N°</th>
                        <th>Client</th>
                        <th>Produit</th>
                        <th>Qté</th>
                        <th>Prix unit.</th>
                        <th>Total</th>
                        <th>Avance</th>
                        <th>Reste</th>
                        <th>Statut</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="order in filteredOrders" :key="order.id">
                        <td><strong>{{ order.order_number }}</strong></td>
                        <td>
                            <a href="#" @click.prevent="showDetails(order)" class="client-link">
                                <i class="fas fa-user"></i>
                                {{ order.customer_name || 'Anonyme' }}
                            </a>
                            <small>{{ order.customer_phone || '-' }}</small>
                        </td>
                        <td>{{ order.product_name }}</td>
                        <td class="center">{{ order.quantity }}</td>
                        <td class="right">{{ Number(order.unit_price).toLocaleString() }}</td>
                        <td class="right bold">{{ Number(order.price).toLocaleString() }}</td>
                        <td class="right green">{{ Number(order.advance_payment).toLocaleString() }}</td>
                        <td class="right orange">{{ Number(order.remaining_payment).toLocaleString() }}</td>
                        <td>
                            <select :class="'status ' + order.status" v-model="order.status" @change="updateStatus(order)">
                                <option value="en_cours">En cours</option>
                                <option value="prête">Prête</option>
                                <option value="livree">Livrée</option>
                                <option value="annulee">Annulée</option>
                            </select>
                        </td>
                        <td class="actions">
                            <button @click="editOrder(order)" class="icon-btn edit" title="Modifier">
                                <i class="fas fa-edit"></i>
                            </button>
                            <!-- 🔒 Suppression réservée au Chef Pâtissier -->
                            <button 
                                v-if="isChef"
                                @click="deleteOrder(order)" 
                                class="icon-btn delete" 
                                title="Supprimer"
                            >
                                <i class="fas fa-trash"></i>
                            </button>
                        </td>
                    </tr>
                    <tr v-if="filteredOrders.length === 0">
                        <td colspan="10" class="empty">
                            <i class="fas fa-inbox"></i>
                            <p>Aucune commande</p>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>

        <!-- Modal Création/Modification -->
        <div v-if="showModal" class="modal" @click.self="closeModal">
            <div class="modal-content large">
                <div class="modal-header">
                    <h2>{{ isEditing ? 'Modifier' : 'Nouvelle' }} commande</h2>
                    <button @click="closeModal" class="close-btn">&times;</button>
                </div>
                
                <form @submit.prevent="saveOrder">
                    <div class="form-row">
                        <div class="form-group">
                            <label>Nom client</label>
                            <input v-model="formData.customer_name" type="text">
                        </div>
                        <div class="form-group">
                            <label>Téléphone (8 chiffres — optionnel)</label>
                            <input 
                                v-model="formData.customer_phone" 
                                type="tel" 
                                maxlength="8"
                                inputmode="numeric"
                                pattern="[0-9]*"
                                placeholder=""
                                @input="onPhoneInput"
                            >
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>Produit</label>
                            <select v-model="formData.product_id" @change="onProductChange" required>
                                <option value="">-- Choisir --</option>
                                <option v-for="p in products" :key="p.id" :value="p.id">
                                    {{ p.name }} (Stock: {{ p.stock }})
                                </option>
                            </select>
                            <small v-if="selectedProduct" class="hint">
                                Stock disponible: {{ selectedProduct.stock }}
                            </small>
                        </div>
                        <div class="form-group">
                            <label>Quantité</label>
                            <div class="qty-control">
                                <button type="button" @click="qty--" :disabled="qty <= 1">-</button>
                                <span>{{ qty }}</span>
                                <button type="button" @click="qty++">+</button>
                            </div>
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>Prix unitaire (CFA)</label>
                            <input v-model.number="formData.unit_price" type="number" step="500" @input="calcTotal">
                        </div>
                        <div class="form-group">
                            <label>Prix total</label>
                            <input :value="totalPrice.toLocaleString() + ' CFA'" disabled class="total-display">
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>Avance (CFA)</label>
                            <input v-model.number="formData.advance_payment" type="number" step="500" @input="calcRemaining">
                        </div>
                        <div class="form-group">
                            <label>Reste à payer</label>
                            <input :value="remaining.toLocaleString() + ' CFA'" disabled class="reste-display">
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>Type de livraison</label>
                            <select v-model="formData.delivery_type">
                                <option value="sur_place">Retrait en boutique</option>
                                <option value="livraison">Livraison à domicile</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Date et heure</label>
                            <input v-model="formData.delivery_datetime" type="datetime-local" required>
                        </div>
                    </div>
                    
                    <div class="form-group" v-if="formData.delivery_type === 'livraison'">
                        <label>Adresse de livraison</label>
                        <input v-model="formData.delivery_address" type="text">
                    </div>
                    
                    <div class="form-group">
                        <label>Message personnalisé</label>
                        <textarea v-model="formData.customization_message" rows="2"></textarea>
                    </div>
                    
                    <div class="form-group">
                        <label>Image de design (JPG, PNG max 5 Mo)</label>
                        <input type="file" accept="image/*" @change="onFileChange" ref="fileInput">
                        <div v-if="imagePreview" class="image-preview">
                            <img :src="imagePreview" alt="Design">
                            <button type="button" @click="removeImage" class="remove-img">×</button>
                        </div>
                    </div>
                    
                    <div class="form-actions">
                        <button type="button" class="btn-secondary" @click="closeModal">Annuler</button>
                        <button type="submit" class="btn-primary">
                            <i class="fas fa-save"></i> Enregistrer
                        </button>
                    </div>
                </form>
            </div>
        </div>

        <!-- Modal Détails Client -->
        <div v-if="showDetailModal" class="modal" @click.self="showDetailModal = false">
            <div class="modal-content">
                <div class="modal-header">
                    <h2><i class="fas fa-user-circle"></i> Détails commande</h2>
                    <button @click="showDetailModal = false" class="close-btn">&times;</button>
                </div>
                <div v-if="selectedOrder" class="details">
                    <div class="detail-row"><strong>Client:</strong> {{ selectedOrder.customer_name }}</div>
                    <div class="detail-row"><strong>Téléphone:</strong> {{ selectedOrder.customer_phone || '-' }}</div>
                    <div class="detail-row"><strong>Produit:</strong> {{ selectedOrder.product_name }}</div>
                    <div class="detail-row"><strong>Quantité:</strong> {{ selectedOrder.quantity }}</div>
                    <div class="detail-row"><strong>Prix unitaire:</strong> {{ Number(selectedOrder.unit_price).toLocaleString() }} CFA</div>
                    <div class="detail-row"><strong>Prix total:</strong> {{ Number(selectedOrder.price).toLocaleString() }} CFA</div>
                    <div class="detail-row green"><strong>Avance:</strong> {{ Number(selectedOrder.advance_payment).toLocaleString() }} CFA</div>
                    <div class="detail-row orange"><strong>Reste à payer:</strong> {{ Number(selectedOrder.remaining_payment).toLocaleString() }} CFA</div>
                    <div class="detail-row"><strong>Statut:</strong> {{ selectedOrder.status }}</div>

                    <!-- ✅ Date et heure de livraison -->
                    <div class="detail-row delivery-highlight">
                        <strong><i class="fas fa-calendar-alt"></i> Date et heure de livraison:</strong>
                        {{ formatDateTime(selectedOrder.delivery_datetime) }}
                    </div>

                    <div class="detail-row">
                        <strong>Type de livraison:</strong>
                        {{ selectedOrder.delivery_type === 'livraison' ? 'Livraison à domicile' : 'Retrait en boutique' }}
                    </div>

                    <div class="detail-row" v-if="selectedOrder.delivery_address">
                        <strong>Adresse:</strong> {{ selectedOrder.delivery_address }}
                    </div>
                    <div class="detail-row" v-if="selectedOrder.customization_message">
                        <strong>Message:</strong> {{ selectedOrder.customization_message }}
                    </div>
                    <div v-if="selectedOrder.design_image_path" class="detail-image">
                        <strong>Design:</strong>
                        <img :src="selectedOrder.design_image_path" alt="Design">
                    </div>
                </div>
            </div>
        </div>

        <div v-if="toast.show" class="toast" :class="toast.type">{{ toast.message }}</div>
    </div>
</template>

<script>
import api from '../services/api';
import eventBus from '../services/eventBus';

export default {
    name: 'OrdersManager',
    data() {
        return {
            orders: [],
            products: [],
            stats: {},
            searchTerm: '',
            statusFilter: '',
            showModal: false,
            showDetailModal: false,
            selectedOrder: null,
            isEditing: false,
            editingId: null,
            qty: 1,
            selectedProduct: null,
            imageFile: null,
            imagePreview: null,
            unsubscribe: null,
            formData: {
                customer_name: '',
                customer_phone: '',
                product_id: '',
                product_name: '',
                customization_message: '',
                unit_price: 0,
                price: 0,
                advance_payment: 0,
                delivery_datetime: '',
                delivery_type: 'sur_place',
                delivery_address: '',
                status: 'en_cours'
            },
            toast: { show: false, message: '', type: 'success' }
        };
    },
    computed: {
        filteredOrders() {
            let list = [...this.orders];
            if (this.searchTerm) {
                const t = this.searchTerm.toLowerCase();
                list = list.filter(o =>
                    o.customer_name?.toLowerCase().includes(t) ||
                    o.customer_phone?.includes(t) ||
                    o.order_number?.includes(t)
                );
            }
            if (this.statusFilter) {
                list = list.filter(o => o.status === this.statusFilter);
            }
            return list;
        },
        totalPrice() {
            return (this.formData.unit_price || 0) * this.qty;
        },
        remaining() {
            return this.totalPrice - (this.formData.advance_payment || 0);
        },
        // 🔒 Détection du rôle chef (identique à App.vue)
        isChef() {
            try {
                const raw = localStorage.getItem('user');
                if (!raw) return false;
                const parsed = JSON.parse(raw);
                const u = parsed.user || parsed.data || parsed;
                const role = (u.role || u.userRole || '').toString().toLowerCase().trim();
                const clean = role.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
                return clean.includes('chef')
                    || clean.includes('patissier')
                    || clean.includes('admin')
                    || clean.includes('cuisinier');
            } catch {
                return false;
            }
        }
    },
    async mounted() {
        await this.loadOrders();
        await this.loadProducts();
        await this.loadStats();

        // ⚡ Écouter les modifications venant d'autres composants (urgences, etc.)
        this.unsubscribe = eventBus.on('orders-changed', async () => {
            console.log('🔄 OrdersManager: rechargement suite à un changement externe...');
            await this.loadOrders();
            await this.loadProducts();
            await this.loadStats();
        });
    },
    beforeUnmount() {
        if (this.unsubscribe) this.unsubscribe();
    },
    methods: {
        async loadOrders() {
            const res = await api.get('/orders');
            this.orders = res.data;
        },
        async loadProducts() {
            const res = await api.get('/products');
            this.products = res.data;
        },
        async loadStats() {
            const res = await api.get('/orders/stats');
            this.stats = res.data;
        },
        openCreateModal() {
            this.isEditing = false;
            this.editingId = null;
            this.qty = 1;
            this.selectedProduct = null;
            this.imageFile = null;
            this.imagePreview = null;
            
            const now = new Date();
            now.setHours(now.getHours() + 2);
            
            this.formData = {
                customer_name: '',
                customer_phone: '',
                product_id: '',
                product_name: '',
                customization_message: '',
                unit_price: 0,
                price: 0,
                advance_payment: 0,
                delivery_datetime: now.toISOString().slice(0, 16),
                delivery_type: 'sur_place',
                delivery_address: '',
                status: 'en_cours'
            };
            this.showModal = true;
        },
        onProductChange() {
            const p = this.products.find(x => x.id == this.formData.product_id);
            this.selectedProduct = p;
            if (p) {
                this.formData.product_name = p.name;
                this.formData.unit_price = p.price;
                this.calcTotal();
            }
        },
        calcTotal() {
            this.formData.price = this.totalPrice;
            this.calcRemaining();
        },
        calcRemaining() {
            // Le reste est calculé automatiquement via computed
        },
        // ✅ Filtre la saisie : uniquement chiffres, max 8 caractères
        onPhoneInput(e) {
            const cleaned = e.target.value.replace(/\D/g, '').slice(0, 8);
            this.formData.customer_phone = cleaned;
            if (e.target.value !== cleaned) {
                e.target.value = cleaned;
            }
        },
        onFileChange(e) {
            const file = e.target.files[0];
            if (!file) return;
            if (file.size > 5 * 1024 * 1024) {
                this.showToast('Image trop volumineuse (max 5 Mo)', 'error');
                return;
            }
            this.imageFile = file;
            const reader = new FileReader();
            reader.onload = ev => this.imagePreview = ev.target.result;
            reader.readAsDataURL(file);
        },
        removeImage() {
            this.imageFile = null;
            this.imagePreview = null;
            if (this.$refs.fileInput) this.$refs.fileInput.value = '';
        },
        async saveOrder() {
            try {
                if (this.formData.advance_payment > this.totalPrice) {
                    this.showToast('Avance supérieure au total', 'error');
                    return;
                }

                // ✅ Validation téléphone : vide OU 8 chiffres
                const phone = (this.formData.customer_phone || '').toString().trim();
                if (phone !== '' && !/^\d{8}$/.test(phone)) {
                    this.showToast('Le téléphone doit contenir exactement 8 chiffres, ou rester vide', 'error');
                    return;
                }
                
                const fd = new FormData();
                fd.append('customer_name', this.formData.customer_name);
                fd.append('customer_phone', this.formData.customer_phone);
                fd.append('product_id', this.formData.product_id);
                fd.append('product_name', this.formData.product_name);
                fd.append('customization_message', this.formData.customization_message);
                fd.append('unit_price', this.formData.unit_price);
                fd.append('quantity', this.qty);
                fd.append('price', this.totalPrice);
                fd.append('advance_payment', this.formData.advance_payment || 0);
                fd.append('delivery_datetime', this.formData.delivery_datetime);
                fd.append('delivery_type', this.formData.delivery_type);
                fd.append('delivery_address', this.formData.delivery_address);
                fd.append('status', this.formData.status);
                
                if (this.imageFile) {
                    fd.append('design_image', this.imageFile);
                }
                
                if (this.isEditing) {
                    await api.put(`/orders/${this.editingId}`, {
                        ...this.formData,
                        quantity: this.qty,
                        price: this.totalPrice,
                        remaining_payment: this.remaining
                    });
                    this.showToast('Commande modifiée', 'success');
                } else {
                    await api.post('/orders', fd, {
                        headers: { 'Content-Type': 'multipart/form-data' }
                    });
                    this.showToast('Commande créée', 'success');
                }
                
                await this.loadOrders();
                await this.loadProducts();
                await this.loadStats();
                
                eventBus.emit('orders-changed');
                
                this.closeModal();
            } catch (error) {
                this.showToast(error.response?.data?.error || 'Erreur', 'error');
            }
        },
        editOrder(order) {
            this.isEditing = true;
            this.editingId = order.id;
            this.qty = order.quantity || 1;
            this.selectedProduct = this.products.find(p => p.id === order.product_id);
            this.imagePreview = order.design_image_path || null;
            this.imageFile = null;
            this.formData = { ...order };
            this.showModal = true;
        },
        async updateStatus(order) {
            try {
                await api.put(`/orders/${order.id}`, order);
                await this.loadOrders();
                await this.loadProducts();
                await this.loadStats();
                
                eventBus.emit('orders-changed');
                
                this.showToast('Statut mis à jour', 'success');
            } catch (error) {
                this.showToast('Erreur', 'error');
                await this.loadOrders();
            }
        },
        async deleteOrder(order) {
            // 🔒 Sécurité côté client : double vérification
            if (!this.isChef) {
                this.showToast('❌ Seul le Chef Pâtissier peut supprimer une commande', 'error');
                return;
            }

            if (!confirm(`Supprimer la commande ${order.order_number} ?`)) return;
            try {
                await api.delete(`/orders/${order.id}`);
                await this.loadOrders();
                await this.loadProducts();
                await this.loadStats();
                
                eventBus.emit('orders-changed');
                
                this.showToast('Commande supprimée', 'success');
            } catch (error) {
                const msg = error.response?.data?.error || 'Erreur lors de la suppression';
                this.showToast(msg, 'error');
            }
        },
        showDetails(order) {
            this.selectedOrder = order;
            this.showDetailModal = true;
        },
        closeModal() {
            this.showModal = false;
            this.imagePreview = null;
            this.imageFile = null;
        },
        // ✅ Formate proprement la date et l'heure
        formatDateTime(datetime) {
            if (!datetime) return 'Non renseignée';
            try {
                const d = new Date(datetime);
                if (isNaN(d.getTime())) return datetime;
                return d.toLocaleString('fr-FR', {
                    weekday: 'long',
                    day: '2-digit',
                    month: 'long',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                });
            } catch {
                return datetime;
            }
        },
        showToast(message, type) {
            this.toast = { show: true, message, type };
            setTimeout(() => this.toast.show = false, 3000);
        }
    }
};
</script>

<style scoped>
.orders-manager { animation: fadeIn 0.3s; }
@keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }

.header-actions {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1.5rem;
    gap: 1rem;
    flex-wrap: wrap;
}

.filters {
    display: flex;
    gap: 0.75rem;
    flex: 1;
    min-width: 250px;
}

.search-input, .filter-select {
    padding: 0.65rem 1rem;
    border: 2px solid #eee;
    border-radius: 10px;
    font-size: 0.9rem;
    flex: 1;
}

.search-input:focus, .filter-select:focus {
    outline: none;
    border-color: #e91e63;
}

.btn-primary {
    background: linear-gradient(135deg, #e91e63, #c2185b);
    color: white;
    border: none;
    padding: 0.7rem 1.4rem;
    border-radius: 12px;
    cursor: pointer;
    font-weight: 500;
    display: flex;
    align-items: center;
    gap: 0.5rem;
}

.btn-secondary {
    background: #e2e8f0;
    color: #333;
    border: none;
    padding: 0.7rem 1.4rem;
    border-radius: 12px;
    cursor: pointer;
}

.quick-stats {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    margin-bottom: 1.5rem;
}

.qs {
    background: white;
    padding: 0.65rem 1rem;
    border-radius: 10px;
    box-shadow: 0 1px 4px rgba(0,0,0,0.08);
    font-size: 0.85rem;
    display: flex;
    gap: 0.5rem;
    align-items: baseline;
}

.qs span { color: #999; }
.qs strong { color: #333; }
.qs .orange { color: #ed8936; }
.qs .green { color: #48bb78; }
.qs .blue { color: #4299e1; }
.qs .red { color: #f56565; }

.table-wrapper {
    background: white;
    border-radius: 16px;
    overflow-x: auto;
    box-shadow: 0 2px 10px rgba(0,0,0,0.05);
}

.orders-table {
    width: 100%;
    border-collapse: collapse;
    min-width: 900px;
}

.orders-table th, .orders-table td {
    padding: 0.85rem 1rem;
    text-align: left;
    border-bottom: 1px solid #f0f0f0;
    font-size: 0.85rem;
}

.orders-table th {
    background: #f8f9fa;
    font-weight: 600;
    color: #666;
}

.center { text-align: center; }
.right { text-align: right; }
.bold { font-weight: bold; }
.green { color: #48bb78; }
.orange { color: #ed8936; }

.client-link {
    color: #e91e63;
    text-decoration: none;
    font-weight: 500;
    display: flex;
    align-items: center;
    gap: 0.4rem;
}

.client-link:hover { text-decoration: underline; }

.orders-table small {
    display: block;
    color: #999;
    font-size: 0.7rem;
    margin-top: 0.2rem;
}

.status {
    padding: 0.35rem 0.7rem;
    border: none;
    border-radius: 20px;
    font-size: 0.75rem;
    cursor: pointer;
    font-weight: 500;
}

.status.en_cours { background: #fff3cd; color: #856404; }
.status.prête { background: #d4edda; color: #155724; }
.status.livree { background: #d1ecf1; color: #0c5460; }
.status.annulee { background: #f8d7da; color: #721c24; }

.actions { display: flex; gap: 0.35rem; }

.icon-btn {
    background: none;
    border: none;
    padding: 0.4rem 0.6rem;
    border-radius: 8px;
    cursor: pointer;
    font-size: 0.9rem;
}

.icon-btn.edit { color: #4299e1; background: #ebf8ff; }
.icon-btn.edit:hover { background: #4299e1; color: white; }
.icon-btn.delete { color: #f56565; background: #fff5f5; }
.icon-btn.delete:hover { background: #f56565; color: white; }

.empty {
    text-align: center;
    padding: 3rem;
    color: #999;
}

.empty i { font-size: 2.5rem; margin-bottom: 0.5rem; }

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
    overflow-y: auto;
}

.modal-content {
    background: white;
    border-radius: 20px;
    width: 100%;
    max-width: 500px;
    padding: 1.5rem;
    max-height: 90vh;
    overflow-y: auto;
}

.modal-content.large { max-width: 650px; }

.modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1.5rem;
}

.modal-header h2 { font-size: 1.2rem; color: #333; }

.close-btn {
    background: none;
    border: none;
    font-size: 1.8rem;
    cursor: pointer;
    color: #999;
}

.form-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
    margin-bottom: 1rem;
}

.form-group { margin-bottom: 1rem; }

.form-group label {
    display: block;
    margin-bottom: 0.4rem;
    font-size: 0.8rem;
    color: #666;
    font-weight: 500;
}

.form-group input, .form-group select, .form-group textarea {
    width: 100%;
    padding: 0.7rem;
    border: 2px solid #eee;
    border-radius: 10px;
    font-size: 0.9rem;
}

.form-group input:focus, .form-group select:focus, .form-group textarea:focus {
    outline: none;
    border-color: #e91e63;
}

.form-group input:disabled { background: #f8f9fa; }

.hint { font-size: 0.75rem; color: #999; margin-top: 0.25rem; display: block; }

.qty-control {
    display: flex;
    align-items: center;
    gap: 0.75rem;
}

.qty-control button {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: #f0f0f0;
    border: none;
    cursor: pointer;
    font-size: 1.1rem;
    font-weight: bold;
}

.qty-control button:hover:not(:disabled) {
    background: #e91e63;
    color: white;
}

.qty-control span {
    font-size: 1.2rem;
    font-weight: bold;
    min-width: 40px;
    text-align: center;
}

.total-display {
    background: #fff0f3 !important;
    color: #e91e63 !important;
    font-weight: bold;
}

.reste-display {
    background: #fff3cd !important;
    color: #856404 !important;
    font-weight: bold;
}

.image-preview {
    position: relative;
    margin-top: 0.75rem;
    max-width: 200px;
}

.image-preview img {
    width: 100%;
    border-radius: 10px;
    border: 2px solid #eee;
}

.remove-img {
    position: absolute;
    top: -8px;
    right: -8px;
    width: 25px;
    height: 25px;
    border-radius: 50%;
    background: #f56565;
    color: white;
    border: none;
    cursor: pointer;
    font-size: 1rem;
}

.form-actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.75rem;
    margin-top: 1.5rem;
}

.details {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
}

.detail-row {
    padding: 0.65rem;
    background: #f8f9fa;
    border-radius: 8px;
    font-size: 0.9rem;
}

.detail-row.green { background: #d4edda; color: #155724; }
.detail-row.orange { background: #fff3cd; color: #856404; }

/* ✅ Style mis en avant pour la date de livraison */
.detail-row.delivery-highlight {
    background: linear-gradient(135deg, #e0f2ff, #d4ecff);
    color: #0c5460;
    border-left: 4px solid #4299e1;
    font-weight: 500;
}

.detail-row.delivery-highlight i {
    color: #4299e1;
    margin-right: 0.25rem;
}

.detail-image {
    padding: 0.65rem;
    background: #f8f9fa;
    border-radius: 8px;
}

.detail-image img {
    width: 100%;
    max-width: 300px;
    margin-top: 0.5rem;
    border-radius: 10px;
}

.toast {
    position: fixed;
    bottom: 1.5rem;
    right: 1.5rem;
    padding: 0.85rem 1.25rem;
    border-radius: 12px;
    color: white;
    z-index: 2000;
}

.toast.success { background: #48bb78; }
.toast.error { background: #f56565; }

@media (max-width: 768px) {
    .form-row { grid-template-columns: 1fr; }
    .header-actions { flex-direction: column; align-items: stretch; }
    .filters { flex-direction: column; }
}
</style>
