import { createRouter, createWebHistory } from 'vue-router';

const routes = [
    {
        path: '/login',
        name: 'Login',
        component: () => import('../components/Login.vue'),
        meta: { public: true }
    },

     {
        path: '/register',
        name: 'Register',
        component: () => import('../components/Register.vue'),
        meta: { public: true }
    },

    {
        path: '/',
        name: 'Dashboard',
        component: () => import('../components/Dashboard.vue')
    },
    {
        path: '/orders',
        name: 'Orders',
        component: () => import('../components/OrdersManager.vue')
    },
    {
        path: '/products',
        name: 'Products',
        component: () => import('../components/ProductsManager.vue')
    },
    {
        path: '/customers',
        name: 'Customers',
        component: () => import('../components/CustomersManager.vue')
    },
    {
        path: '/stock',
        name: 'Stock',
        component: () => import('../components/StockManager.vue')
    },
    {
        path: '/reports',
        name: 'Reports',
        component: () => import('../components/Reports.vue')
    }
];

/*const router = createRouter({
    history: createWebHistory(),
    routes
});

// Protection des routes
router.beforeEach((to, from, next) => {
    const token = localStorage.getItem('token');
    
    if (!to.meta.public && !token) {
        next('/login');
    } else if (to.path === '/login' && token) {
        next('/');
    } else {
        next();
    }
});

export default router;
*/

const router = createRouter({
    history: createWebHistory(),
    routes
});

router.beforeEach((to, from, next) => {
    const token = localStorage.getItem('token');
    
    if (!to.meta.public && !token) {
        next('/login');
    } else if ((to.path === '/login' || to.path === '/register') && token) {
        next('/');
    } else {
        next();
    }
});

export default router;