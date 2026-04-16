const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');

const db = new sqlite3.Database('./demo.db');

// Create tables
db.serialize(() => {
  // Drop existing tables
  db.run("DROP TABLE IF EXISTS users");
  db.run("DROP TABLE IF EXISTS products");
  
  // Create users table
  db.run(`
    CREATE TABLE users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL,
      password TEXT NOT NULL
    )
  `);
  
  // Create products table
  db.run(`
    CREATE TABLE products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      price REAL NOT NULL,
      description TEXT
    )
  `);
  
  // Insert sample users (using bcrypt for secure version)
  const users = [
    { username: 'admin', password: 'admin123' },
    { username: 'user', password: 'user123' }
  ];
  
  users.forEach(user => {
    // Store plain password for vulnerable version
    db.run("INSERT INTO users (username, password) VALUES (?, ?)", 
      [user.username, user.password]);
    
    // Also store hashed password for secure version
    bcrypt.hash(user.password, 10, (err, hash) => {
      if (!err) {
        db.run("UPDATE users SET password = ? WHERE username = ?", [hash, user.username]);
      }
    });
  });
  
  // Insert sample products
  const products = [
    { name: 'Laptop', price: 999.99, description: 'High-performance laptop' },
    { name: 'Smartphone', price: 599.99, description: 'Latest model smartphone' },
    { name: 'Headphones', price: 89.99, description: 'Noise-cancelling headphones' },
    { name: 'Monitor', price: 299.99, description: '27-inch 4K monitor' },
    { name: 'Keyboard', price: 49.99, description: 'Mechanical keyboard' }
  ];
  
  products.forEach(product => {
    db.run("INSERT INTO products (name, price, description) VALUES (?, ?, ?)",
      [product.name, product.price, product.description]);
  });
  
  console.log("Database initialized with sample data!");
});

db.close();
