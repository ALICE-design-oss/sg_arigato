<template>
    <div class="products-manager">
        <div class="header-actions">
            <button class="btn-primary" @click="openCreateModal">
                <i class="fas fa-plus"></i> Nouveau produit
            </button>
        </div>

        <div class="products-grid">
            <div v-for="product in products" :key="product.id" class="product-card">
                <div class="product-icon"><i class="fas fa-cake"></i></div>
                <h3>{{ product.name }}</h3>
                <p class="product-price">{{ product.price.toLocaleString() }} CFA</p>
                <p class="product-stock" :class="getStockClass(product.stock)">
                    <i class="fas fa-box"></i> Stock: {{ product.stock }}
                </p>
                <div class="product-actions">
                    <button class="btn-edit" @click="editProduct(product)">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-delete" @click="deleteProduct(product)">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
            
            <div v-if="products.length === 0" class="empty-state">
                <i class="fas fa-cake"></i>
                <p>Aucun produit</p>
            </div>
        </div>

        <!-- Modal -->
        <div v-if="showModal" class="modal" @click.self="closeModal">
            <div class="modal-content">
                <div class="modal-header">
                    <h2>{{ isEditing ? 'Modifier' : 'Nouveau' }} produit</h2>
                    <button class="close-btn" @click="closeModal">&times;</button>
                </div>
                <form @submit.prevent="saveProduct">
                    <div class="form-group">
                        <label>Nom du produit</label>
                        <input v-model="formData.name" type="text" required>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label>Prix (CFA)</label>
                            <input v-model.number="formData.price" type="number" min="0" required>
                        </div>
                        <div class="form-group">
                            <label>Stock</label>
                            <input v-model.number="formData.stock" type="number" min="0">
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

        <div v-if="toast.show" class="toast" :class="toast.type">{{ toast.message }}</div>
    </div>
</template>

<script>
import api from '../services/api';

export default {
    name: 'ProductsManager',
    data() {
        return {
            products: [],
            showModal: false,
            isEditing: false,
            editingId: null,
            formData: { name: '', price: 0, stock: 0 },
            toast: { show: false, message: '', type: 'success' }
        };
    },
    async mounted() {
        await this.loadProducts();
    },
    methods: {
        async loadProducts() {
            try {
                const res = await api.get('/products');
                this.products = res.data;
            } catch (error) {
                this.showToast('Erreur chargement', 'error');
            }
        },
        openCreateModal() {
            this.isEditing = false;
            this.editingId = null;
            this.formData = { name: '', price: 0, stock: 0 };
            this.showModal = true;
        },
        editProduct(product) {
            this.isEditing = true;
            this.editingId = product.id;
            this.formData = { name: product.name, price: product.price, stock: product.stock };
            this.showModal = true;
        },
        async saveProduct() {
            try {
                if (this.isEditing) {
                    await api.put(`/products/${this.editingId}`, this.formData);
                    this.showToast('Produit modifié', 'success');
                } else {
                    await api.post('/products', this.formData);
                    this.showToast('Produit créé', 'success');
                }
                await this.loadProducts();
                this.closeModal();
            } catch (error) {
                this.showToast(error.response?.data?.error || 'Erreur', 'error');
            }
        },
        async deleteProduct(product) {
            if (!confirm(`Supprimer ${product.name} ?`)) return;
            try {
                await api.delete(`/products/${product.id}`);
                await this.loadProducts();
                this.showToast('Produit supprimé', 'success');
            } catch (error) {
                this.showToast('Erreur', 'error');
            }
        },
        closeModal() { this.showModal = false; },
        getStockClass(stock) {
            if (stock === 0) return 'stock-danger';
            if (stock <= 1) return 'stock-warning';
            return 'stock-ok';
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
    justify-content: flex-end;
    margin-bottom: 1.5rem;
}

.products-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 1rem;
}

.product-card {
    background: white;
    padding: 1.25rem;
    border-radius: 16px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.05);
    text-align: center;
    transition: all 0.3s;
}

.product-card:hover {
    transform: translateY(-3px);
    box-shadow: 0 8px 25px rgba(233, 30, 99, 0.15);
}

.product-icon {
    font-size: 2rem;
    color: #e91e63;
    margin-bottom: 0.5rem;
}

.product-card h3 {
    font-size: 1rem;
    color: #333;
    margin-bottom: 0.5rem;
}

.product-price {
    font-size: 1.1rem;
    color: #e91e63;
    font-weight: bold;
    margin-bottom: 0.5rem;
}

.product-stock {
    font-size: 0.85rem;
    margin-bottom: 1rem;
}

.stock-ok { color: #48bb78; }
.stock-warning { color: #ed8936; }
.stock-danger { color: #f56565; }

.product-actions {
    display: flex;
    gap: 0.5rem;
    justify-content: center;
}

.btn-edit, .btn-delete {
    background: none;
    border: none;
    padding: 0.5rem 1rem;
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.3s;
}

.btn-edit { color: #4299e1; background: #ebf8ff; }
.btn-edit:hover { background: #4299e1; color: white; }
.btn-delete { color: #f56565; background: #fff5f5; }
.btn-delete:hover { background: #f56565; color: white; }

.btn-primary {
    background: linear-gradient(135deg, #e91e63, #c2185b);
    color: white;
    border: none;
    padding: 0.75rem 1.5rem;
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
    padding: 0.75rem 1.5rem;
    border-radius: 12px;
    cursor: pointer;
}

.empty-state {
    grid-column: 1 / -1;
    text-align: center;
    padding: 3rem;
    color: #999;
}

.empty-state i { font-size: 3rem; margin-bottom: 1rem; }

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
    width: 100%;
    max-width: 500px;
    padding: 1.5rem;
}

.modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1.5rem;
}

.close-btn {
    background: none;
    border: none;
    font-size: 1.8rem;
    cursor: pointer;
    color: #999;
}

.form-group { margin-bottom: 1rem; }
.form-group label {
    display: block;
    margin-bottom: 0.4rem;
    font-size: 0.85rem;
    color: #666;
    font-weight: 500;
}
.form-group input {
    width: 100%;
    padding: 0.75rem;
    border: 2px solid #eee;
    border-radius: 10px;
    font-size: 0.95rem;
}
.form-group input:focus {
    outline: none;
    border-color: #e91e63;
}
.form-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
}
.form-actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.75rem;
    margin-top: 1.5rem;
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
}
</style>