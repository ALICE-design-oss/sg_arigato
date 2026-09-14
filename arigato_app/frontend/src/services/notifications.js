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