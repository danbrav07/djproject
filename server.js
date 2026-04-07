import { createRequire } from 'module';
const require = createRequire(import.meta.url);

const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const path = require('path');
const otplib = require('otplib');
const QRCode = require('qrcode');

const app = express();
const port = 3001;

app.use(cors());
app.use(express.json());

// Initialize SQLite database
const db = new Database('dj_platform.db', { verbose: console.log });

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    name TEXT,
    role TEXT DEFAULT 'user',
    settings TEXT DEFAULT '{}',
    twoFactorSecret TEXT,
    twoFactorEnabled INTEGER DEFAULT 0,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS sites (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    url TEXT,
    adminUrl TEXT,
    adminLogin TEXT,
    adminPassword TEXT,
    ip TEXT,
    hosting TEXT,
    status TEXT,
    ssl TEXT,
    expires TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS passwords (
    id TEXT PRIMARY KEY,
    service TEXT NOT NULL,
    login TEXT,
    domain TEXT,
    password TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS cloudflare (
    id TEXT PRIMARY KEY,
    domain TEXT NOT NULL,
    plan TEXT,
    status TEXT,
    requests TEXT,
    bandwidth TEXT,
    threats INTEGER,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    sites INTEGER DEFAULT 0,
    updated TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Migrate existing databases
try { db.prepare('ALTER TABLE users ADD COLUMN settings TEXT DEFAULT "{}"').run(); } catch (e) {}
try { db.prepare('ALTER TABLE users ADD COLUMN twoFactorSecret TEXT').run(); } catch (e) {}
try { db.prepare('ALTER TABLE users ADD COLUMN twoFactorEnabled INTEGER DEFAULT 0').run(); } catch (e) {}
try { db.prepare('ALTER TABLE users ADD COLUMN role TEXT DEFAULT "user"').run(); } catch (e) {}
try { db.prepare('ALTER TABLE sites ADD COLUMN url TEXT').run(); } catch (e) {}
try { db.prepare('ALTER TABLE sites ADD COLUMN adminUrl TEXT').run(); } catch (e) {}
try { db.prepare('ALTER TABLE sites ADD COLUMN adminLogin TEXT').run(); } catch (e) {}
try { db.prepare('ALTER TABLE sites ADD COLUMN adminPassword TEXT').run(); } catch (e) {}

// Admin-only collections
const adminCollections = ['passwords', 'cloudflare', 'projects', 'users'];

function checkAdmin(req, res, collection) {
  const sessionUserId = req.headers['x-user-id'];
  
  if (adminCollections.includes(collection)) {
    if (!sessionUserId) {
      res.status(403).json({ error: 'Authentication required' });
      return false;
    }
    
    const u = db.prepare('SELECT role FROM users WHERE id = ?').get(sessionUserId);
    
    // Exception: Users can access/update their own profile
    const targetId = req.params.id;
    if (collection === 'users' && targetId === sessionUserId) {
      return true; 
    }

    if (!u || u.role !== 'admin') {
      res.status(403).json({ error: 'Access denied' });
      return false;
    }
  }
  return true;
}

// API Routes
app.get('/api/:collection', (req, res) => {
  const { collection } = req.params;
  if (!checkAdmin(req, res, collection)) return;
  try {
    const rows = db.prepare(`SELECT * FROM ${collection}`).all();
    res.json(rows.map(row => {
      if (row.settings) row.settings = JSON.parse(row.settings);
      return row;
    }));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/:collection', (req, res) => {
  const { collection } = req.params;
  if (!checkAdmin(req, res, collection)) return;
  const data = req.body;
  if (!data.id) data.id = Math.random().toString(36).substr(2, 9);

  const insertData = { ...data };
  if (insertData.settings) insertData.settings = JSON.stringify(insertData.settings);

  const columns = Object.keys(insertData).join(', ');
  const values = Object.values(insertData);
  const placeholders = values.map(() => '?').join(', ');

  try {
    db.prepare(`INSERT OR REPLACE INTO ${collection} (${columns}) VALUES (${placeholders})`).run(...values);
    res.json({ id: data.id, ...data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/users/:id', (req, res) => {
  const { id } = req.params;
  if (!checkAdmin(req, res, 'users')) return;
  const { name, email, settings } = req.body;
  try {
    db.prepare('UPDATE users SET name = ?, email = ?, settings = ? WHERE id = ?')
      .run(name, email, JSON.stringify(settings || {}), id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/:collection/:id', (req, res) => {
  const { collection, id } = req.params;
  if (!checkAdmin(req, res, collection)) return;
  try {
    db.prepare(`DELETE FROM ${collection} WHERE id = ?`).run(id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2FA Routes
app.post('/api/2fa/generate', (req, res) => {

  try {
    const { userId, email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const secret = otplib.generateSecret();
    const otpauthUri = otplib.generateURI({
      secret,
      accountName: email,
      issuer: 'DJ Platform',
      type: 'totp',
    });

    QRCode.toDataURL(otpauthUri, (err, imageUrl) => {
      if (err) {
        console.error('QR error:', err);
        return res.status(500).json({ error: 'QR generation failed' });
      }
      res.json({ secret, qr: imageUrl });
    });
  } catch (err) {
    console.error('2FA generate error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/2fa/verify', (req, res) => {
  try {
    const { userId, secret, token } = req.body;
    const isValid = otplib.verify({ secret, token });
    if (isValid) {
      db.prepare('UPDATE users SET twoFactorSecret = ?, twoFactorEnabled = 1 WHERE id = ?').run(secret, userId);
      res.json({ success: true });
    } else {
      res.status(400).json({ success: false, message: 'Invalid code' });
    }
  } catch (err) {
    console.error('2FA verify error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Auth Routes
app.post('/api/auth/login', (req, res) => {
  const { email, password, token } = req.body;
  const user = db.prepare('SELECT id, email, name, role, settings, twoFactorSecret, twoFactorEnabled FROM users WHERE email = ? AND password = ?').get(email, password);

  if (!user) return res.status(401).json({ success: false, message: 'Invalid credentials' });

  if (user.twoFactorEnabled) {
    if (!token) {
      return res.json({ success: false, require2FA: true, userId: user.id });
    }
    const isValid = otplib.verify({ secret: user.twoFactorSecret, token });
    if (!isValid) return res.status(401).json({ success: false, message: 'Invalid 2FA code' });
  }

  if (user.settings) user.settings = JSON.parse(user.settings);
  delete user.twoFactorSecret;
  res.json({ success: true, user });
});

app.post('/api/auth/register', (req, res) => {
  const { email, password, name } = req.body;
  const id = Math.random().toString(36).substr(2, 9);
  try {
    db.prepare('INSERT INTO users (id, email, password, name) VALUES (?, ?, ?, ?)').run(id, email, password, name);
    res.json({ success: true, user: { id, email, name, settings: {} } });
  } catch (err) {
    res.status(400).json({ success: false, message: 'User already exists' });
  }
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Server running at http://localhost:${port}`);
});
