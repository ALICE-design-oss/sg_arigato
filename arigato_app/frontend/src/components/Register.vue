<template>
    <div class="register-page">
        <div class="register-card">
            <div class="logo">
                <i class="fas fa-cake-candles"></i>
                <h1>ARIGATO</h1>
                <p>le pâtissier de l'amour</p>
            </div>
            
            <h2 class="form-title">Créer un compte</h2>
            
            <form @submit.prevent="handleRegister">
                <div class="form-group">
                    <label>Nom complet</label>
                    <input 
                        v-model="nom" 
                        type="text" 
                        placeholder="Ex: Marie KOUASSI"
                        required
                    >
                </div>
                
                <div class="form-group">
                    <label>Email</label>
                    <input 
                        v-model="email" 
                        type="email" 
                        placeholder="marie@arigato.bf"
                        required
                    >
                </div>
                
                <div class="form-group">
                    <label>Mot de passe (min 6 caractères)</label>
                    <input 
                        v-model="motDePasse" 
                        type="password" 
                        placeholder="••••••••"
                        minlength="6"
                        required
                    >
                </div>
                
                <div class="form-group">
                    <label>Confirmer le mot de passe</label>
                    <input 
                        v-model="confirmMotDePasse" 
                        type="password" 
                        placeholder="••••••••"
                        minlength="6"
                        required
                    >
                    <span v-if="passwordMismatch" class="error-hint">
                        Les mots de passe ne correspondent pas
                    </span>
                </div>
                
                <div class="form-group">
                    <label>Rôle</label>
                    <div class="role-options">
                        <label class="role-option" :class="{ disabled: adminExists, selected: role === 'admin' }">
                            <input 
                                type="radio" 
                                value="admin" 
                                v-model="role"
                                :disabled="adminExists"
                            >
                            <div class="role-content">
                                <i class="fas fa-crown"></i>
                                <span>Chef Pâtissier</span>
                                <small v-if="adminExists" class="taken">
                                    ❌ Déjà pris
                                </small>
                                <small v-else>
                                    Accès complet (1 seul)
                                </small>
                            </div>
                        </label>
                        
                        <label class="role-option" :class="{ selected: role === 'secretaire' }">
                            <input type="radio" value="secretaire" v-model="role">
                            <div class="role-content">
                                <i class="fas fa-user-tie"></i>
                                <span>Secrétaire</span>
                                <small>Commandes et clients</small>
                            </div>
                        </label>
                    </div>
                    
                    <p v-if="adminExists" class="info-hint">
                        <i class="fas fa-info-circle"></i>
                        Un Chef Pâtissier est déjà enregistré. Vous pouvez créer un compte Secrétaire.
                    </p>
                </div>
                
                <button type="submit" :disabled="loading || passwordMismatch">
                    <i v-if="loading" class="fas fa-spinner fa-spin"></i>
                    {{ loading ? 'Inscription...' : 'Créer mon compte' }}
                </button>
                
                <p v-if="error" class="error">
                    <i class="fas fa-exclamation-circle"></i> {{ error }}
                </p>
                
                <div class="divider">
                    <span>Vous avez déjà un compte ?</span>
                </div>
                
                <button type="button" class="btn-link" @click="$router.push('/login')">
                    <i class="fas fa-sign-in-alt"></i> Se connecter
                </button>
            </form>
        </div>
    </div>
</template>

<script>
import api from '../services/api';

export default {
    name: 'Register',
    data() {
        return {
            nom: '',
            email: '',
            motDePasse: '',
            confirmMotDePasse: '',
            role: 'secretaire',
            adminExists: false,
            loading: false,
            error: ''
        };
    },
    computed: {
        passwordMismatch() {
            return this.confirmMotDePasse && this.motDePasse !== this.confirmMotDePasse;
        }
    },
    async mounted() {
        await this.checkAdminExists();
    },
    methods: {
        async checkAdminExists() {
            try {
                const res = await api.get('/auth/check-admin');
                this.adminExists = res.data.adminExists;
                if (this.adminExists) {
                    this.role = 'secretaire';
                }
            } catch (error) {
                console.error('Erreur check admin:', error);
            }
        },
        async handleRegister() {
            if (this.passwordMismatch) {
                this.error = 'Les mots de passe ne correspondent pas';
                return;
            }
            
            this.loading = true;
            this.error = '';
            
            try {
                const res = await api.post('/auth/register', {
                    email: this.email,
                    nom: this.nom,
                    motDePasse: this.motDePasse,
                    role: this.role
                });
                
                // Stocker le token et les infos
                localStorage.setItem('token', res.data.token);
                localStorage.setItem('user', JSON.stringify(res.data.user));
                
                // Rediriger vers le dashboard
                this.$router.push('/');
            } catch (err) {
                this.error = err.response?.data?.error || 'Erreur lors de l\'inscription';
            } finally {
                this.loading = false;
            }
        }
    }
};
</script>

<style scoped>
.register-page {
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, #e91e63, #c2185b);
    padding: 1rem;
}

.register-card {
    background: white;
    padding: 2.5rem 2rem;
    border-radius: 24px;
    width: 100%;
    max-width: 480px;
    box-shadow: 0 20px 60px rgba(0,0,0,0.25);
}

.logo {
    text-align: center;
    margin-bottom: 1.5rem;
}

.logo i {
    font-size: 3rem;
    color: #e91e63;
}

.logo h1 {
    margin: 0.75rem 0 0.25rem;
    color: #333;
    letter-spacing: 2px;
}

.logo p {
    color: #999;
    font-size: 0.85rem;
    margin: 0;
}

.form-title {
    text-align: center;
    font-size: 1.2rem;
    color: #333;
    margin-bottom: 1.5rem;
    font-weight: 600;
}

form {
    display: flex;
    flex-direction: column;
    gap: 1rem;
}

.form-group {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
}

.form-group label {
    font-size: 0.8rem;
    color: #666;
    font-weight: 500;
}

input[type="text"],
input[type="email"],
input[type="password"] {
    padding: 0.85rem 1rem;
    border: 2px solid #eee;
    border-radius: 12px;
    font-size: 1rem;
    transition: all 0.3s;
}

input[type="text"]:focus,
input[type="email"]:focus,
input[type="password"]:focus {
    outline: none;
    border-color: #e91e63;
    box-shadow: 0 0 0 3px rgba(233, 30, 99, 0.1);
}

/* Rôles */
.role-options {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.75rem;
}

.role-option {
    cursor: pointer;
    position: relative;
}

.role-option input {
    display: none;
}

.role-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.4rem;
    padding: 1rem 0.75rem;
    background: white;
    border: 2px solid #eee;
    border-radius: 12px;
    transition: all 0.3s;
    text-align: center;
}

.role-content i {
    font-size: 1.5rem;
    color: #999;
}

.role-content span {
    font-weight: 600;
    color: #333;
    font-size: 0.85rem;
}

.role-content small {
    font-size: 0.7rem;
    color: #999;
}

.role-option.selected .role-content {
    border-color: #e91e63;
    background: #fff0f3;
}

.role-option.selected .role-content i {
    color: #e91e63;
}

.role-option.disabled {
    cursor: not-allowed;
    opacity: 0.55;
}

.role-option.disabled .role-content {
    background: #f8f8f8;
}

.taken {
    color: #f56565 !important;
    font-weight: 500;
}

.info-hint {
    font-size: 0.75rem;
    color: #e91e63;
    background: #fff0f3;
    padding: 0.6rem 0.8rem;
    border-radius: 10px;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-top: 0.5rem;
}

.info-hint i {
    font-size: 0.85rem;
}

.error-hint {
    font-size: 0.75rem;
    color: #f56565;
    margin-top: 0.2rem;
}

button[type="submit"] {
    padding: 0.9rem;
    background: linear-gradient(135deg, #e91e63, #c2185b);
    color: white;
    border: none;
    border-radius: 12px;
    font-size: 1rem;
    font-weight: 500;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    transition: all 0.3s;
    margin-top: 0.5rem;
}

button[type="submit"]:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 5px 15px rgba(233, 30, 99, 0.3);
}

button[type="submit"]:disabled {
    opacity: 0.6;
    cursor: not-allowed;
}

.divider {
    text-align: center;
    margin-top: 1rem;
    position: relative;
    color: #999;
    font-size: 0.8rem;
}

.divider::before,
.divider::after {
    content: '';
    position: absolute;
    top: 50%;
    width: 30%;
    height: 1px;
    background: #eee;
}

.divider::before { left: 0; }
.divider::after { right: 0; }

.btn-link {
    background: none;
    border: 2px solid #e91e63;
    color: #e91e63;
    padding: 0.75rem;
    border-radius: 12px;
    font-size: 0.95rem;
    cursor: pointer;
    font-weight: 500;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    transition: all 0.3s;
}

.btn-link:hover {
    background: #e91e63;
    color: white;
}

.error {
    color: #f56565;
    text-align: center;
    font-size: 0.85rem;
    padding: 0.5rem;
    background: #fee;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
}

@media (max-width: 480px) {
    .register-card { padding: 2rem 1.5rem; }
    .role-options { grid-template-columns: 1fr; }
}
</style>