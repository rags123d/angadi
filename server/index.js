import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createInitialDb, DEFAULT_SETTINGS, hashPassword, verifyPassword } from './seed.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'store.json');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

const VALID_STATUSES = ['Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];

function ensureDb() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_PATH)) {
    const initial = createInitialDb();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    // Graceful migration for existing store.json files
    if (!parsed.settings) {
      parsed.settings = structuredClone(DEFAULT_SETTINGS);
    } else {
      parsed.settings = {
        ...structuredClone(DEFAULT_SETTINGS),
        ...parsed.settings,
        payments: {
          ...structuredClone(DEFAULT_SETTINGS.payments),
          ...(parsed.settings.payments || {}),
        },
      };
    }
    if (Array.isArray(parsed.promos)) {
      parsed.promos = parsed.promos.map((p, idx) => ({
        id: p.id || `pr-${idx}-${p.code.toLowerCase()}`,
        active: p.active !== false,
        ...p,
      }));
    }
    return parsed;
  } catch {
    const initial = createInitialDb();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
}

let db = ensureDb();

function saveDb() {
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, ...safe } = user;
  return safe;
}

function getAuthUser(req) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  if (!token) return null;
  const userId = db.sessions[token];
  if (!userId) return null;
  return db.users.find((u) => u.id === userId) || null;
}

function evaluatePromo(codeRaw, subtotal) {
  const code = String(codeRaw || '').trim().toUpperCase();
  if (!code) return null;
  const promo = db.promos.find((p) => p.code.toUpperCase() === code && p.active !== false);
  if (!promo) return { error: `Promo code "${code}" is invalid or inactive.` };
  if (subtotal < (promo.minSubtotal || 0)) {
    return { error: `Code "${code}" requires a minimum subtotal of ₹${promo.minSubtotal}.` };
  }
  let discount = 0;
  if (promo.type === 'percent') {
    discount = Number(((subtotal * promo.value) / 100).toFixed(2));
  } else if (promo.type === 'fixed') {
    discount = Math.min(subtotal, promo.value);
  }
  return {
    code: promo.code,
    description: promo.description,
    discount,
    freeShipping: Boolean(promo.freeShipping),
  };
}

function getShippingRates() {
  const s = db.settings;
  return {
    standard: { label: 'Standard Shipping', price: Number(s.standardShippingFee ?? 49), freeOver: Number(s.freeShippingThreshold ?? 750), days: 5 },
    express: { label: 'Express Shipping', price: Number(s.expressShippingFee ?? 99), freeOver: Infinity, days: 2 },
    overnight: { label: 'Next-Day Priority', price: Number(s.overnightShippingFee ?? 149), freeOver: Infinity, days: 1 },
  };
}

function calcOrderPricing(subtotal, deliveryMethod, promoCode, paymentMethod) {
  const rates = getShippingRates();
  const methodKey = rates[deliveryMethod] ? deliveryMethod : 'standard';
  const rate = rates[methodKey];
  const promo = promoCode ? evaluatePromo(promoCode, subtotal) : null;
  const validPromo = promo && !promo.error ? promo : null;
  const discount = validPromo ? validPromo.discount : 0;
  const discountedSubtotal = Math.max(0, subtotal - discount);

  let shippingFee = rate.price;
  if (methodKey === 'standard' && (subtotal >= rate.freeOver || validPromo?.freeShipping)) {
    shippingFee = 0;
  } else if (validPromo?.freeShipping && methodKey !== 'overnight') {
    shippingFee = 0;
  }

  const codFee =
    paymentMethod === 'cod' ? Math.max(0, Number(db.settings.payments?.codFee || 0)) : 0;
  const taxRate = Number(db.settings.taxRate ?? 0.05);
  const tax = Number((discountedSubtotal * taxRate).toFixed(2));
  const total = Number((discountedSubtotal + shippingFee + codFee + tax).toFixed(2));

  return {
    deliveryMethod: methodKey,
    subtotal: Number(subtotal.toFixed(2)),
    discount: Number(discount.toFixed(2)),
    shippingFee: Number((shippingFee + codFee).toFixed(2)),
    tax,
    total,
    promoCode: validPromo ? validPromo.code : null,
    days: rate.days,
  };
}

function getAllCategories() {
  const set = new Set(db.settings.categories || []);
  for (const p of db.products) {
    if (p.category) set.add(p.category);
  }
  return Array.from(set);
}

const app = express();
app.use(express.json({ limit: '2mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    brand: db.settings.storeName,
    products: db.products.length,
    orders: db.orders.length,
  });
});

// Public store config (name, shipping, tax, enabled payment gateways, categories, active promos)
app.get('/api/config', (_req, res) => {
  const categories = getAllCategories();
  const activePromos = db.promos
    .filter((p) => p.active !== false)
    .map((p) => ({
      code: p.code,
      description: p.description,
      minSubtotal: p.minSubtotal,
    }));
  res.json({
    settings: { ...db.settings, categories },
    activePromos,
  });
});

// Products list with filtering & sorting
app.get('/api/products', (req, res) => {
  const { category, q, sort, inStock, minRating } = req.query;
  let items = [...db.products];

  if (category && category !== 'All') {
    items = items.filter((p) => p.category.toLowerCase() === String(category).toLowerCase());
  }
  if (q) {
    const query = String(q).toLowerCase().trim();
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        (p.brand && p.brand.toLowerCase().includes(query)) ||
        (p.nameKn && p.nameKn.toLowerCase().includes(query)) ||
        p.tagline.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query)
    );
  }
  if (inStock === 'true') {
    items = items.filter((p) => p.stock > 0);
  }
  if (minRating) {
    const min = Number(minRating);
    if (!Number.isNaN(min)) items = items.filter((p) => p.rating >= min);
  }

  switch (sort) {
    case 'price-asc':
      items.sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      items.sort((a, b) => b.price - a.price);
      break;
    case 'rating':
      items.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
      break;
    case 'newest':
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      break;
    default:
      items.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  }

  res.json({ products: items });
});

app.get('/api/products/:id', (req, res) => {
  const product = db.products.find((p) => p.id === req.params.id || p.slug === req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json({ product });
});

app.post('/api/products/:id/reviews', (req, res) => {
  const product = db.products.find((p) => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  const { author, rating, title, comment } = req.body || {};
  const numericRating = Number(rating);
  if (!author || !String(author).trim()) return res.status(400).json({ error: 'Name is required' });
  if (!comment || !String(comment).trim()) return res.status(400).json({ error: 'Review comment is required' });
  if (Number.isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5' });
  }

  const user = getAuthUser(req);
  const review = {
    id: `r-${crypto.randomBytes(4).toString('hex')}`,
    author: String(author).trim().slice(0, 60),
    rating: Math.round(numericRating),
    title: String(title || 'Verified Review').trim().slice(0, 100),
    comment: String(comment).trim().slice(0, 800),
    createdAt: new Date().toISOString(),
    verified: Boolean(user),
  };

  product.reviews.unshift(review);
  const sum = product.reviews.reduce((acc, r) => acc + r.rating, 0);
  product.reviewCount = product.reviews.length;
  product.rating = Number((sum / product.reviews.length).toFixed(1));
  saveDb();

  res.status(201).json({ product, review });
});

app.post('/api/promos/validate', (req, res) => {
  const { code, subtotal } = req.body || {};
  const result = evaluatePromo(code, Number(subtotal) || 0);
  if (!result) return res.status(400).json({ error: 'Please enter a promo code.' });
  if (result.error) return res.status(400).json({ error: result.error });
  res.json({ promo: result });
});

// Auth endpoints
app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!name || String(name).trim().length < 2) {
    return res.status(400).json({ error: 'Please enter your full name.' });
  }
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (!password || String(password).length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }
  if (db.users.some((u) => u.email === cleanEmail)) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const user = {
    id: `u-${crypto.randomBytes(5).toString('hex')}`,
    name: String(name).trim(),
    email: cleanEmail,
    passwordHash: hashPassword(String(password)),
    role: 'customer',
    savedAddress: { fullName: String(name).trim(), email: cleanEmail, country: 'India' },
    createdAt: new Date().toISOString(),
  };

  db.users.push(user);
  const token = crypto.randomBytes(24).toString('hex');
  db.sessions[token] = user.id;
  saveDb();

  res.status(201).json({ token, user: sanitizeUser(user) });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  const user = db.users.find((u) => u.email === cleanEmail);
  if (!user || !verifyPassword(String(password || ''), user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = crypto.randomBytes(24).toString('hex');
  db.sessions[token] = user.id;
  saveDb();

  res.json({ token, user: sanitizeUser(user) });
});

app.post('/api/auth/logout', (req, res) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  if (token && db.sessions[token]) {
    delete db.sessions[token];
    saveDb();
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Not authenticated' });
  res.json({ user: sanitizeUser(user) });
});

app.put('/api/auth/profile', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Not authenticated' });
  const { name, savedAddress } = req.body || {};
  if (name && String(name).trim().length >= 2) user.name = String(name).trim();
  if (savedAddress && typeof savedAddress === 'object') {
    user.savedAddress = { ...user.savedAddress, ...savedAddress, email: user.email };
  }
  saveDb();
  res.json({ user: sanitizeUser(user) });
});

// Place order
app.post('/api/orders', (req, res) => {
  const user = getAuthUser(req);
  const { items, shippingAddress, deliveryMethod, paymentMethod, paymentSummary, promoCode, saveAddress } = req.body || {};

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Your cart is empty.' });
  }

  const requiredFields = ['fullName', 'email', 'phone', 'street', 'city', 'state', 'postalCode', 'country'];
  for (const field of requiredFields) {
    if (!shippingAddress || !String(shippingAddress[field] || '').trim()) {
      return res.status(400).json({ error: `Missing required shipping field: ${field}` });
    }
  }

  if (!['card', 'upi', 'cod'].includes(paymentMethod)) {
    return res.status(400).json({ error: 'Invalid payment method.' });
  }

  const pSettings = db.settings.payments;
  if (paymentMethod === 'upi' && !pSettings.upiEnabled) {
    return res.status(400).json({ error: 'UPI payments are currently disabled.' });
  }
  if (paymentMethod === 'card' && !pSettings.cardEnabled) {
    return res.status(400).json({ error: 'Card payments are currently disabled.' });
  }
  if (paymentMethod === 'cod' && !pSettings.codEnabled) {
    return res.status(400).json({ error: 'Cash on Delivery is currently disabled.' });
  }

  const verifiedItems = [];
  let subtotal = 0;

  for (const item of items) {
    const product = db.products.find((p) => p.id === item.productId);
    if (!product) return res.status(400).json({ error: `Product not found: ${item.productId}` });
    const qty = Math.floor(Number(item.quantity));
    if (!qty || qty < 1) return res.status(400).json({ error: `Invalid quantity for ${product.name}` });
    if (product.stock < qty) {
      return res.status(409).json({
        error: `Only ${product.stock} left in stock for ${product.name}.`,
      });
    }

    const matchedVariant = item.variant
      ? (product.variants || []).find((v) => v.label === item.variant)
      : (product.variants || [])[0];
    const unitPrice = matchedVariant ? matchedVariant.price : product.price;

    subtotal += unitPrice * qty;
    verifiedItems.push({
      productId: product.id,
      name: product.name,
      image: product.image,
      price: unitPrice,
      quantity: qty,
      variant: matchedVariant ? matchedVariant.label : item.variant || undefined,
    });
  }

  const pricing = calcOrderPricing(subtotal, deliveryMethod, promoCode, paymentMethod);

  for (const item of verifiedItems) {
    const product = db.products.find((p) => p.id === item.productId);
    product.stock -= item.quantity;
  }

  const cleanEmail = String(shippingAddress.email).trim().toLowerCase();
  const prefix = (db.settings.storeName || 'ST').replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase() || 'ST';
  const orderId = `${prefix}-2026-${db.orderCounter++}`;
  const now = new Date().toISOString();
  const estDelivery = new Date(Date.now() + pricing.days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const defaultSummary =
    paymentMethod === 'cod'
      ? 'Cash on Delivery'
      : paymentMethod === 'upi'
        ? `UPI (${pSettings.provider})`
        : `Card (${pSettings.provider})`;

  const order = {
    id: orderId,
    userId: user ? user.id : null,
    customerEmail: cleanEmail,
    items: verifiedItems,
    shippingAddress: {
      fullName: String(shippingAddress.fullName).trim(),
      email: cleanEmail,
      phone: String(shippingAddress.phone).trim(),
      street: String(shippingAddress.street).trim(),
      city: String(shippingAddress.city).trim(),
      state: String(shippingAddress.state).trim(),
      postalCode: String(shippingAddress.postalCode).trim(),
      country: String(shippingAddress.country).trim(),
    },
    deliveryMethod: pricing.deliveryMethod,
    paymentMethod,
    paymentSummary: String(paymentSummary || defaultSummary).slice(0, 60),
    promoCode: pricing.promoCode,
    subtotal: pricing.subtotal,
    discount: pricing.discount,
    shippingFee: pricing.shippingFee,
    tax: pricing.tax,
    total: pricing.total,
    status: 'Confirmed',
    statusHistory: [
      { status: 'Placed', at: now, note: 'Order received' },
      {
        status: 'Confirmed',
        at: now,
        note:
          paymentMethod === 'cod'
            ? 'Cash on delivery confirmed'
            : `Verified via ${pSettings.provider.toUpperCase()} (${pSettings.provider === 'demo' ? 'demo mode' : 'configured gateway'})`,
      },
    ],
    estimatedDelivery: estDelivery,
    createdAt: now,
  };

  db.orders.unshift(order);

  if (user && saveAddress) {
    user.savedAddress = { ...order.shippingAddress };
  }

  saveDb();
  res.status(201).json({ order });
});

app.get('/api/orders/mine', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Please sign in to view your orders.' });
  const orders = db.orders.filter((o) => o.userId === user.id || o.customerEmail === user.email);
  res.json({ orders });
});

app.get('/api/orders/lookup', (req, res) => {
  const orderId = String(req.query.id || '').trim().toUpperCase();
  const email = String(req.query.email || '').trim().toLowerCase();
  if (!orderId || !email) {
    return res.status(400).json({ error: 'Order ID and email are both required.' });
  }
  const order = db.orders.find(
    (o) => o.id.toUpperCase() === orderId && o.customerEmail.toLowerCase() === email
  );
  if (!order) return res.status(404).json({ error: 'No matching order found for that ID and email.' });
  res.json({ order });
});

app.post('/api/orders/:id/cancel', (req, res) => {
  const order = db.orders.find((o) => o.id.toUpperCase() === req.params.id.toUpperCase());
  if (!order) return res.status(404).json({ error: 'Order not found.' });

  const user = getAuthUser(req);
  const emailParam = String(req.body?.email || '').trim().toLowerCase();
  const authorized =
    (user && (user.role === 'admin' || order.userId === user.id || order.customerEmail === user.email)) ||
    (emailParam && emailParam === order.customerEmail.toLowerCase());

  if (!authorized) {
    return res.status(403).json({ error: 'You are not authorized to cancel this order.' });
  }
  if (!['Placed', 'Confirmed'].includes(order.status)) {
    return res.status(409).json({ error: `Cannot cancel an order that is already ${order.status}.` });
  }

  for (const item of order.items) {
    const product = db.products.find((p) => p.id === item.productId);
    if (product) product.stock += item.quantity;
  }
  order.status = 'Cancelled';
  order.statusHistory.push({
    status: 'Cancelled',
    at: new Date().toISOString(),
    note: 'Cancelled by customer; stock restored',
  });
  saveDb();

  res.json({ order });
});

// Admin Overview
app.get('/api/admin/overview', (_req, res) => {
  const activeOrders = db.orders.filter((o) => o.status !== 'Cancelled');
  const totalRevenue = activeOrders.reduce((sum, o) => sum + o.total, 0);
  const lowStockCount = db.products.filter((p) => p.stock <= 8).length;
  res.json({
    metrics: {
      totalRevenue: Number(totalRevenue.toFixed(2)),
      orderCount: db.orders.length,
      activeOrderCount: activeOrders.length,
      productCount: db.products.length,
      lowStockCount,
    },
    orders: db.orders,
    products: db.products,
    promos: db.promos,
    settings: { ...db.settings, categories: getAllCategories() },
  });
});

app.patch('/api/admin/orders/:id/status', (req, res) => {
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  const { status, note } = req.body || {};
  if (!VALID_STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Invalid status.' });
  }

  if (status === 'Cancelled' && order.status !== 'Cancelled') {
    for (const item of order.items) {
      const product = db.products.find((p) => p.id === item.productId);
      if (product) product.stock += item.quantity;
    }
  }
  order.status = status;
  order.statusHistory.push({
    status,
    at: new Date().toISOString(),
    note: note || `Status updated to ${status}`,
  });
  saveDb();
  res.json({ order });
});

app.patch('/api/admin/products/:id/stock', (req, res) => {
  const product = db.products.find((p) => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found.' });
  const nextStock = Math.max(0, Math.floor(Number(req.body?.stock)));
  if (Number.isNaN(nextStock)) return res.status(400).json({ error: 'Invalid stock quantity.' });
  product.stock = nextStock;
  saveDb();
  res.json({ product });
});

// Create product with optional variants, brand, Kannada labels, category
app.post('/api/admin/products', (req, res) => {
  const {
    name,
    nameKn,
    brand,
    tagline,
    taglineKn,
    description,
    category,
    price,
    stock,
    image,
    badge,
    variants,
    disclaimer,
  } = req.body || {};

  if (!name || !category || Number(price) <= 0) {
    return res.status(400).json({ error: 'Name, category, and positive price are required.' });
  }

  const parsedVariants =
    Array.isArray(variants) && variants.length > 0
      ? variants
          .filter((v) => v && String(v.label || '').trim() && Number(v.price) > 0)
          .map((v) => ({
            label: String(v.label).trim(),
            price: Number(Number(v.price).toFixed(2)),
            inStock: true,
          }))
      : [{ label: 'Standard Pack', price: Number(Number(price).toFixed(2)), inStock: true }];

  const prices = parsedVariants.map((v) => v.price);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const id = `prd-${crypto.randomBytes(3).toString('hex')}`;
  const cleanImg = String(image || '/images/hero.jpg').trim();

  const product = {
    id,
    slug: String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    name: String(name).trim(),
    nameKn: nameKn ? String(nameKn).trim() : undefined,
    brand: brand ? String(brand).trim() : db.settings.storeName,
    tagline: String(tagline || 'Freshly sourced homegrown essential').trim(),
    taglineKn: taglineKn ? String(taglineKn).trim() : undefined,
    description: String(description || tagline || 'Quality homemade and homegrown product.').trim(),
    category: String(category).trim(),
    price: minPrice,
    maxPrice: maxPrice > minPrice ? maxPrice : undefined,
    stock: Math.max(0, Math.floor(Number(stock) || 20)),
    rating: 5.0,
    reviewCount: 0,
    badge: badge || 'New',
    image: cleanImg,
    gallery: [cleanImg],
    variants: parsedVariants,
    specs: {
      Maker: brand ? String(brand).trim() : db.settings.storeName,
      Category: String(category).trim(),
      Origin: db.settings.location || 'India',
    },
    disclaimer: disclaimer ? String(disclaimer).trim() : undefined,
    createdAt: new Date().toISOString(),
    reviews: [],
  };

  if (!db.settings.categories.includes(product.category)) {
    db.settings.categories.push(product.category);
  }

  db.products.unshift(product);
  saveDb();
  res.status(201).json({ product });
});

app.put('/api/admin/products/:id', (req, res) => {
  const product = db.products.find((p) => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found.' });
  const body = req.body || {};

  if (body.name) product.name = String(body.name).trim();
  if (typeof body.nameKn === 'string') product.nameKn = body.nameKn.trim() || undefined;
  if (typeof body.brand === 'string') product.brand = body.brand.trim() || undefined;
  if (typeof body.tagline === 'string') product.tagline = body.tagline.trim();
  if (typeof body.taglineKn === 'string') product.taglineKn = body.taglineKn.trim() || undefined;
  if (typeof body.description === 'string') product.description = body.description.trim();
  if (typeof body.category === 'string' && body.category.trim()) {
    product.category = body.category.trim();
    if (!db.settings.categories.includes(product.category)) {
      db.settings.categories.push(product.category);
    }
  }
  if (typeof body.image === 'string' && body.image.trim()) {
    product.image = body.image.trim();
    product.gallery = [product.image, ...(product.gallery || []).filter((g) => g !== product.image)];
  }
  if (body.stock !== undefined && !Number.isNaN(Number(body.stock))) {
    product.stock = Math.max(0, Math.floor(Number(body.stock)));
  }
  if (Array.isArray(body.variants) && body.variants.length > 0) {
    product.variants = body.variants
      .filter((v) => v && String(v.label || '').trim() && Number(v.price) > 0)
      .map((v) => ({ label: String(v.label).trim(), price: Number(v.price), inStock: true }));
    const prices = product.variants.map((v) => v.price);
    product.price = Math.min(...prices);
    product.maxPrice = Math.max(...prices) > product.price ? Math.max(...prices) : undefined;
  } else if (body.price !== undefined && Number(body.price) > 0) {
    product.price = Number(Number(body.price).toFixed(2));
    if (product.variants.length === 1) {
      product.variants[0].price = product.price;
    }
  }
  saveDb();
  res.json({ product });
});

app.delete('/api/admin/products/:id', (req, res) => {
  const idx = db.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Product not found.' });
  db.products.splice(idx, 1);
  saveDb();
  res.json({ ok: true });
});

// Promo / Discount CRUD
app.post('/api/admin/promos', (req, res) => {
  const { code, description, type, value, minSubtotal, freeShipping } = req.body || {};
  const cleanCode = String(code || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!cleanCode) return res.status(400).json({ error: 'Promo code is required.' });
  if (db.promos.some((p) => p.code.toUpperCase() === cleanCode)) {
    return res.status(409).json({ error: `Promo code "${cleanCode}" already exists.` });
  }
  if (!['percent', 'fixed', 'shipping'].includes(type)) {
    return res.status(400).json({ error: 'Invalid discount type.' });
  }

  const numericVal = type === 'shipping' ? 0 : Math.max(0, Number(value) || 0);
  const promo = {
    id: `pr-${crypto.randomBytes(3).toString('hex')}`,
    code: cleanCode,
    description:
      String(description || '').trim() ||
      (type === 'percent'
        ? `${numericVal}% off your order`
        : type === 'fixed'
          ? `₹${numericVal} off your order`
          : 'Free standard shipping'),
    type,
    value: numericVal,
    minSubtotal: Math.max(0, Number(minSubtotal) || 0),
    freeShipping: Boolean(freeShipping || type === 'shipping'),
    active: true,
  };

  db.promos.unshift(promo);
  saveDb();
  res.status(201).json({ promo });
});

app.patch('/api/admin/promos/:id', (req, res) => {
  const promo = db.promos.find((p) => p.id === req.params.id);
  if (!promo) return res.status(404).json({ error: 'Promo code not found.' });
  const body = req.body || {};
  if (typeof body.active === 'boolean') promo.active = body.active;
  if (typeof body.description === 'string') promo.description = body.description.trim();
  if (body.value !== undefined) promo.value = Math.max(0, Number(body.value) || 0);
  if (body.minSubtotal !== undefined) promo.minSubtotal = Math.max(0, Number(body.minSubtotal) || 0);
  if (typeof body.freeShipping === 'boolean') promo.freeShipping = body.freeShipping;
  saveDb();
  res.json({ promo });
});

app.delete('/api/admin/promos/:id', (req, res) => {
  const idx = db.promos.findIndex((p) => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Promo code not found.' });
  db.promos.splice(idx, 1);
  saveDb();
  res.json({ ok: true });
});

// Store Settings & Payment Gateway Config
app.put('/api/admin/settings', (req, res) => {
  const body = req.body || {};
  const current = db.settings;

  db.settings = {
    ...current,
    storeName: typeof body.storeName === 'string' && body.storeName.trim() ? body.storeName.trim() : current.storeName,
    storeTagline: typeof body.storeTagline === 'string' ? body.storeTagline.trim() : current.storeTagline,
    storeTaglineKn: typeof body.storeTaglineKn === 'string' ? body.storeTaglineKn.trim() : current.storeTaglineKn,
    supportEmail: typeof body.supportEmail === 'string' ? body.supportEmail.trim() : current.supportEmail,
    supportPhone: typeof body.supportPhone === 'string' ? body.supportPhone.trim() : current.supportPhone,
    location: typeof body.location === 'string' ? body.location.trim() : current.location,
    freeShippingThreshold:
      body.freeShippingThreshold !== undefined
        ? Math.max(0, Number(body.freeShippingThreshold) || 0)
        : current.freeShippingThreshold,
    standardShippingFee:
      body.standardShippingFee !== undefined
        ? Math.max(0, Number(body.standardShippingFee) || 0)
        : current.standardShippingFee,
    expressShippingFee:
      body.expressShippingFee !== undefined
        ? Math.max(0, Number(body.expressShippingFee) || 0)
        : current.expressShippingFee,
    overnightShippingFee:
      body.overnightShippingFee !== undefined
        ? Math.max(0, Number(body.overnightShippingFee) || 0)
        : current.overnightShippingFee,
    taxRate:
      body.taxRate !== undefined
        ? Math.max(0, Math.min(0.5, Number(body.taxRate) || 0))
        : current.taxRate,
    categories: Array.isArray(body.categories)
      ? Array.from(new Set(body.categories.map((c) => String(c).trim()).filter(Boolean)))
      : current.categories,
    payments: {
      ...current.payments,
      ...(body.payments || {}),
    },
  };

  saveDb();
  res.json({ settings: { ...db.settings, categories: getAllCategories() } });
});

app.post('/api/newsletter', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (!db.newsletter.includes(email)) {
    db.newsletter.push(email);
    saveDb();
  }
  res.json({
    ok: true,
    message: `Welcome to ${db.settings.storeName}! Use code WELCOME10 for 10% off your first order.`,
  });
});

if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

const PORT = Number(process.env.PORT) || 3001;
app.listen(PORT, () => {
  console.log(`${db.settings.storeName} marketplace server running at http://localhost:${PORT}`);
});
