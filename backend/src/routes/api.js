const express = require('express');
const router = express.Router();
const db = require('../db');

// --- Helpers ---
const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};

// --- Routes ---

// Health Check
router.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 1. Get All Restaurants
router.get('/restaurants', asyncHandler(async (req, res) => {
    const [rows] = await db.query('SELECT * FROM restaurants');
    res.json(rows);
}));

// 2. Add New Restaurant
router.post('/restaurants', asyncHandler(async (req, res) => {
    const { name, address, phone } = req.body;
    if (!name || !address) {
        return res.status(400).json({ error: 'Name and address are required' });
    }

    const [result] = await db.query(
        'INSERT INTO restaurants (name, address, phone) VALUES (?, ?, ?)',
        [name, address, phone]
    );
    res.status(201).json({ id: result.insertId, message: 'Restaurant added successfully' });
}));

// 3. Get Menu for a Restaurant
router.get('/restaurants/:id/menu', asyncHandler(async (req, res) => {
    const restaurantId = parseInt(req.params.id, 10);
    if (isNaN(restaurantId)) {
        return res.status(400).json({ error: 'Invalid restaurant ID' });
    }
    const [rows] = await db.query('SELECT * FROM menu_items WHERE restaurant_id = ?', [restaurantId]);
    res.json(rows);
}));

// 4. Add Menu Item to Restaurant
router.post('/restaurants/:id/menu', asyncHandler(async (req, res) => {
    const restaurantId = req.params.id;
    const { name, description, price } = req.body;

    if (!name || !price) {
        return res.status(400).json({ error: 'Name and price are required' });
    }

    const [result] = await db.query(
        'INSERT INTO menu_items (restaurant_id, name, description, price) VALUES (?, ?, ?, ?)',
        [restaurantId, name, description, price]
    );
    res.status(201).json({ id: result.insertId, message: 'Menu item added successfully' });
}));

// 5. Place Order
router.post('/orders', asyncHandler(async (req, res) => {
    const { customer_name, customer_address, items } = req.body;

    if (!customer_name || !customer_address || !items || items.length === 0) {
        return res.status(400).json({ error: 'Missing required fields (name, address, items)' });
    }

    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        // Calculate total and verify items
        let total = 0;
        const orderItems = [];

        for (const item of items) {
            const [rows] = await connection.query('SELECT price, name FROM menu_items WHERE id = ?', [item.menu_item_id]);
            if (rows.length === 0) {
                throw new Error(`Menu item ID ${item.menu_item_id} not found`);
            }
            const price = parseFloat(rows[0].price);
            total += price * item.quantity;
            orderItems.push({
                menu_item_id: item.menu_item_id,
                quantity: item.quantity,
                price: price
            });
        }

        // Insert Order
        const [orderResult] = await connection.query(
            'INSERT INTO orders (customer_name, customer_address, total, status) VALUES (?, ?, ?, ?)',
            [customer_name, customer_address, total, 'pending']
        );
        const orderId = orderResult.insertId;

        // Insert Order Items
        for (const item of orderItems) {
            await connection.query(
                'INSERT INTO order_items (order_id, menu_item_id, quantity, price) VALUES (?, ?, ?, ?)',
                [orderId, item.menu_item_id, item.quantity, item.price]
            );
        }

        await connection.commit();
        res.status(201).json({ id: orderId, message: 'Order placed successfully', total });
    } catch (err) {
        await connection.rollback();
        throw err; // Passed to global error handler
    } finally {
        connection.release();
    }
}));

// 6. Get Order Details
router.get('/orders/:id', asyncHandler(async (req, res) => {
    const orderId = req.params.id;

    // Get Order
    const [orderRows] = await db.query('SELECT * FROM orders WHERE id = ?', [orderId]);
    if (orderRows.length === 0) {
        return res.status(404).json({ error: 'Order not found' });
    }
    const order = orderRows[0];

    // Get Items
    const [itemRows] = await db.query(`
        SELECT oi.quantity, oi.price, mi.name 
        FROM order_items oi
        JOIN menu_items mi ON oi.menu_item_id = mi.id
        WHERE oi.order_id = ?
    `, [orderId]);

    order.items = itemRows;
    res.json(order);
}));

module.exports = router;
