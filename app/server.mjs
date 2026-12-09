import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, 'public');

const PORT = Number(process.env.PORT || 4173);
const SECRET = process.env.SESSION_SECRET || 'local-dev-secret';

const DEMO_USER = {
  id: 'usr_101',
  name: 'Ritesh Kautkar',
  email: process.env.TEST_USER_EMAIL || 'ritesh@shopdemo.local',
  password: process.env.TEST_USER_PASSWORD || 'Pass@1234',
};

const products = [
  {
    id: 'prod_kb_01',
    name: 'Mechanical Keyboard 75%',
    category: 'Accessories',
    priceInr: 4499,
    stock: 14,
  },
  {
    id: 'prod_ms_02',
    name: 'Wireless Ergonomic Mouse',
    category: 'Accessories',
    priceInr: 1899,
    stock: 28,
  },
  {
    id: 'prod_hd_03',
    name: 'USB-C NVMe SSD 1TB',
    category: 'Storage',
    priceInr: 6999,
    stock: 9,
  },
  {
    id: 'prod_mn_04',
    name: '27-inch IPS Monitor',
    category: 'Displays',
    priceInr: 16499,
    stock: 6,
  },
];

// in-memory store is enough for isolated automation runs
let orders = [
  {
    id: 'ord_seed_1',
    userId: DEMO_USER.id,
    productId: 'prod_ms_02',
    productName: 'Wireless Ergonomic Mouse',
    quantity: 1,
    totalInr: 1899,
    status: 'CONFIRMED',
    createdAt: '2026-12-01T10:00:00.000Z',
  },
];

function signToken(email) {
  const sig = crypto.createHmac('sha256', SECRET).update(email).digest('hex');
  return Buffer.from(`${email}:${sig}`).toString('base64url');
}

function verifyToken(token) {
  if (!token) return null;
  try {
    const decoded = Buffer.from(token, 'base64url').toString('utf8');
    const [email, sig] = decoded.split(':');
    if (!email || !sig) return null;
    const expected = crypto.createHmac('sha256', SECRET).update(email).digest('hex');
    if (sig !== expected) return null;
    return email === DEMO_USER.email ? DEMO_USER : null;
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const map = {};
  for (const part of header.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k) map[k] = decodeURIComponent(rest.join('='));
  }
  return map;
}

function getAuthUser(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const user = verifyToken(authHeader.slice(7).trim());
    if (user) return user;
  }
  const cookies = parseCookies(req);
  return verifyToken(cookies.sid);
}

function sendJson(res, status, data, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    ...extraHeaders,
  });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(res, fileName, contentType) {
  const filePath = path.join(publicDir, fileName);
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  const { pathname } = url;

  if (req.method === 'GET' && pathname === '/health') {
    return sendJson(res, 200, { status: 'ok' });
  }

  // static pages
  if (req.method === 'GET' && pathname === '/') {
    return serveStatic(res, 'index.html', 'text/html; charset=utf-8');
  }
  if (req.method === 'GET' && pathname === '/login') {
    return serveStatic(res, 'login.html', 'text/html; charset=utf-8');
  }
  if (req.method === 'GET' && pathname === '/orders') {
    return serveStatic(res, 'orders.html', 'text/html; charset=utf-8');
  }
  if (req.method === 'GET' && pathname === '/styles.css') {
    return serveStatic(res, 'styles.css', 'text/css; charset=utf-8');
  }

  // auth endpoints
  if (req.method === 'POST' && pathname === '/api/auth/login') {
    try {
      const body = await readJsonBody(req);
      if (body.email !== DEMO_USER.email || body.password !== DEMO_USER.password) {
        return sendJson(res, 401, { error: 'Invalid email or password' });
      }
      const token = signToken(DEMO_USER.email);
      return sendJson(
        res,
        200,
        {
          token,
          user: { id: DEMO_USER.id, name: DEMO_USER.name, email: DEMO_USER.email },
        },
        {
          'Set-Cookie': `sid=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax`,
        }
      );
    } catch {
      return sendJson(res, 400, { error: 'Bad request body' });
    }
  }

  if (req.method === 'POST' && pathname === '/api/auth/logout') {
    return sendJson(
      res,
      200,
      { ok: true },
      { 'Set-Cookie': 'sid=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax' }
    );
  }

  if (req.method === 'GET' && pathname === '/api/auth/me') {
    const user = getAuthUser(req);
    if (!user) return sendJson(res, 401, { error: 'Unauthorized' });
    return sendJson(res, 200, { id: user.id, name: user.name, email: user.email });
  }

  // catalog endpoint
  if (req.method === 'GET' && pathname === '/api/products') {
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();
    const filtered = q
      ? products.filter(
          (p) =>
            p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
        )
      : products;
    return sendJson(res, 200, { items: filtered, total: filtered.length });
  }

  // orders endpoints (protected)
  if (pathname === '/api/orders' && req.method === 'GET') {
    const user = getAuthUser(req);
    if (!user) return sendJson(res, 401, { error: 'Unauthorized' });
    return sendJson(res, 200, { items: orders, total: orders.length });
  }

  if (pathname === '/api/orders' && req.method === 'POST') {
    const user = getAuthUser(req);
    if (!user) return sendJson(res, 401, { error: 'Unauthorized' });

    try {
      const body = await readJsonBody(req);
      const product = products.find((p) => p.id === body.productId);
      const qty = Number(body.quantity || 1);

      if (!product) {
        return sendJson(res, 404, { error: 'Product not found' });
      }
      if (!Number.isInteger(qty) || qty < 1 || qty > 10) {
        return sendJson(res, 400, { error: 'Quantity must be between 1 and 10' });
      }

      const newOrder = {
        id: `ord_${crypto.randomBytes(4).toString('hex')}`,
        userId: user.id,
        productId: product.id,
        productName: product.name,
        quantity: qty,
        totalInr: product.priceInr * qty,
        status: 'CONFIRMED',
        createdAt: new Date().toISOString(),
      };
      orders.unshift(newOrder);
      return sendJson(res, 201, newOrder);
    } catch {
      return sendJson(res, 400, { error: 'Invalid request payload' });
    }
  }

  if (pathname.startsWith('/api/orders/') && req.method === 'DELETE') {
    const user = getAuthUser(req);
    if (!user) return sendJson(res, 401, { error: 'Unauthorized' });

    const id = pathname.replace('/api/orders/', '');
    const before = orders.length;
    orders = orders.filter((o) => o.id !== id);
    if (orders.length === before) {
      return sendJson(res, 404, { error: 'Order not found' });
    }
    res.writeHead(204);
    return res.end();
  }

  return sendJson(res, 404, { error: 'Route not found' });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`ShopDemo app running on http://127.0.0.1:${PORT}`);
});
