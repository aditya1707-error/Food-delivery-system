// --- State Management ---
console.log('app.js loaded'); // DEBUG
const State = {
    cart: JSON.parse(localStorage.getItem('cart')) || [],
    restaurantId: localStorage.getItem('cartRestaurantId') || null,

    saveCart() {
        localStorage.setItem('cart', JSON.stringify(this.cart));
        localStorage.setItem('cartRestaurantId', this.restaurantId);
        UI.renderCartCount(); // Update nav count if we add it
    },

    addToCart(item) {
        // Check for restaurant mismatch
        if (this.restaurantId && this.restaurantId != item.restaurant_id) {
            if (!confirm("Start a new order? Adding items from a different restaurant will clear your current cart.")) return;
            this.clearCart();
        }

        this.restaurantId = item.restaurant_id;
        const existing = this.cart.find(i => i.id === item.id);
        if (existing) {
            existing.quantity++;
        } else {
            this.cart.push({ ...item, quantity: 1 });
        }
        this.saveCart();
        alert(`${item.name} added to cart!`);
    },

    removeFromCart(itemId) {
        this.cart = this.cart.filter(i => i.id !== itemId);
        if (this.cart.length === 0) this.restaurantId = null;
        this.saveCart();
        UI.renderCheckoutCart(); // Re-render if on checkout page
    },

    updateQuantity(itemId, change) {
        const item = this.cart.find(i => i.id === itemId);
        if (!item) return;

        item.quantity += change;
        if (item.quantity <= 0) {
            this.removeFromCart(itemId);
        } else {
            this.saveCart();
            UI.renderCheckoutCart();
        }
    },

    clearCart() {
        this.cart = [];
        this.restaurantId = null;
        this.saveCart();
    },

    getTotal() {
        return this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    }
};

// --- UI Rendering ---
const UI = {
    formatPrice: (price) => `$${parseFloat(price).toFixed(2)}`,

    async init() {
        console.log('UI.init running'); // DEBUG

        // Check for unique elements to determine page
        if (document.getElementById('restaurants-grid')) {
            console.log('Detected Index Page');
            await this.loadRestaurants();
        } else if (document.getElementById('menu-list')) {
            console.log('Detected Restaurant Page');
            await this.loadMenu();
        } else if (document.getElementById('checkout-form')) {
            console.log('Detected Checkout Page');
            this.renderCheckoutCart();
        } else if (document.getElementById('order-details')) {
            console.log('Detected Order Page');
            await this.loadOrderDetails();
        } else if (document.getElementById('add-restaurant-form')) {
            console.log('Detected Admin Page');
            await this.initAdmin();
        }
    },

    selectRestaurant(id) {
        localStorage.setItem('selectedRestaurantId', id);
        window.location.href = 'restaurant.html?id=' + id;
    },

    // Index Page
    async loadRestaurants() {
        const container = document.getElementById('restaurants-grid');
        if (!container) return;
        try {
            const restaurants = await api.getRestaurants();
            container.innerHTML = restaurants.map(r => `
                <div class="card" onclick="UI.selectRestaurant(${r.id})">
                    <h3>${r.name}</h3>
                    <p>📍 ${r.address}</p>
                    <p>📞 ${r.phone || 'N/A'}</p>
                </div>
            `).join('');
        } catch (err) {
            container.innerHTML = `<p class="error">Failed to load restaurants: ${err.message}</p>`;
        }
    },

    // Restaurant Page
    async loadMenu() {
        const container = document.getElementById('menu-list');
        if (!container) return;

        const params = new URLSearchParams(window.location.search);
        let id = params.get('id');

        // Fallback: Check localStorage if URL param is missing (fixes 301 redirect issue)
        if (!id) {
            id = localStorage.getItem('selectedRestaurantId');
            console.log('Recovered ID from localStorage:', id); // DEBUG
        }

        if (!id) {
            container.innerHTML = `
                <div class="text-center">
                    <p class="error">No restaurant selected.</p>
                    <p>Please go back to the <a href="index.html" style="color: var(--primary-color); font-weight: bold;">Home Page</a> and choose a restaurant.</p>
                    <button onclick="window.location.href='index.html'" style="margin-top: 1rem;">Go to Home</button>
                </div>
            `;
            return;
        }

        try {
            console.log('Calling api.getMenu for id:', id); // DEBUG
            const menu = await api.getMenu(id);
            if (!Array.isArray(menu) || menu.length === 0) {
                container.innerHTML = '<p>No menu items available. <a href="admin.html">Add some in Admin</a>.</p>';
                return;
            }

            container.innerHTML = menu.map(item => `
                <div class="menu-item">
                    <div class="menu-item-info">
                        <h3>${item.name}</h3>
                        <p>${item.description || ''}</p>
                        <p class="price">${UI.formatPrice(item.price)}</p>
                    </div>
                    <button onclick='State.addToCart(${JSON.stringify(item)})'>Add to Cart</button>
                </div>
            `).join('');

            // Proceed to checkout button
            const checkoutBtn = document.getElementById('proceed-btn');
            if (checkoutBtn) {
                checkoutBtn.onclick = () => window.location.href = 'checkout.html';
            }

        } catch (err) {
            container.innerHTML = `<p class="error">Failed to load menu: ${err.message}</p>`;
        }
    },

    // Checkout Page
    renderCheckoutCart() {
        const container = document.getElementById('cart-items');
        const totalEl = document.getElementById('cart-total');
        const form = document.getElementById('checkout-form');

        if (!container || !totalEl) return;

        if (State.cart.length === 0) {
            container.innerHTML = '<p>Your cart is empty.</p>';
            totalEl.textContent = '$0.00';
            if (form) form.querySelector('button').disabled = true;
            return;
        }

        container.innerHTML = State.cart.map(item => `
            <li class="cart-item">
                <span>${item.name} x ${item.quantity}</span>
                <span>${this.formatPrice(item.price * item.quantity)}</span>
                <div class="cart-controls">
                    <button onclick="State.updateQuantity(${item.id}, -1)">-</button>
                    <button onclick="State.updateQuantity(${item.id}, 1)">+</button>
                    <button onclick="State.removeFromCart(${item.id})">Remove</button>
                </div>
            </li>
        `).join('');

        totalEl.textContent = this.formatPrice(State.getTotal());
        if (form) {
            form.querySelector('button').disabled = false;
            form.onsubmit = this.handleCheckout;
        }
    },

    async handleCheckout(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = {
            customer_name: formData.get('name'),
            customer_address: formData.get('address'),
            items: State.cart.map(i => ({ menu_item_id: i.id, quantity: i.quantity }))
        };

        try {
            const order = await api.placeOrder(data);
            State.clearCart();
            window.location.href = `order.html?id=${order.id}`;
        } catch (err) {
            alert(`Order failed: ${err.message}`);
        }
    },

    // Order Details Page
    async loadOrderDetails() {
        const container = document.getElementById('order-details');
        if (!container) return;

        const params = new URLSearchParams(window.location.search);
        const id = params.get('id');
        if (!id) {
            container.innerHTML = '<p class="error">Order ID missing.</p>';
            return;
        }

        try {
            const order = await api.getOrder(id);
            container.innerHTML = `
                <div class="card">
                    <h2>Order #${order.id}</h2>
                    <p><strong>Status:</strong> ${order.status}</p>
                    <p><strong>Customer:</strong> ${order.customer_name}</p>
                    <p><strong>Address:</strong> ${order.customer_address}</p>
                    <hr style="margin: 1rem 0;">
                    <h3>Items</h3>
                    <ul>
                        ${order.items.map(i => `<li>${i.name} x ${i.quantity} - ${this.formatPrice(i.price * i.quantity)}</li>`).join('')}
                    </ul>
                    <h3 class="total-line">Total: ${this.formatPrice(order.total)}</h3>
                    <div style="margin-top: 1rem; text-align: center;">
                        <a href="index.html"><button>Back to Home</button></a>
                    </div>
                </div>
            `;
        } catch (err) {
            container.innerHTML = `<p class="error">Failed to load order: ${err.message}</p>`;
        }
    },

    // Admin Page
    async initAdmin() {
        // Load Restaurants for Select Dropdown
        const select = document.getElementById('restaurant-select');
        if (select) {
            try {
                const restaurants = await api.getRestaurants();
                select.innerHTML = '<option value="">Select Restaurant</option>' +
                    restaurants.map(r => `<option value="${r.id}">${r.name}</option>`).join('');
            } catch (err) {
                console.error('Admin load error', err);
                alert('Failed to load restaurants: ' + err.message); // DEBUG
            }
        }

        // Add Restaurant Form
        const rForm = document.getElementById('add-restaurant-form');
        if (rForm) {
            rForm.onsubmit = async (e) => {
                e.preventDefault();
                const data = Object.fromEntries(new FormData(e.target));
                try {
                    await api.addRestaurant(data);
                    alert('Restaurant Added');
                    e.target.reset();
                    UI.initAdmin(); // Refresh list
                } catch (err) { alert(err.message); }
            };
        }

        // Add Menu Item Form
        const mForm = document.getElementById('add-menu-item-form');
        if (mForm) {
            mForm.onsubmit = async (e) => {
                e.preventDefault();
                const formData = new FormData(e.target);
                const rId = formData.get('restaurant_id');
                const data = {
                    name: formData.get('name'),
                    description: formData.get('description'),
                    price: parseFloat(formData.get('price'))
                };
                try {
                    await api.addMenuItem(rId, data);
                    alert('Menu Item Added');
                    e.target.reset();
                } catch (err) { alert(err.message); }
            };
        }
    },

    renderCartCount() {
        // Optional: Update a cart counter in the header if we add one
    }
};

// Initialize
document.addEventListener('DOMContentLoaded', () => UI.init());
