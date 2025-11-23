DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS menu_items;
DROP TABLE IF EXISTS restaurants;

CREATE TABLE restaurants (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    address VARCHAR(255) NOT NULL,
    phone VARCHAR(50)
);

CREATE TABLE menu_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    restaurant_id INT NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(id)
);

CREATE TABLE orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    customer_name VARCHAR(255) NOT NULL,
    customer_address VARCHAR(255) NOT NULL,
    total DECIMAL(10, 2) NOT NULL,
    status VARCHAR(50) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    menu_item_id INT NOT NULL,
    quantity INT NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id),
    FOREIGN KEY (menu_item_id) REFERENCES menu_items(id)
);

-- Seed Data
INSERT INTO restaurants (name, address, phone) VALUES
('Burger King', '123 Burger Lane', '555-0101'),
('Pizza Hut', '456 Pizza Way', '555-0102'),
('Sushi World', '789 Sushi Blvd', '555-0103');

INSERT INTO menu_items (restaurant_id, name, description, price) VALUES
(1, 'Whopper', 'Flame-grilled beef patty', 5.99),
(1, 'Fries', 'Crispy golden fries', 2.99),
(2, 'Pepperoni Pizza', 'Large pepperoni pizza', 12.99),
(2, 'Breadsticks', 'Garlic butter breadsticks', 4.99),
(3, 'California Roll', 'Crab, avocado, cucumber', 6.99),
(3, 'Spicy Tuna Roll', 'Tuna, spicy mayo', 7.99);
