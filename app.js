const express = require('express');
const session = require('express-session');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const port = 3000;

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(session({
  secret: 'vulnerable-demo',
  resave: false,
  saveUninitialized: true
}));
app.use(express.static('public'));

// Database connection
const db = new sqlite3.Database('./demo.db');

// Serve HTML pages
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'login.html'));
});

app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'login.html'));
});

app.get('/dashboard', (req, res) => {
  if (!req.session.user) {
    return res.redirect('/login');
  }
  res.sendFile(path.join(__dirname, 'views', 'dashboard.html'));
});

app.get('/search', (req, res) => {
  if (!req.session.user) {
    return res.redirect('/login');
  }
  res.sendFile(path.join(__dirname, 'views', 'search.html'));
});

// VULNERABLE LOGIN - SQL Injection possible
app.post('/login', (req, res) => {
  const { username, password } = req.body;
  
  // VULNERABLE: Direct string concatenation
  const query = `SELECT * FROM users WHERE username = '${username}' AND password = '${password}'`;
  
  console.log('=== VULNERABLE QUERY ===');
  console.log('Executed SQL:', query);
  
  db.get(query, (err, user) => {
    if (err) {
      console.error('Database error:', err);
      return res.send(`
        <html>
          <body>
            <h2>Login Failed</h2>
            <p>Error: ${err.message}</p>
            <a href="/login">Try Again</a>
          </body>
        </html>
      `);
    }
    
    if (user) {
      req.session.user = user;
      req.session.query = query;
      res.send(`
        <html>
          <body>
            <h2>✅ Login Successful (VULNERABLE VERSION)</h2>
            <p>Welcome, ${user.username}!</p>
            <p><strong>Executed SQL Query:</strong></p>
            <pre style="background:#f0f0f0;padding:10px;border-left:3px solid red;">${query}</pre>
            <a href="/dashboard">Go to Dashboard</a>
            <br><br>
            <a href="/search">Search Products</a>
            <br><br>
            <a href="/login">Logout</a>
          </body>
        </html>
      `);
    } else {
      res.send(`
        <html>
          <body>
            <h2>❌ Login Failed</h2>
            <p>Invalid credentials!</p>
            <p><strong>Executed SQL Query:</strong></p>
            <pre style="background:#f0f0f0;padding:10px;">${query}</pre>
            <a href="/login">Try Again</a>
          </body>
        </html>
      `);
    }
  });
});

// VULNERABLE SEARCH - SQL Injection possible
app.post('/search', (req, res) => {
  if (!req.session.user) {
    return res.redirect('/login');
  }
  
  const { searchTerm } = req.body;
  
  // VULNERABLE: Direct string concatenation
  const query = `SELECT * FROM products WHERE name LIKE '%${searchTerm}%' OR description LIKE '%${searchTerm}%'`;
  
  console.log('=== VULNERABLE SEARCH QUERY ===');
  console.log('Executed SQL:', query);
  
  db.all(query, (err, products) => {
    if (err) {
      console.error('Database error:', err);
      return res.send(`
        <html>
          <body>
            <h2>Search Error</h2>
            <p>Error: ${err.message}</p>
            <a href="/search">Back to Search</a>
          </body>
        </html>
      `);
    }
    
    let resultsHtml = '';
    if (products && products.length > 0) {
      resultsHtml = '<table border="1" cellpadding="10" style="border-collapse: collapse;">';
      resultsHtml += '<tr><th>ID</th><th>Name</th><th>Price</th><th>Description</th></tr>';
      products.forEach(product => {
        resultsHtml += `<tr>
          <td>${product.id}</td>
          <td>${product.name}</td>
          <td>$${product.price}</td>
          <td>${product.description}</td>
        </tr>`;
      });
      resultsHtml += '</table>';
    } else {
      resultsHtml = '<p>No products found.</p>';
    }
    
    res.send(`
      <html>
        <head>
          <style>
            body { font-family: Arial; padding: 20px; }
            pre { background: #f0f0f0; padding: 10px; border-left: 3px solid red; overflow-x: auto; }
            table { margin-top: 20px; }
            .warning { background: #ffeb3b; padding: 10px; margin: 10px 0; }
          </style>
        </head>
        <body>
          <h2>🔍 Search Results (VULNERABLE VERSION)</h2>
          <div class="warning">
            <strong>⚠️ VULNERABLE QUERY EXECUTED:</strong>
            <pre>${query}</pre>
          </div>
          <h3>Found ${products ? products.length : 0} product(s):</h3>
          ${resultsHtml}
          <br>
          <a href="/search">New Search</a> | 
          <a href="/dashboard">Dashboard</a> | 
          <a href="/login">Logout</a>
        </body>
      </html>
    `);
  });
});

app.listen(port, () => {
  console.log(`🚨 VULNERABLE server running at http://localhost:${port}`);
  console.log('\n=== SQL INJECTION DEMO ===');
  console.log('Try these attacks:');
  console.log('1. Login Bypass: Username: \' OR \'1\'=\'1\' -- , Password: anything');
  console.log('2. Data Leakage: Search: \' OR \'1\'=\'1');
  console.log('\nCheck console for actual SQL queries being executed!\n');
});