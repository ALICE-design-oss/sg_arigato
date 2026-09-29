<!--
<template>
    <div class="login-page">
        <div class="login-card">
            <div class="logo">
                <i class="fas fa-cake-candles"></i>
                <h1>ARIGATO</h1>
                <p>le pâtissier de l'amour</p>
            </div>
            
            <form @submit.prevent="handleLogin">
                <div class="form-group">
                    <label>Email ou nom</label>
                    <input 
                        v-model="identifiant" 
                        type="text" 
                        placeholder="admin@arigato.bf"
                        required
                        autocomplete="username"
                    >
                </div>
                
                <div class="form-group">
                    <label>Mot de passe</label>
                    <input 
                        v-model="motDePasse" 
                        type="password" 
                        placeholder="••••••••"
                        required
                        autocomplete="current-password"
                    >
                </div>
                
                <button type="submit" :disabled="loading">
                    <i v-if="loading" class="fas fa-spinner fa-spin"></i>
                    {{ loading ? 'Connexion...' : 'Se connecter' }}
                </button>
                
                <p v-if="error" class="error">
                    <i class="fas fa-exclamation-circle"></i> {{ error }}
                </p>
            </form>
        </div>
    </div>
</template>

<script>
import api from '../services/api';

export default {
    name: 'Login',
    data() {
        return {
            identifiant: '',
            motDePasse: '',
            loading: false,
            error: ''
        };
    },
    methods: {
        async handleLogin() {
            this.loading = true;
            this.error = '';
            
            try {
                const res = await api.post('/auth/login', {
                    identifiant: this.identifiant,
                    motDePasse: this.motDePasse
                });
                
                localStorage.setItem('token', res.data.token);
                localStorage.setItem('user', JSON.stringify(res.data.user));
                
                this.$router.push('/');
            } catch (err) {
                this.error = err.response?.data?.error || 'Erreur de connexion';
            } finally {
                this.loading = false;
            }
        }
    }
};
</script>

<style scoped>
.login-page {
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, #e91e63, #c2185b);
    padding: 1rem;
}

.login-card {
    background: white;
    padding: 2.5rem 2rem;
    border-radius: 24px;
    width: 100%;
    max-width: 400px;
    box-shadow: 0 20px 60px rgba(0,0,0,0.25);
}

.logo {
    text-align: center;
    margin-bottom: 2rem;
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

input {
    padding: 0.85rem 1rem;
    border: 2px solid #eee;
    border-radius: 12px;
    font-size: 1rem;
    transition: all 0.3s;
}

input:focus {
    outline: none;
    border-color: #e91e63;
    box-shadow: 0 0 0 3px rgba(233, 30, 99, 0.1);
}

button {
    padding: 0.85rem;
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
}

button:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 5px 15px rgba(233, 30, 99, 0.3);
}

button:disabled {
    opacity: 0.6;
    cursor: not-allowed;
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
</style>
-->

<template>
    <div class="login-page">
        <div class="login-card">
            <div class="logo">
                <i class="fas fa-cake-candles"></i>
                <h1>ARIGATO</h1>
                <p>le pâtissier de l'amour</p>
            </div>
            
            <form @submit.prevent="handleLogin">
                <div class="form-group">
                    <label>Email ou nom</label>
                    <input 
                        v-model="identifiant" 
                        type="text" 
                        placeholder="admin@arigato.bf"
                        required
                        autocomplete="username"
                    >
                </div>
                
                <div class="form-group">
                    <label>Mot de passe</label>
                    <input 
                        v-model="motDePasse" 
                        type="password" 
                        placeholder="••••••••"
                        required
                        autocomplete="current-password"
                    >
                </div>
                
                <button type="submit" :disabled="loading">
                    <i v-if="loading" class="fas fa-spinner fa-spin"></i>
                    {{ loading ? 'Connexion...' : 'Se connecter' }}
                </button>
                
                <p v-if="error" class="error">
                    <i class="fas fa-exclamation-circle"></i> {{ error }}
                </p>
                
                <div class="divider">
                    <span>Pas encore de compte ?</span>
                </div>
                
                <button type="button" class="btn-link" @click="$router.push('/register')">
                    <i class="fas fa-user-plus"></i> Créer un compte
                </button>
            </form>
        </div>
    </div>
</template>

<script>
import api from '../services/api';

export default {
    name: 'Login',
    data() {
        return {
            identifiant: '',
            motDePasse: '',
            loading: false,
            error: ''
        };
    },
    methods: {
        async handleLogin() {
            this.loading = true;
            this.error = '';
            
            try {
                const res = await api.post('/auth/login', {
                    identifiant: this.identifiant,
                    motDePasse: this.motDePasse
                });
                
                localStorage.setItem('token', res.data.token);
                localStorage.setItem('user', JSON.stringify(res.data.user));
                
                this.$router.push('/');
            } catch (err) {
                this.error = err.response?.data?.error || 'Erreur de connexion';
            } finally {
                this.loading = false;
            }
        }
    }
};
</script>

<style scoped>
.login-page {
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, #e91e63, #c2185b);
    padding: 1rem;
}

.login-card {
    background: white;
    padding: 2.5rem 2rem;
    border-radius: 24px;
    width: 100%;
    max-width: 420px;
    box-shadow: 0 20px 60px rgba(0,0,0,0.25);
}

.logo {
    text-align: center;
    margin-bottom: 2rem;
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

input {
    padding: 0.85rem 1rem;
    border: 2px solid #eee;
    border-radius: 12px;
    font-size: 1rem;
    transition: all 0.3s;
}

input:focus {
    outline: none;
    border-color: #e91e63;
    box-shadow: 0 0 0 3px rgba(233, 30, 99, 0.1);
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
    margin-top: 0.5rem;
    position: relative;
    color: #999;
    font-size: 0.8rem;
}

.divider::before,
.divider::after {
    content: '';
    position: absolute;
    top: 50%;
    width: 25%;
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
</style>