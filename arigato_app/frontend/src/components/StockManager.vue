<template>
    <div class="stock-manager">
        <div class="stats">
            <div class="stat-box">
                <i class="fas fa-boxes"></i>
                <div>
                    <div class="label">Produits</div>
                    <div class="value">{{ products.length }}</div>
                </div>
            </div>
            <div class="stat-box warning">
                <i class="fas fa-exclamation-triangle"></i>
                <div>
                    <div class="label">Stock faible</div>
                    <div class="value">{{ lowStockCount }}</div>
                </div>
            </div>
            <div class="stat-box danger">
                <i class="fas fa-times-circle"></i>
                <div>
                    <div class="label">Rupture</div>
                    <div class="value">{{ outOfStockCount }}</div>
                </div>
            </div>
        </div>

        <div class="products-grid">
            <div v-for="product in products" :key="product.id" class="stock-card" :class="getStockStatus(product)">
                <div class="product-header">
                    <h3>{{ product.name }}</h3>
                    <span class="badge" :class="getStockStatus(product)">
                        {{ product.stock }} unités
                    </span>
                </div>
                <div class="stock-bar">
                    <div class="stock-fill" :style="{ width: Math.min(100, product.stock * 5) + '%', background: getBarColor(product) }"></div>
                </div>
                <div class="actions">
                    <button @click="openModal(product, 'add')" class="btn-add">
                        <i class="fas fa-plus"></i> Ajouter
                    </button>
                    <button @click="openModal(product, 'remove')" class="btn-remove">
                        <i class="fas fa-minus"></i> Retirer
                    </button>
                </div>
            </div>
        </div>

        <!-- Modal -->
        <div v-if="showModal" class="modal" @click.self="closeModal">
            <div class="modal-content">
                <div class="modal-header">
                    <h2>
                        <i :class="mode === 'add' ? 'fas fa-plus-circle' : 'fas fa-minus-circle'"></i>
                        {{ mode === 'add' ? 'Ajouter' : 'Retirer' }} du stock
                    </h2>
                    <button @click="closeModal" class="close-btn">&times;</button>
                </div>
                <div class="product-info">
                    <strong>{{ selectedProduct?.name }}</strong>
                    <div>Stock actuel: <strong>{{ selectedProduct?.stock }}</strong></div>
                </div>
                <div class="form-group">
                    <label>Quantité à {{ mode === 'add' ? 'ajouter' : 'retirer' }}</label>
                    <input v-model.number="quantity" type="number" min="1" :max="mode === 'remove' ? selectedProduct?.stock : 9999">
                </div>
                <div class="preview">
                    Nouveau stock: <strong>{{ newStock }}</strong>
                </div>
                <div class="form-actions">
                    <button @click="closeModal" class="btn-secondary">Annuler</button>
                    <button @click="confirm" class="btn-primary" :disabled="!isValid">
                        Confirmer
                    </button>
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
    name: 'StockManager',
    data() {
        return {
            products: [],
            showModal: false,
            selectedProduct: null,
            mode: 'add',
            quantity: 1,
            unsubscribe: null,
            toast: { show: false, message: '', type: 'success' }
        };
    },
    computed: {
        lowStockCount() {
            return this.products.filter(p => p.stock > 0 && p.stock <= 1).length;
        },
        outOfStockCount() {
            return this.products.filter(p => p.stock === 0).length;
        },
        newStock() {
            if (!this.selectedProduct) return 0;
            return this.mode === 'add'
                ? this.selectedProduct.stock + this.quantity
                : this.selectedProduct.stock - this.quantity;
        },
        isValid() {
            if (!this.selectedProduct || this.quantity <= 0) return false;
            if (this.mode === 'remove' && this.quantity > this.selectedProduct.stock) return false;
            return true;
        }
    },
    async mounted() {
        await this.loadProducts();

        // ⚡ Écouter les modifications de commandes pour rafraîchir le stock
        this.unsubscribe = eventBus.on('orders-changed', () => {
            console.log('🔄 StockManager: rechargement du stock suite à un changement de commande...');
            this.loadProducts();
        });
    },
    beforeUnmount() {
        if (this.unsubscribe) this.unsubscribe();
    },
    methods: {
        async loadProducts() {
            try {
                const res = await api.get('/products');
                this.products = res.data;
            } catch (error) {
                console.error(error);
            }
        },
        openModal(product, mode) {
            this.selectedProduct = product;
            this.mode = mode;
            this.quantity = 1;
            this.showModal = true;
        },
        async confirm() {
            try {
                await api.put(`/products/${this.selectedProduct.id}`, {
                    ...this.selectedProduct,
                    stock: this.newStock
                });
                await this.loadProducts();
                this.showToast(`Stock mis à jour: ${this.newStock}`, 'success');
                this.closeModal();
            } catch (error) {
                this.showToast('Erreur', 'error');
            }
        },
        closeModal() { this.showModal = false; },
        getStockStatus(product) {
            if (product.stock === 0) return 'danger';
            if (product.stock <= 1) return 'warning';
            return 'success';
        },
        getBarColor(product) {
            if (product.stock === 0) return '#f56565';
            if (product.stock <= 1) return '#ed8936';
            return '#48bb78';
        },
        showToast(message, type) {
            this.toast = { show: true, message, type };
            setTimeout(() => this.toast.show = false, 3000);
        }
    }
};
</script>

<style scoped>
.stats {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 1rem;
    margin-bottom: 1.5rem;
}

.stat-box {
    background: white;
    padding: 1rem;
    border-radius: 16px;
    display: flex;
    align-items: center;
    gap: 1rem;
    box-shadow: 0 2px 10px rgba(0,0,0,0.05);
}

.stat-box i {
    font-size: 1.5rem;
    color: #4299e1;
}

.stat-box.warning i { color: #ed8936; }
.stat-box.danger i { color: #f56565; }

.stat-box .label {
    font-size: 0.75rem;
    color: #999;
    text-transform: uppercase;
}

.stat-box .value {
    font-size: 1.4rem;
    font-weight: bold;
    color: #333;
}

.products-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 1rem;
}

.stock-card {
    background: white;
    padding: 1.25rem;
    border-radius: 16px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.05);
    border-left: 4px solid #48bb78;
}

.stock-card.warning { border-left-color: #ed8936; }
.stock-card.danger { border-left-color: #f56565; opacity: 0.85; }

.product-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 0.75rem;
}

.product-header h3 {
    font-size: 0.95rem;
    color: #333;
}

.badge {
    padding: 0.25rem 0.6rem;
    border-radius: 20px;
    font-size: 0.7rem;
    font-weight: 500;
}

.badge.success { background: #d4edda; color: #155724; }
.badge.warning { background: #fff3cd; color: #856404; }
.badge.danger { background: #f8d7da; color: #721c24; }

.stock-bar {
    height: 6px;
    background: #f0f0f0;
    border-radius: 10px;
    overflow: hidden;
    margin-bottom: 1rem;
}

.stock-fill {
    height: 100%;
    border-radius: 10px;
    transition: width 0.3s;
}

.actions {
    display: flex;
    gap: 0.5rem;
}

.btn-add, .btn-remove {
    flex: 1;
    padding: 0.5rem;
    border: none;
    border-radius: 10px;
    cursor: pointer;
    font-size: 0.8rem;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.25rem;
}

.btn-add { background: #d4edda; color: #155724; }
.btn-add:hover { background: #48bb78; color: white; }
.btn-remove { background: #f8d7da; color: #721c24; }
.btn-remove:hover { background: #f56565; color: white; }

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
    max-width: 450px;
}

.modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1rem;
}

.close-btn {
    background: none;
    border: none;
    font-size: 1.6rem;
    cursor: pointer;
    color: #999;
}

.product-info {
    background: #f8f9fa;
    padding: 0.75rem;
    border-radius: 10px;
    margin-bottom: 1rem;
    font-size: 0.9rem;
}

.form-group { margin-bottom: 1rem; }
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

.preview {
    background: #d4edda;
    padding: 0.75rem;
    border-radius: 10px;
    text-align: center;
    margin-bottom: 1rem;
}

.form-actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.75rem;
}

.btn-primary {
    background: linear-gradient(135deg, #e91e63, #c2185b);
    color: white;
    border: none;
    padding: 0.65rem 1.25rem;
    border-radius: 10px;
    cursor: pointer;
}

.btn-primary:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}

.btn-secondary {
    background: #e2e8f0;
    color: #333;
    border: none;
    padding: 0.65rem 1.25rem;
    border-radius: 10px;
    cursor: pointer;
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
</style>