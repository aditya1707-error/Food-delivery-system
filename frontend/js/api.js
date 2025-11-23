const API_BASE_URL = 'http://localhost:3000/api';
console.log('api.js loaded'); // DEBUG

const api = {
    // Generic fetch wrapper to handle errors
    async request(endpoint, options = {}) {
        const url = `${API_BASE_URL}${endpoint}`;
        console.log(`[API] Fetching: ${url}`); // DEBUG
        try {
            const response = await fetch(url, {
                headers: { 'Content-Type': 'application/json' },
                ...options
            });

            if (!response.ok) {
                const text = await response.text();
                throw new Error(`API Error ${response.status}: ${text}`);
            }
            return response.json();
        } catch (err) {
            console.error(`Request failed: ${endpoint}`, err);
            throw err;
        }
    },

    // Restaurants
    getRestaurants: () => api.request('/restaurants'),
    addRestaurant: (data) => api.request('/restaurants', { method: 'POST', body: JSON.stringify(data) }),

    // Menu
    getMenu: (restaurantId) => api.request(`/restaurants/${restaurantId}/menu`),
    addMenuItem: (restaurantId, data) => api.request(`/restaurants/${restaurantId}/menu`, { method: 'POST', body: JSON.stringify(data) }),

    // Orders
    placeOrder: (data) => api.request('/orders', { method: 'POST', body: JSON.stringify(data) }),
    getOrder: (orderId) => api.request(`/orders/${orderId}`),

    // Health
    checkHealth: () => api.request('/health')
};
