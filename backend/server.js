import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';

const app = express();
const PORT = 4000;
const JWT_SECRET = 'kanstovar_secret_2024';

app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '10mb' }));

// =================== IN-MEMORY DATABASE ===================
const db = {
  users: [],
  products: [],
  orders: [],
  reviews: [],
  cart: {}
};

// =================== COMPANY DETAILS ===================
const COMPANY = {
  name: "Alif24 AI Texnologiyes",
  inn: "312821712",
  mfo: "00083",
  account: "2020 8000 7074 1275 5001",
  bank: "Kapitalbank",
  address: "Toshkent shahri, Olmazor tumani, Miskin MFY, Yangi Olmazor ko'chasi, 10-uy, 1-xonadon",
  phone: "+998 90 000 00 00",
  email: "info@kanstovar.uz"
};

// =================== DELIVERY FEE LOGIC ===================
const calcDeliveryFee = (totalSum) => {
  if (totalSum >= 2000000) return 0;
  if (totalSum >= 1000000) return 30000;
  return 50000;
};

// =================== SEED DATA ===================
const seedData = () => {
  const seller1Id = uuidv4();
  const seller2Id = uuidv4();

  db.users.push(
    {
      id: seller1Id,
      name: 'Kanstovar Markazi',
      email: 'seller@kanstovar.uz',
      password: bcrypt.hashSync('password123', 8),
      role: 'seller',
      avatar: '🏪',
      rating: 4.9,
      totalSales: 1245,
      joinedAt: '2023-01-15',
      bio: 'Eng sifatli kanstovar mahsulotlari'
    },
    {
      id: seller2Id,
      name: 'Ofis Savdo',
      email: 'ofis@savdo.uz',
      password: bcrypt.hashSync('password123', 8),
      role: 'seller',
      avatar: '🗂️',
      rating: 4.7,
      totalSales: 893,
      joinedAt: '2023-05-10',
      bio: 'Ofis uchun barcha mahsulotlar'
    }
  );

  const custId = uuidv4();
  db.users.push({
    id: custId,
    name: 'Abdulloh Karimov',
    email: 'user@gmail.com',
    password: bcrypt.hashSync('password123', 8),
    role: 'customer',
    avatar: '👤',
    joinedAt: '2024-01-10',
    phone: '+998 90 123 45 67',
    company: 'Karimov Savdo'
  });

  const products = [
    {
      id: uuidv4(), sellerId: seller1Id,
      name: 'Daftar A4 (96 varaq)',
      category: 'Daftarlar',
      price: 8500,
      originalPrice: 10000,
      stock: 5000,
      image: '📓',
      description: 'A4 formatdagi 96 varaqli chiziqli daftar. Yaxshi sifatli qog\'oz, mustahkam muqova.',
      tags: ['daftar', 'a4', 'chiziqli'],
      rating: 4.8, reviews: 124, sold: 3500,
      minOrder: 50
    },
    {
      id: uuidv4(), sellerId: seller1Id,
      name: 'Sharplanadigan Qalam (12 li)',
      category: 'Qalamlar',
      price: 18000,
      originalPrice: 22000,
      stock: 2000,
      image: '✏️',
      description: 'HB o\'lchamdagi sharplanadigan qalam to\'plami. 12 ta qalam bir qutida.',
      tags: ['qalam', 'hb', 'sharplanadigan'],
      rating: 4.9, reviews: 89, sold: 1200,
      minOrder: 30
    },
    {
      id: uuidv4(), sellerId: seller1Id,
      name: 'Shayxontohur Ruchka (50 li)',
      category: 'Ruchkalar',
      price: 45000,
      originalPrice: 55000,
      stock: 3000,
      image: '🖊️',
      description: 'Ko\'k rangli ballpoint ruchka. Yengil yoziladi, uzoq xizmat qiladi. 50 ta bir qutida.',
      tags: ['ruchka', 'ballpoint', 'ko\'k'],
      rating: 4.7, reviews: 203, sold: 5600,
      minOrder: 20
    },
    {
      id: uuidv4(), sellerId: seller1Id,
      name: 'Plastik Papka A4',
      category: 'Papkalar',
      price: 12000,
      originalPrice: 15000,
      stock: 1500,
      image: '📁',
      description: 'Shaffof plastik papka A4 formatda. Hujjatlarni saqlash uchun ideal.',
      tags: ['papka', 'plastik', 'a4'],
      rating: 4.6, reviews: 67, sold: 890,
      minOrder: 20
    },
    {
      id: uuidv4(), sellerId: seller2Id,
      name: 'Flomaster To\'plami (12 rang)',
      category: 'Flomaster',
      price: 35000,
      originalPrice: 42000,
      stock: 800,
      image: '🖍️',
      description: '12 xil rangli flomaster. Bolalar va dizaynerlar uchun. Yuviluvchi.',
      tags: ['flomaster', 'rang', 'chizish'],
      rating: 4.5, reviews: 145, sold: 670,
      minOrder: 10
    },
    {
      id: uuidv4(), sellerId: seller2Id,
      name: 'Skotch (24mm × 50m)',
      category: 'Yopishqoqlar',
      price: 6500,
      originalPrice: 8000,
      stock: 3000,
      image: '📦',
      description: 'Shaffof skotch 24mm kenglikda, 50 metr uzunlikda. Yaxshi yopishish xususiyati.',
      tags: ['skotch', 'yopishqoq'],
      rating: 4.4, reviews: 93, sold: 2100,
      minOrder: 100
    },
    {
      id: uuidv4(), sellerId: seller2Id,
      name: 'Qog\'oz A4 (500 varaq)',
      category: 'Qog\'oz',
      price: 65000,
      originalPrice: 78000,
      stock: 2000,
      image: '📄',
      description: 'A4 formatlagi ofis qog\'ozi. 80 g/m². Printer va nusxa ko\'chirish uchun.',
      tags: ['qog\'oz', 'a4', 'printer'],
      rating: 4.9, reviews: 312, sold: 4500,
      minOrder: 10
    },
    {
      id: uuidv4(), sellerId: seller2Id,
      name: 'Stiker Eslatma (100 varaq)',
      category: 'Stikerlar',
      price: 9000,
      originalPrice: 12000,
      stock: 2500,
      image: '📌',
      description: 'Sariq rangli yopishqoq eslatma stikerlari. 75×75mm. 100 ta bir blokda.',
      tags: ['stiker', 'eslatma', 'post-it'],
      rating: 4.6, reviews: 78, sold: 1340,
      minOrder: 20
    },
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
  const { name, email, password, role = 'customer', phone, company } = req.body;
  if (db.users.find(u => u.email === email)) return res.status(400).json({ error: 'Email band' });
  const user = {
    id: uuidv4(),
    name, email,
    password: bcrypt.hashSync(password, 8),
    role,
    avatar: role === 'seller' ? '🏪' : '👤',
    joinedAt: new Date().toISOString().split('T')[0],
    totalSales: 0,
    rating: 0,
    phone: phone || '',
    company: company || ''
  };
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

app.put('/api/auth/me', auth, (req, res) => {
  const idx = db.users.findIndex(u => u.id === req.user.id);
  if (idx === -1) return res.status(404).json({ error: 'Topilmadi' });
  const { password, role, id, ...allowed } = req.body;
  db.users[idx] = { ...db.users[idx], ...allowed };
  const { password: _, ...safeUser } = db.users[idx];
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
  const product = {
    id: uuidv4(),
    sellerId: req.user.id,
    rating: 0, reviews: 0, sold: 0,
    minOrder: 1,
    createdAt: new Date().toISOString(),
    ...req.body
  };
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

app.get('/api/seller/products', sellerAuth, (req, res) => {
  const products = db.products.filter(p => p.sellerId === req.user.id);
  res.json(products);
});

// =================== CATEGORIES ===================
app.get('/api/categories', (req, res) => {
  const cats = [...new Set(db.products.map(p => p.category))];
  res.json(cats);
});

// =================== DELIVERY FEE ===================
app.get('/api/delivery-fee', (req, res) => {
  const { amount } = req.query;
  const fee = calcDeliveryFee(Number(amount) || 0);
  res.json({ fee, amount: Number(amount), isFree: fee === 0 });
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
  const product = db.products.find(p => p.id === productId);
  if (!product) return res.status(404).json({ error: 'Mahsulot topilmadi' });
  const minOrder = product.minOrder || 1;
  if (!db.cart[req.user.id]) db.cart[req.user.id] = [];
  const existing = db.cart[req.user.id].find(i => i.productId === productId);
  if (existing) {
    existing.quantity += quantity;
  } else {
    // Start with at least minOrder quantity
    db.cart[req.user.id].push({ id: uuidv4(), productId, quantity: Math.max(quantity, minOrder) });
  }
  res.json({ success: true, minOrder });
});

app.put('/api/cart/:itemId', auth, (req, res) => {
  const { quantity } = req.body;
  const cart = db.cart[req.user.id] || [];
  const item = cart.find(i => i.id === req.params.itemId);
  if (!item) return res.status(404).json({ error: 'Topilmadi' });
  const product = db.products.find(p => p.id === item.productId);
  const minOrder = product?.minOrder || 1;
  if (quantity <= 0) {
    db.cart[req.user.id] = cart.filter(i => i.id !== req.params.itemId);
  } else {
    item.quantity = Math.max(quantity, minOrder);
  }
  res.json({ success: true, minOrder });
});

app.delete('/api/cart/:itemId', auth, (req, res) => {
  db.cart[req.user.id] = (db.cart[req.user.id] || []).filter(i => i.id !== req.params.itemId);
  res.json({ success: true });
});

// =================== ORDER ROUTES ===================
let contractCounter = 1000;

app.post('/api/orders', auth, (req, res) => {
  const cart = db.cart[req.user.id] || [];
  if (!cart.length) return res.status(400).json({ error: 'Savat bo\'sh' });

  const { address, paymentMethod = 'payme', phone, buyerName, buyerCompany } = req.body;

  const items = cart.map(item => {
    const product = db.products.find(p => p.id === item.productId);
    return {
      productId: item.productId,
      name: product?.name,
      price: product?.price,
      image: product?.image,
      quantity: item.quantity,
      sellerId: product?.sellerId,
      minOrder: product?.minOrder || 1
    };
  });

  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const deliveryFee = calcDeliveryFee(subtotal);
  const total = subtotal + deliveryFee;

  contractCounter++;
  const contractNumber = `KNS-${new Date().getFullYear()}-${String(contractCounter).padStart(4, '0')}`;

  const order = {
    id: uuidv4(),
    contractNumber,
    customerId: req.user.id,
    buyerName: buyerName || db.users.find(u => u.id === req.user.id)?.name,
    buyerCompany: buyerCompany || '',
    buyerPhone: phone || '',
    items,
    subtotal,
    deliveryFee,
    total,
    address,
    paymentMethod,
    status: paymentMethod === 'transfer' ? 'awaiting_payment' : 'pending',
    transferReceipt: null,
    createdAt: new Date().toISOString()
  };

  db.orders.push(order);
  db.cart[req.user.id] = [];

  items.forEach(item => {
    const prod = db.products.find(p => p.id === item.productId);
    if (prod) {
      prod.sold += item.quantity;
      prod.stock = Math.max(0, prod.stock - item.quantity);
    }
  });

  res.status(201).json({ ...order, company: COMPANY });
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

app.get('/api/orders/:id', auth, (req, res) => {
  const order = db.orders.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Topilmadi' });
  res.json({ ...order, company: COMPANY });
});

app.put('/api/orders/:id/status', sellerAuth, (req, res) => {
  const order = db.orders.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Topilmadi' });
  order.status = req.body.status;
  res.json(order);
});

// Upload transfer receipt (base64 image)
app.post('/api/orders/:id/receipt', auth, (req, res) => {
  const order = db.orders.find(o => o.id === req.params.id && o.customerId === req.user.id);
  if (!order) return res.status(404).json({ error: 'Buyurtma topilmadi' });
  const { receipt, fileName } = req.body;
  order.transferReceipt = { data: receipt, fileName, uploadedAt: new Date().toISOString() };
  order.status = 'awaiting_confirmation';
  res.json({ success: true, order });
});

// Get company info for contracts
app.get('/api/company', (req, res) => {
  res.json(COMPANY);
});

// =================== REVIEW ROUTES ===================
app.post('/api/products/:id/reviews', auth, (req, res) => {
  const { rating, comment } = req.body;
  const user = db.users.find(u => u.id === req.user.id);
  const review = {
    id: uuidv4(),
    productId: req.params.id,
    userId: req.user.id,
    userName: user?.name,
    rating, comment,
    createdAt: new Date().toISOString()
  };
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
  const revenue = sellerOrders.reduce((sum, o) =>
    sum + o.items.filter(i => i.sellerId === req.user.id).reduce((s, i) => s + i.price * i.quantity, 0), 0);
  const recentOrders = sellerOrders.slice(-10).map(o => ({
    date: o.createdAt.split('T')[0],
    amount: o.items.filter(i => i.sellerId === req.user.id).reduce((s, i) => s + i.price * i.quantity, 0),
    paymentMethod: o.paymentMethod,
    contractNumber: o.contractNumber
  }));
  const pendingTransfers = sellerOrders.filter(o => o.paymentMethod === 'transfer' && !o.transferReceipt).length;
  const receiptsReceived = sellerOrders.filter(o => o.paymentMethod === 'transfer' && o.transferReceipt).length;
  res.json({
    totalProducts: products.length,
    totalOrders: sellerOrders.length,
    totalRevenue: revenue,
    totalSold: products.reduce((s, p) => s + p.sold, 0),
    recentOrders,
    lowStock: products.filter(p => p.stock < 50).length,
    pendingTransfers,
    receiptsReceived
  });
});

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

app.listen(PORT, () => console.log(`✅ Kanstovar Backend http://localhost:${PORT}`));
