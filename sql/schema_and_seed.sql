CREATE DATABASE IF NOT EXISTS productdb;
CREATE DATABASE IF NOT EXISTS userdb;
CREATE DATABASE IF NOT EXISTS orderdb;
CREATE DATABASE IF NOT EXISTS paymentdb;

USE productdb;
CREATE TABLE IF NOT EXISTS products (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description VARCHAR(1000),
    price DOUBLE NOT NULL,
    quantity INT NOT NULL
);

INSERT INTO products (name, description, price, quantity)
SELECT * FROM (
    SELECT 'Laptop' AS name, 'Dell Inspiron Laptop' AS description, 55000.0 AS price, 10 AS quantity
    UNION ALL SELECT 'Smartphone', 'Samsung Galaxy 5G Smartphone', 32000.0, 25
    UNION ALL SELECT 'Wireless Headphones', 'Sony Noise Cancelling Headphones', 12000.0, 30
    UNION ALL SELECT 'Smart Watch', 'Fitness Tracker with AMOLED Display', 4500.0, 40
    UNION ALL SELECT 'Mechanical Keyboard', 'Backlit USB-C Mechanical Keyboard', 3500.0, 20
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM products LIMIT 1);

USE userdb;
CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(255),
    address VARCHAR(500),
    role VARCHAR(255) NOT NULL DEFAULT 'CUSTOMER',
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
);

USE orderdb;
CREATE TABLE IF NOT EXISTS orders (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_number VARCHAR(255) NOT NULL UNIQUE,
    user_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    product_name VARCHAR(255) NOT NULL,
    quantity INT NOT NULL,
    unit_price DOUBLE NOT NULL,
    total_amount DOUBLE NOT NULL,
    status VARCHAR(50) NOT NULL,
    payment_id BIGINT NULL,
    transaction_id VARCHAR(255) NULL,
    shipping_address VARCHAR(500),
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)
);

USE paymentdb;
CREATE TABLE IF NOT EXISTS payments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    transaction_id VARCHAR(255) NOT NULL UNIQUE,
    order_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    amount DOUBLE NOT NULL,
    payment_method VARCHAR(50) NOT NULL,
    status VARCHAR(50) NOT NULL,
    payment_date DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
);
