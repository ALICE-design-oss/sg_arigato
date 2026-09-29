/*import api from './api';
import eventBus from './eventBus';

class NotificationService {
    constructor() {
        this.urgentOrders = [];
        this.interval = null;
        this.started = false;
    }
    
    async checkUrgentOrders() {
        try {
            const res = await api.get('/orders');
            const now = new Date();
            
            this.urgentOrders = res.data.filter(order => {
                if (order.status !== 'en_cours') return false;
                if (!order.delivery_datetime) return false;
                
                const deliveryTime = new Date(order.delivery_datetime);
                const diffHours = (deliveryTime - now) / (1000 * 60 * 60);
                
                return diffHours > 0 && diffHours <= 24;
            }).sort((a, b) => 
                new Date(a.delivery_datetime) - new Date(b.delivery_datetime)
            );
            
            // Émettre un événement pour tous les composants abonnés
            eventBus.emit('urgent-updated', this.urgentOrders);
            
            return this.urgentOrders;
        } catch (error) {
            console.error('Erreur vérification urgences:', error);
            return [];
        }
    }
    
    start() {
        if (this.started) return;
        this.started = true;
        
        // Vérification immédiate
        this.checkUrgentOrders();
        
        // ⚡ Polling toutes les 10 secondes (au lieu de 30s)
        this.interval = setInterval(() => {
            this.checkUrgentOrders();
        }, 10000);
    }
    
    stop() {
        if (this.interval) {
            clearInterval(this.interval);
            this.interval = null;
        }
        this.started = false;
    }
    
    // Forcer une vérification immédiate
    async refresh() {
        return await this.checkUrgentOrders();
    }
    
    getUrgentOrders() {
        return this.urgentOrders;
    }
    
    getCount() {
        return this.urgentOrders.length;
    }
}

export default new NotificationService();
*/

import api from './api';
import eventBus from './eventBus';

class NotificationService {
    constructor() {
        this.urgentOrders = [];
        this.interval = null;
        this.started = false;
    }
    
    async checkUrgentOrders() {
        try {
            const res = await api.get('/orders');
            const now = new Date();
            
            this.urgentOrders = res.data.filter(order => {
                // 1️⃣ Exclure uniquement les commandes TERMINÉES
                //    (prête = chef a validé, annulée, livrée)
                const status = (order.status || '').toString().toLowerCase().trim();
                const statusNormalized = status.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
                
                const finishedStatuses = [
                    'prete', 'pret', 'ready',      // prête / prêt
                    'annulee', 'annule', 'cancel', // annulée
                    'livree', 'livre', 'delivered' // livrée
                ];
                
                if (finishedStatuses.includes(statusNormalized)) return false;
                
                // 2️⃣ Il faut une date de livraison
                if (!order.delivery_datetime) return false;
                
                const deliveryTime = new Date(order.delivery_datetime);
                const diffHours = (deliveryTime - now) / (1000 * 60 * 60);
                
                // 3️⃣ ✅ LOGIQUE CORRIGÉE :
                //    - EN RETARD  (diffHours <= 0)   → TOUJOURS urgent tant que non prête
                //    - IMMINENTE  (0 < diffHours ≤ 24) → urgent
                //    - FUTURE     (diffHours > 24)   → pas encore urgente
                if (diffHours <= 0) return true;   // 🔥 en retard = URGENT
                return diffHours <= 24;            // ⏰ moins de 24h = URGENT
                
            }).sort((a, b) => {
                // 🔽 Tri : d'abord les retards (les plus anciens en tête),
                //          puis par date de livraison croissante
                const aLate = new Date(a.delivery_datetime) - now <= 0;
                const bLate = new Date(b.delivery_datetime) - now <= 0;
                if (aLate !== bLate) return aLate ? -1 : 1; // les retards d'abord
                return new Date(a.delivery_datetime) - new Date(b.delivery_datetime);
            });
            
            // Émettre un événement pour tous les composants abonnés
            eventBus.emit('urgent-updated', this.urgentOrders);
            
            return this.urgentOrders;
        } catch (error) {
            console.error('Erreur vérification urgences:', error);
            return [];
        }
    }
    
    start() {
        if (this.started) return;
        this.started = true;
        
        // Vérification immédiate
        this.checkUrgentOrders();
        
        // ⚡ Polling toutes les 10 secondes
        this.interval = setInterval(() => {
            this.checkUrgentOrders();
        }, 10000);
    }
    
    stop() {
        if (this.interval) {
            clearInterval(this.interval);
            this.interval = null;
        }
        this.started = false;
    }
    
    // Forcer une vérification immédiate
    async refresh() {
        return await this.checkUrgentOrders();
    }
    
    getUrgentOrders() {
        return this.urgentOrders;
    }
    
    getCount() {
        return this.urgentOrders.length;
    }
}

export default new NotificationService();