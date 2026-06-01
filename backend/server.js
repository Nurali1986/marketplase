import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';

const app = express();
const PORT = 4000;
const JWT_SECRET = 'marketplace_secret_2024';

app.use(cors({ origin: '*' }));
app.use(express.json());

// =================== IN-MEMORY DATABASE ===================
const db = {
  users: [],
  products: [],
  orders: [],
  reviews: [],
  cart: {}
};

// Seed data
const seedData = () => {
  // Sellers
  const seller1Id = uuidv4();
  const seller2Id = uuidv4();
  db.users.push(
    { id: seller1Id, name: 'TechShop Uzb', email: 'tech@shop.uz', password: bcrypt.hashSync('password123', 8), role: 'seller', avatar: '🖥️', rating: 4.8, totalSales: 245, joinedAt: '2023-01-15', bio: 'Eng yaxshi texnologiya mahsulotlari' },
    { id: seller2Id, name: 'Fashion House', email: 'fashion@house.uz', password: bcrypt.hashSync('password123', 8), role: 'seller', avatar: '👗', rating: 4.6, totalSales: 189, joinedAt: '2023-03-20', bio: 'Zamonaviy kiyim-kechak' }
  );
  // Customer
  const custId = uuidv4();
  db.users.push(
    { id: custId, name: 'Abdulloh Karimov', email: 'user@gmail.com', password: bcrypt.hashSync('password123', 8), role: 'customer', avatar: '👤', joinedAt: '2024-01-10' }
  );

  // Products
  const products = [
    { id: uuidv4(), sellerId: seller1Id, name: 'iPhone 15 Pro', category: 'Electronics', price: 1299, originalPrice: 1499, stock: 15, image: '📱', description: 'Apple\'ning eng yangi flagman telefoni. A17 Pro chip, titanium korpus.', tags: ['apple', 'smartphone', 'premium'], rating: 4.9, reviews: 124, sold: 89 },
    { id: uuidv4(), sellerId: seller1Id, name: 'MacBook Air M3', category: 'Electronics', price: 1099, originalPrice: 1199, stock: 8, image: '💻', description: 'M3 chip bilan jihozlangan ultra-yengil noutbuk. 18 soat batareya.', tags: ['apple', 'laptop', 'premium'], rating: 4.8, reviews: 67, sold: 43 },
    { id: uuidv4(), sellerId: seller1Id, name: 'Sony WH-1000XM5', category: 'Electronics', price: 349, originalPrice: 399, stock: 22, image: '🎧', description: 'Dunyoning eng yaxshi shovqin kamaytiruvchi quloqchini.', tags: ['sony', 'headphones', 'audio'], rating: 4.7, reviews: 203, sold: 156 },
    { id: uuidv4(), sellerId: seller1Id, name: 'Samsung 4K Monitor', category: 'Electronics', price: 599, originalPrice: 699, stock: 5, image: '🖥️', description: '32 dyuymli 4K UHD monitor. 144Hz, HDR600.', tags: ['samsung', 'monitor', 'gaming'], rating: 4.6, reviews: 89, sold: 67 },
    { id: uuidv4(), sellerId: seller2Id, name: 'Erkaklar Kostyumi', category: 'Fashion', price: 189, originalPrice: 249, stock: 30, image: '👔', description: 'Premium italyan matosidan tikilgan zamonaviy kostyum.', tags: ['suit', 'formal', 'men'], rating: 4.5, reviews: 45, sold: 78 },
    { id: uuidv4(), sellerId: seller2Id, name: 'Ayollar Ko\'ylagi', category: 'Fashion', price: 89, originalPrice: 119, stock: 45, image: '👗', description: 'Bahorgi kolleksiya. Yengil va zamonaviy dizayn.', tags: ['dress', 'spring', 'women'], rating: 4.4, reviews: 67, sold: 112 },
    { id: uuidv4(), sellerId: seller2Id, name: 'Sport Poyabzal', category: 'Fashion', price: 129, originalPrice: 159, stock: 20, image: '👟', description: 'Yugurishga mo\'ljallangan professional sport poyabzal.', tags: ['shoes', 'sport', 'running'], rating: 4.6, reviews: 93, sold: 134 },
    { id: uuidv4(), sellerId: seller1Id, name: 'iPad Pro M4', category: 'Electronics', price: 999, originalPrice: 1099, stock: 12, image: '📟', description: 'M4 chip bilan yangi iPad Pro. 11 dyuym OLED ekran.', tags: ['apple', 'tablet', 'premium'], rating: 4.9, reviews: 56, sold: 34 },
  ];
  db.products.push(...products);
};
seedData();

// =================== MIDDLEWARE ===================
const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Token kerak' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Token noto\'g\'ri' });
  }
};

const sellerAuth = (req, res, next) => {
  auth(req, res, () => {
    if (req.user.role !== 'seller') return res.status(403).json({ error: 'Faqat sotuvchilar uchun' });
    next();
  });
};

// =================== AUTH ROUTES ===================
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password, role = 'customer' } = req.body;
  if (db.users.find(u => u.email === email)) return res.status(400).json({ error: 'Email band' });
  const user = { id: uuidv4(), name, email, password: bcrypt.hashSync(password, 8), role, avatar: role === 'seller' ? '🏪' : '👤', joinedAt: new Date().toISOString().split('T')[0], totalSales: 0, rating: 0 };
  db.users.push(user);
  const { password: _, ...safeUser } = user;
  const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: safeUser });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const user = db.users.find(u => u.email === email);
  if (!user || !bcrypt.compareSync(password, user.password)) return res.status(400).json({ error: 'Email yoki parol noto\'g\'ri' });
  const { password: _, ...safeUser } = user;
  const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: safeUser });
});

app.get('/api/auth/me', auth, (req, res) => {
  const user = db.users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'Topilmadi' });
  const { password: _, ...safeUser } = user;
  res.json(safeUser);
});

// =================== PRODUCT ROUTES ===================
app.get('/api/products', (req, res) => {
  const { category, search, sort, minPrice, maxPrice, page = 1, limit = 12 } = req.query;
  let products = db.products.map(p => {
    const seller = db.users.find(u => u.id === p.sellerId);
    return { ...p, sellerName: seller?.name, sellerRating: seller?.rating };
  });
  if (category && category !== 'all') products = products.filter(p => p.category === category);
  if (search) products = products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()) || p.description.toLowerCase().includes(search.toLowerCase()));
  if (minPrice) products = products.filter(p => p.price >= Number(minPrice));
  if (maxPrice) products = products.filter(p => p.price <= Number(maxPrice));
  if (sort === 'price_asc') products.sort((a, b) => a.price - b.price);
  else if (sort === 'price_desc') products.sort((a, b) => b.price - a.price);
  else if (sort === 'rating') products.sort((a, b) => b.rating - a.rating);
  else if (sort === 'sold') products.sort((a, b) => b.sold - a.sold);
  const total = products.length;
  const start = (page - 1) * limit;
  const paginated = products.slice(start, start + Number(limit));
  res.json({ products: paginated, total, pages: Math.ceil(total / limit) });
});

app.get('/api/products/:id', (req, res) => {
  const product = db.products.find(p => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'Mahsulot topilmadi' });
  const seller = db.users.find(u => u.id === product.sellerId);
  const reviews = db.reviews.filter(r => r.productId === req.params.id);
  res.json({ ...product, sellerName: seller?.name, sellerRating: seller?.rating, sellerBio: seller?.bio, reviewsList: reviews });
});

app.post('/api/products', sellerAuth, (req, res) => {
  const product = { id: uuidv4(), sellerId: req.user.id, rating: 0, reviews: 0, sold: 0, createdAt: new Date().toISOString(), ...req.body };
  db.products.push(product);
  res.status(201).json(product);
});

app.put('/api/products/:id', sellerAuth, (req, res) => {
  const idx = db.products.findIndex(p => p.id === req.params.id && p.sellerId === req.user.id);
  if (idx === -1) return res.status(404).json({ error: 'Topilmadi yoki ruxsat yo\'q' });
  db.products[idx] = { ...db.products[idx], ...req.body };
  res.json(db.products[idx]);
});

app.delete('/api/products/:id', sellerAuth, (req, res) => {
  const idx = db.products.findIndex(p => p.id === req.params.id && p.sellerId === req.user.id);
  if (idx === -1) return res.status(404).json({ error: 'Topilmadi yoki ruxsat yo\'q' });
  db.products.splice(idx, 1);
  res.json({ success: true });
});

// Seller's own products
app.get('/api/seller/products', sellerAuth, (req, res) => {
  const products = db.products.filter(p => p.sellerId === req.user.id);
  res.json(products);
});

// =================== CART ROUTES ===================
app.get('/api/cart', auth, (req, res) => {
  const cart = db.cart[req.user.id] || [];
  const enriched = cart.map(item => {
    const product = db.products.find(p => p.id === item.productId);
    return { ...item, product };
  }).filter(i => i.product);
  res.json(enriched);
});

app.post('/api/cart', auth, (req, res) => {
  const { productId, quantity = 1 } = req.body;
  if (!db.cart[req.user.id]) db.cart[req.user.id] = [];
  const existing = db.cart[req.user.id].find(i => i.productId === productId);
  if (existing) existing.quantity += quantity;
  else db.cart[req.user.id].push({ id: uuidv4(), productId, quantity });
  res.json({ success: true });
});

app.put('/api/cart/:itemId', auth, (req, res) => {
  const { quantity } = req.body;
  const cart = db.cart[req.user.id] || [];
  const item = cart.find(i => i.id === req.params.itemId);
  if (!item) return res.status(404).json({ error: 'Topilmadi' });
  if (quantity <= 0) db.cart[req.user.id] = cart.filter(i => i.id !== req.params.itemId);
  else item.quantity = quantity;
  res.json({ success: true });
});

app.delete('/api/cart/:itemId', auth, (req, res) => {
  db.cart[req.user.id] = (db.cart[req.user.id] || []).filter(i => i.id !== req.params.itemId);
  res.json({ success: true });
});

// =================== ORDER ROUTES ===================
app.post('/api/orders', auth, (req, res) => {
  const cart = db.cart[req.user.id] || [];
  if (!cart.length) return res.status(400).json({ error: 'Savat bo\'sh' });
  const { address, paymentMethod = 'card' } = req.body;
  const items = cart.map(item => {
    const product = db.products.find(p => p.id === item.productId);
    return { productId: item.productId, name: product?.name, price: product?.price, image: product?.image, quantity: item.quantity, sellerId: product?.sellerId };
  });
  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const order = { id: uuidv4(), customerId: req.user.id, items, total, address, paymentMethod, status: 'pending', createdAt: new Date().toISOString() };
  db.orders.push(order);
  db.cart[req.user.id] = [];
  // Update sold count
  items.forEach(item => {
    const prod = db.products.find(p => p.id === item.productId);
    if (prod) { prod.sold += item.quantity; prod.stock = Math.max(0, prod.stock - item.quantity); }
  });
  res.status(201).json(order);
});

app.get('/api/orders', auth, (req, res) => {
  let orders;
  if (req.user.role === 'seller') {
    orders = db.orders.filter(o => o.items.some(i => i.sellerId === req.user.id));
    orders = orders.map(o => ({ ...o, items: o.items.filter(i => i.sellerId === req.user.id) }));
  } else {
    orders = db.orders.filter(o => o.customerId === req.user.id);
  }
  res.json(orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
});

app.put('/api/orders/:id/status', sellerAuth, (req, res) => {
  const order = db.orders.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Topilmadi' });
  order.status = req.body.status;
  res.json(order);
});

// =================== REVIEW ROUTES ===================
app.post('/api/products/:id/reviews', auth, (req, res) => {
  const { rating, comment } = req.body;
  const user = db.users.find(u => u.id === req.user.id);
  const review = { id: uuidv4(), productId: req.params.id, userId: req.user.id, userName: user?.name, rating, comment, createdAt: new Date().toISOString() };
  db.reviews.push(review);
  const productReviews = db.reviews.filter(r => r.productId === req.params.id);
  const product = db.products.find(p => p.id === req.params.id);
  if (product) {
    product.rating = +(productReviews.reduce((sum, r) => sum + r.rating, 0) / productReviews.length).toFixed(1);
    product.reviews = productReviews.length;
  }
  res.status(201).json(review);
});

// =================== STATS ROUTES ===================
app.get('/api/seller/stats', sellerAuth, (req, res) => {
  const products = db.products.filter(p => p.sellerId === req.user.id);
  const sellerOrders = db.orders.filter(o => o.items.some(i => i.sellerId === req.user.id));
  const revenue = sellerOrders.reduce((sum, o) => sum + o.items.filter(i => i.sellerId === req.user.id).reduce((s, i) => s + i.price * i.quantity, 0), 0);
  const recentOrders = sellerOrders.slice(-7).map(o => ({ date: o.createdAt.split('T')[0], amount: o.items.filter(i => i.sellerId === req.user.id).reduce((s, i) => s + i.price * i.quantity, 0) }));
  res.json({ totalProducts: products.length, totalOrders: sellerOrders.length, totalRevenue: revenue, totalSold: products.reduce((s, p) => s + p.sold, 0), recentOrders, lowStock: products.filter(p => p.stock < 5).length });
});

// =================== CATEGORIES ===================
app.get('/api/categories', (req, res) => {
  const cats = [...new Set(db.products.map(p => p.category))];
  res.json(cats);
});

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

app.listen(PORT, () => console.log(`✅ Backend server http://localhost:${PORT}`));
