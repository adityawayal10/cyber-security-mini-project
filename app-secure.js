const express = require('express');
const session = require('express-session');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const path = require('path');

const app = express();
const port = 3001;

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(session({
  secret: 'secure-demo',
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

// SECURE LOGIN - Using parameterized queries
app.post('/login', (req, res) => {
  const { username, password } = req.body;
  
  // Input validation
  if (!username || !password || username.length > 50 || password.length > 100) {
    return res.send(`
      <html>
        <body>
          <h2>❌ Login Failed</h2>
          <p>Invalid input length or empty fields!</p>
          <a href="/login">Try Again</a>
        </body>
      </html>
    `);
  }
  
  // SECURE: Using parameterized query
  const query = `SELECT * FROM users WHERE username = ?`;
  
  console.log('=== SECURE QUERY ===');
  console.log('Executed SQL (parameterized):', query);
  console.log('Parameter:', username);
  
  db.get(query, [username], async (err, user) => {
    if (err) {
      console.error('Database error:', err);
      return res.send(`
        <html>
          <body>
            <h2>Login Error</h2>
            <p>An error occurred. Please try again.</p>
            <a href="/login">Try Again</a>
          </body>
        </html>
      `);
    }
    
    if (user) {
      // Compare password with hash
      const validPassword = await bcrypt.compare(password, user.password);
      
      if (validPassword) {
        req.session.user = { id: user.id, username: user.username };
        res.send(`
          <html>
            <body>
              <h2>✅ Login Successful (SECURE VERSION)</h2>
              <p>Welcome, ${user.username}!</p>
              <p><strong>Executed SQL Query:</strong></p>
              <pre style="background:#f0f0f0;padding:10px;border-left:3px solid green;">${query} [Parameter: ${username}]</pre>
              <p><strong>✅ SQL Injection prevented! Parameterized query used.</strong></p>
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
              <a href="/login">Try Again</a>
            </body>
          </html>
        `);
      }
    } else {
      res.send(`
        <html>
          <body>
            <h2>❌ Login Failed</h2>
            <p>Invalid credentials!</p>
            <a href="/login">Try Again</a>
          </body>
        </html>
      `);
    }
  });
});

// SECURE SEARCH - Using parameterized queries
app.post('/search', (req, res) => {
  if (!req.session.user) {
    return res.redirect('/login');
  }
  
  let { searchTerm } = req.body;
  
  // Input validation and sanitization
  if (!searchTerm) {
    searchTerm = '';
  }
  
  // Limit input length and escape special characters
  if (searchTerm.length > 100) {
    return res.send(`
      <html>
        <body>
          <h2>Search Error</h2>
          <p>Search term too long (max 100 characters)!</p>
          <a href="/search">Back to Search</a>
        </body>
      </html>
    `);
  }
  
  // Escape any remaining special characters for display
  const safeSearchTerm = searchTerm.replace(/[&<>]/g, function(m) {
    if (m === '&') return '&amp;';
    if (m === '<') return '&lt;';
    if (m === '>') return '&gt;';
    return m;
  });
  
  // SECURE: Using parameterized query
  const query = `SELECT * FROM products WHERE name LIKE ? OR description LIKE ?`;
  const searchPattern = `%${searchTerm}%`;
  
  console.log('=== SECURE SEARCH QUERY ===');
  console.log('Executed SQL (parameterized):', query);
  console.log('Parameter:', searchPattern);
  
  db.all(query, [searchPattern, searchPattern], (err, products) => {
    if (err) {
      console.error('Database error:', err);
      return res.send(`
        <html>
          <body>
            <h2>Search Error</h2>
            <p>An error occurred. Please try again.</p>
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
            pre { background: #f0f0f0; padding: 10px; border-left: 3px solid green; overflow-x: auto; }
            table { margin-top: 20px; }
            .secure { background: #d4edda; padding: 10px; margin: 10px 0; border-left: 3px solid green; }
          </style>
        </head>
        <body>
          <h2>🔍 Search Results (SECURE VERSION)</h2>
          <div class="secure">
            <strong>✅ SECURE QUERY EXECUTED (Parameterized):</strong>
            <pre>${query}</pre>
            <p><strong>Search term:</strong> ${safeSearchTerm}</p>
            <p><strong>✅ SQL Injection prevented! Input treated as data, not code.</strong></p>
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
  console.log(`🔒 SECURE server running at http://localhost:${port}`);
  console.log('\n=== SECURE VERSION ===');
  console.log('SQL Injection attempts will FAIL!');
  console.log('Using: Parameterized queries + Input validation + Password hashing\n');
});