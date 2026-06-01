import React, { useState, useEffect, useCallback, createContext, useContext } from 'react';

const API = process.env.REACT_APP_API_URL || 'http://localhost:4000';

// =================== API HELPERS ===================
const api = {
  get: async (path, token) => {
    const res = await fetch(`${API}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    return res.json();
  },
  post: async (path, body, token) => {
    const res = await fetch(`${API}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
    return res.json();
  },
  put: async (path, body, token) => {
    const res = await fetch(`${API}${path}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
    return res.json();
  },
  del: async (path, token) => {
    const res = await fetch(`${API}${path}`, { method: 'DELETE', headers: token ? { Authorization: `Bearer ${token}` } : {} });
    return res.json();
  }
};

// =================== CONTEXT ===================
const AppCtx = createContext(null);
const useApp = () => useContext(AppCtx);

// =================== TOAST ===================
const Toast = ({ toasts, remove }) => (
  <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 9999, display: 'flex', flexDirection: 'column', gap: 8 }}>
    {toasts.map(t => (
      <div key={t.id} onClick={() => remove(t.id)} style={{ background: t.type === 'success' ? '#43e97b' : t.type === 'error' ? '#ff6584' : '#6c63ff', color: '#000', padding: '12px 20px', borderRadius: 12, fontWeight: 600, cursor: 'pointer', animation: 'slideIn 0.3s ease', boxShadow: '0 4px 20px rgba(0,0,0,0.3)', maxWidth: 300, fontSize: 14 }}>
        {t.type === 'success' ? '✅' : t.type === 'error' ? '❌' : 'ℹ️'} {t.message}
      </div>
    ))}
  </div>
);

// =================== MAIN APP ===================
export default function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [page, setPage] = useState('home');
  const [cartCount, setCartCount] = useState(0);
  const [toasts, setToasts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);

  const toast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToasts(t => [...t, { id, message, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500);
  }, []);

  const removeToast = (id) => setToasts(t => t.filter(x => x.id !== id));

  useEffect(() => {
    if (token) {
      api.get('/api/auth/me', token).then(u => { if (!u.error) setUser(u); else { localStorage.removeItem('token'); setToken(null); } });
    }
  }, [token]);

  const refreshCart = useCallback(async () => {
    if (token) {
      const cart = await api.get('/api/cart', token);
      setCartCount(Array.isArray(cart) ? cart.reduce((s, i) => s + i.quantity, 0) : 0);
    }
  }, [token]);

  useEffect(() => { refreshCart(); }, [refreshCart]);

  const login = async (email, password) => {
    const data = await api.post('/api/auth/login', { email, password });
    if (data.error) { toast(data.error, 'error'); return false; }
    if (data.user.role === 'seller') { toast('Sotuvchi panelini ishlating!', 'error'); return false; }
    localStorage.setItem('token', data.token);
    setToken(data.token);
    setUser(data.user);
    toast(`Xush kelibsiz, ${data.user.name}!`);
    setPage('home');
    return true;
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    setCartCount(0);
    setPage('home');
    toast('Chiqib ketdingiz');
  };

  const addToCart = async (productId) => {
    if (!token) { toast('Avval tizimga kiring', 'error'); setPage('login'); return; }
    await api.post('/api/cart', { productId, quantity: 1 }, token);
    refreshCart();
    toast('Savatga qo\'shildi! 🛒');
  };

  const ctx = { user, token, page, setPage, cartCount, refreshCart, login, logout, addToCart, toast, selectedProduct, setSelectedProduct };

  return (
    <AppCtx.Provider value={ctx}>
      <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
        <Header />
        <main>
          {page === 'home' && <HomePage />}
          {page === 'products' && <ProductsPage />}
          {page === 'product' && <ProductDetailPage />}
          {page === 'cart' && <CartPage />}
          {page === 'orders' && <OrdersPage />}
          {page === 'login' && <AuthPage mode="login" />}
          {page === 'register' && <AuthPage mode="register" />}
          {page === 'profile' && <ProfilePage />}
        </main>
        <Toast toasts={toasts} remove={removeToast} />
      </div>
    </AppCtx.Provider>
  );
}

// =================== HEADER ===================
function Header() {
  const { user, page, setPage, cartCount, logout } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header style={{ position: 'sticky', top: 0, zIndex: 100, background: 'rgba(10,10,15,0.9)', backdropFilter: 'blur(20px)', borderBottom: '1px solid var(--border)', padding: '0 24px' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', display: 'flex', alignItems: 'center', height: 64, gap: 24 }}>
        <div onClick={() => setPage('home')} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 28 }}>🛍️</span>
          <span style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: 22, background: 'linear-gradient(135deg, #6c63ff, #ff6584)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>BOZOR</span>
        </div>
        <nav style={{ display: 'flex', gap: 4, flex: 1 }}>
          {[['home', '🏠 Bosh sahifa'], ['products', '🏪 Do\'kon']].map(([p, label]) => (
            <button key={p} onClick={() => setPage(p)} style={{ background: page === p ? 'var(--surface2)' : 'transparent', color: page === p ? 'var(--accent)' : 'var(--text2)', padding: '8px 16px', borderRadius: 10, fontSize: 14, fontWeight: 500, transition: 'all 0.2s', border: page === p ? '1px solid var(--border)' : '1px solid transparent' }}>{label}</button>
          ))}
        </nav>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button onClick={() => setPage('cart')} style={{ position: 'relative', background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', padding: '10px 16px', borderRadius: 12, fontSize: 16, transition: 'all 0.2s' }}>
            🛒 {cartCount > 0 && <span style={{ position: 'absolute', top: -6, right: -6, background: 'var(--accent2)', color: 'white', borderRadius: '50%', width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700 }}>{cartCount}</span>}
          </button>
          {user ? (
            <div style={{ position: 'relative' }}>
              <button onClick={() => setMenuOpen(!menuOpen)} style={{ background: 'linear-gradient(135deg, var(--accent), #9b59b6)', border: 'none', color: 'white', padding: '10px 16px', borderRadius: 12, fontSize: 14, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>{user.avatar}</span> {user.name.split(' ')[0]} ▾
              </button>
              {menuOpen && (
                <div style={{ position: 'absolute', top: '110%', right: 0, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden', minWidth: 180, boxShadow: 'var(--shadow)' }}>
                  {[['profile', '👤 Profil'], ['orders', '📦 Buyurtmalar']].map(([p, label]) => (
                    <button key={p} onClick={() => { setPage(p); setMenuOpen(false); }} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '12px 20px', background: 'none', color: 'var(--text)', fontSize: 14, transition: 'background 0.2s' }} onMouseEnter={e => e.target.style.background = 'var(--surface2)'} onMouseLeave={e => e.target.style.background = 'none'}>{label}</button>
                  ))}
                  <div style={{ height: 1, background: 'var(--border)' }} />
                  <button onClick={() => { logout(); setMenuOpen(false); }} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '12px 20px', background: 'none', color: 'var(--accent2)', fontSize: 14 }}>🚪 Chiqish</button>
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => setPage('login')} style={{ background: 'transparent', border: '1px solid var(--border)', color: 'var(--text2)', padding: '10px 18px', borderRadius: 12, fontSize: 14, fontWeight: 500 }}>Kirish</button>
              <button onClick={() => setPage('register')} style={{ background: 'linear-gradient(135deg, var(--accent), #9b59b6)', border: 'none', color: 'white', padding: '10px 18px', borderRadius: 12, fontSize: 14, fontWeight: 600 }}>Ro'yxatdan o'tish</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

// =================== HOME PAGE ===================
function HomePage() {
  const { setPage, addToCart, setSelectedProduct } = useApp();
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categories] = useState(['Electronics', 'Fashion', 'Home', 'Sports']);

  useEffect(() => {
    api.get('/api/products?sort=rating&limit=8').then(data => {
      setFeatured(data.products || []);
      setLoading(false);
    });
  }, []);

  return (
    <div>
      {/* Hero */}
      <div style={{ position: 'relative', overflow: 'hidden', background: 'linear-gradient(135deg, #0d0d1a 0%, #1a0d2e 50%, #0d1a1a 100%)', padding: '80px 24px', textAlign: 'center' }}>
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(108,99,255,0.15) 0%, transparent 50%), radial-gradient(circle at 80% 50%, rgba(255,101,132,0.1) 0%, transparent 50%)' }} />
        <div style={{ position: 'relative', maxWidth: 700, margin: '0 auto' }}>
          <div style={{ display: 'inline-block', background: 'rgba(108,99,255,0.15)', border: '1px solid rgba(108,99,255,0.3)', padding: '6px 16px', borderRadius: 30, fontSize: 13, color: '#a89bff', marginBottom: 24, fontWeight: 500 }}>🎉 Yangi kolleksiya mavjud!</div>
          <h1 style={{ fontSize: 'clamp(36px, 6vw, 72px)', fontWeight: 800, lineHeight: 1.1, marginBottom: 20, background: 'linear-gradient(135deg, #ffffff 0%, #a89bff 50%, #ff8fa3 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Eng Yaxshi Mahsulotlar Bir Joyda</h1>
          <p style={{ fontSize: 18, color: 'var(--text2)', marginBottom: 36, lineHeight: 1.6 }}>Minglab mahsulotlar, ishonchli sotuvchilar va qulay yetkazib berish xizmati.</p>
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button onClick={() => setPage('products')} style={{ background: 'linear-gradient(135deg, var(--accent), #9b59b6)', border: 'none', color: 'white', padding: '16px 36px', borderRadius: 14, fontSize: 16, fontWeight: 700, cursor: 'pointer', boxShadow: '0 8px 30px rgba(108,99,255,0.4)', transition: 'transform 0.2s' }} onMouseEnter={e => e.target.style.transform = 'translateY(-2px)'} onMouseLeave={e => e.target.style.transform = 'translateY(0)'}>Do'konni ko'rish →</button>
            <button onClick={() => setPage('register')} style={{ background: 'transparent', border: '2px solid rgba(255,255,255,0.2)', color: 'white', padding: '16px 36px', borderRadius: 14, fontSize: 16, fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' }}>Ro'yxatdan o'tish</button>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 48, marginTop: 48 }}>
            {[['500+', 'Mahsulot'], ['50+', 'Sotuvchi'], ['1K+', 'Mijoz']].map(([n, l]) => (
              <div key={l} style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 28, fontWeight: 800, fontFamily: 'Syne', color: 'white' }}>{n}</div>
                <div style={{ fontSize: 13, color: 'var(--text2)', marginTop: 4 }}>{l}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Categories */}
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '48px 24px' }}>
        <h2 style={{ fontSize: 28, fontWeight: 700, marginBottom: 24 }}>Kategoriyalar</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 16 }}>
          {[['📱', 'Electronics', '#6c63ff'], ['👗', 'Fashion', '#ff6584'], ['🏠', 'Home', '#43e97b'], ['⚽', 'Sports', '#f7b731']].map(([icon, cat, color]) => (
            <div key={cat} onClick={() => setPage('products')} style={{ background: 'var(--surface)', border: `1px solid ${color}33`, borderRadius: 16, padding: '24px 16px', textAlign: 'center', cursor: 'pointer', transition: 'all 0.2s', color }} onMouseEnter={e => { e.currentTarget.style.background = `${color}15`; e.currentTarget.style.transform = 'translateY(-4px)'; }} onMouseLeave={e => { e.currentTarget.style.background = 'var(--surface)'; e.currentTarget.style.transform = 'translateY(0)'; }}>
              <div style={{ fontSize: 36, marginBottom: 8 }}>{icon}</div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{cat}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Featured Products */}
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 24px 64px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <h2 style={{ fontSize: 28, fontWeight: 700 }}>🔥 Mashhur Mahsulotlar</h2>
          <button onClick={() => setPage('products')} style={{ background: 'transparent', border: '1px solid var(--border)', color: 'var(--text2)', padding: '10px 20px', borderRadius: 10, fontSize: 14, cursor: 'pointer', transition: 'all 0.2s' }}>Barchasini ko'rish →</button>
        </div>
        {loading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 20 }}>
            {[...Array(4)].map((_, i) => <div key={i} className="skeleton" style={{ height: 320, borderRadius: 16 }} />)}
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 20 }}>
            {featured.map(p => <ProductCard key={p.id} product={p} onView={() => { setSelectedProduct(p); setPage('product'); }} onAdd={() => addToCart(p.id)} />)}
          </div>
        )}
      </div>
    </div>
  );
}

// =================== PRODUCT CARD ===================
function ProductCard({ product: p, onView, onAdd }) {
  const discount = p.originalPrice ? Math.round((1 - p.price / p.originalPrice) * 100) : 0;
  return (
    <div className="fade-in" style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 18, overflow: 'hidden', transition: 'all 0.3s', cursor: 'pointer' }} onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-6px)'; e.currentTarget.style.boxShadow = '0 20px 40px rgba(0,0,0,0.4)'; e.currentTarget.style.borderColor = 'var(--accent)'; }} onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.borderColor = 'var(--border)'; }}>
      <div onClick={onView} style={{ background: 'linear-gradient(135deg, var(--surface2), var(--bg))', padding: '32px', textAlign: 'center', fontSize: 72, position: 'relative' }}>
        {p.image}
        {discount > 0 && <div style={{ position: 'absolute', top: 12, right: 12, background: 'var(--accent2)', color: 'white', padding: '4px 10px', borderRadius: 20, fontSize: 12, fontWeight: 700 }}>-{discount}%</div>}
      </div>
      <div style={{ padding: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8, gap: 8 }}>
          <h3 onClick={onView} style={{ fontSize: 16, fontWeight: 700, lineHeight: 1.3, flex: 1 }}>{p.name}</h3>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <span style={{ fontSize: 12, color: 'var(--text2)', background: 'var(--surface2)', padding: '3px 10px', borderRadius: 20 }}>{p.category}</span>
          <span style={{ fontSize: 12, color: '#f7b731' }}>{'⭐'.repeat(Math.round(p.rating))} {p.rating}</span>
          <span style={{ fontSize: 12, color: 'var(--text2)' }}>({p.reviews})</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <span style={{ fontSize: 20, fontWeight: 800, color: 'var(--accent)' }}>${p.price}</span>
            {discount > 0 && <span style={{ fontSize: 13, color: 'var(--text2)', textDecoration: 'line-through', marginLeft: 6 }}>${p.originalPrice}</span>}
          </div>
          <button onClick={onAdd} style={{ background: 'linear-gradient(135deg, var(--accent), #9b59b6)', border: 'none', color: 'white', padding: '10px 16px', borderRadius: 12, fontSize: 18, fontWeight: 700, transition: 'all 0.2s' }} onMouseEnter={e => e.target.style.transform = 'scale(1.1)'} onMouseLeave={e => e.target.style.transform = 'scale(1)'}>+</button>
        </div>
        {p.stock < 5 && p.stock > 0 && <div style={{ marginTop: 8, fontSize: 12, color: 'var(--accent2)', fontWeight: 500 }}>⚠️ Faqat {p.stock} ta qoldi!</div>}
        {p.stock === 0 && <div style={{ marginTop: 8, fontSize: 12, color: 'var(--text2)', fontWeight: 500 }}>❌ Tugagan</div>}
      </div>
    </div>
  );
}

// =================== PRODUCTS PAGE ===================
function ProductsPage() {
  const { addToCart, setSelectedProduct, setPage } = useApp();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('rating');
  const [total, setTotal] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ sort, limit: 20 });
    if (search) params.set('search', search);
    if (category !== 'all') params.set('category', category);
    const data = await api.get(`/api/products?${params}`);
    setProducts(data.products || []);
    setTotal(data.total || 0);
    setLoading(false);
  }, [search, category, sort]);

  useEffect(() => { load(); }, [load]);

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', padding: '32px 24px' }}>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 36, fontWeight: 800, marginBottom: 8 }}>🏪 Do'kon</h1>
        <p style={{ color: 'var(--text2)' }}>{total} ta mahsulot topildi</p>
      </div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 32, flexWrap: 'wrap' }}>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Mahsulot qidirish..." style={{ flex: 1, minWidth: 200, background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text)', padding: '12px 18px', borderRadius: 12, fontSize: 14, outline: 'none' }} />
        <select value={category} onChange={e => setCategory(e.target.value)} style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text)', padding: '12px 18px', borderRadius: 12, fontSize: 14, outline: 'none', cursor: 'pointer' }}>
          <option value="all">Barcha kategoriyalar</option>
          <option value="Electronics">📱 Electronics</option>
          <option value="Fashion">👗 Fashion</option>
        </select>
        <select value={sort} onChange={e => setSort(e.target.value)} style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text)', padding: '12px 18px', borderRadius: 12, fontSize: 14, outline: 'none', cursor: 'pointer' }}>
          <option value="rating">⭐ Reyting bo'yicha</option>
          <option value="sold">🔥 Ko'p sotilgan</option>
          <option value="price_asc">💰 Arzondan qimmata</option>
          <option value="price_desc">💎 Qimmatdan arzonga</option>
        </select>
      </div>
      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 20 }}>
          {[...Array(6)].map((_, i) => <div key={i} className="skeleton" style={{ height: 320, borderRadius: 16 }} />)}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 20 }}>
          {products.map(p => <ProductCard key={p.id} product={p} onView={() => { setSelectedProduct(p); setPage('product'); }} onAdd={() => addToCart(p.id)} />)}
        </div>
      )}
      {!loading && products.length === 0 && (
        <div style={{ textAlign: 'center', padding: '80px 20px', color: 'var(--text2)' }}>
          <div style={{ fontSize: 64, marginBottom: 16 }}>🔍</div>
          <h3 style={{ fontSize: 24, marginBottom: 8 }}>Mahsulot topilmadi</h3>
          <p>Boshqa kalit so'z bilan qidiring</p>
        </div>
      )}
    </div>
  );
}

// =================== PRODUCT DETAIL ===================
function ProductDetailPage() {
  const { selectedProduct, addToCart, token, toast } = useApp();
  const [product, setProduct] = useState(selectedProduct);
  const [qty, setQty] = useState(1);
  const [review, setReview] = useState({ rating: 5, comment: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (selectedProduct) {
      api.get(`/api/products/${selectedProduct.id}`).then(setProduct);
    }
  }, [selectedProduct]);

  if (!product) return <div style={{ textAlign: 'center', padding: 80 }}>Yuklanmoqda...</div>;

  const discount = product.originalPrice ? Math.round((1 - product.price / product.originalPrice) * 100) : 0;

  const submitReview = async () => {
    if (!token) { toast('Avval tizimga kiring', 'error'); return; }
    setSubmitting(true);
    await api.post(`/api/products/${product.id}/reviews`, review, token);
    const updated = await api.get(`/api/products/${product.id}`);
    setProduct(updated);
    setReview({ rating: 5, comment: '' });
    toast('Sharh qo\'shildi!');
    setSubmitting(false);
  };

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '40px 24px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 48, alignItems: 'start' }}>
        <div style={{ background: 'linear-gradient(135deg, var(--surface), var(--surface2))', borderRadius: 24, padding: '64px', textAlign: 'center', fontSize: 120, border: '1px solid var(--border)' }}>{product.image}</div>
        <div>
          <div style={{ background: 'var(--surface2)', display: 'inline-block', padding: '4px 14px', borderRadius: 20, fontSize: 13, color: 'var(--text2)', marginBottom: 16 }}>{product.category}</div>
          <h1 style={{ fontSize: 36, fontWeight: 800, marginBottom: 12, lineHeight: 1.2 }}>{product.name}</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <span style={{ color: '#f7b731', fontSize: 18 }}>{'⭐'.repeat(Math.round(product.rating))}</span>
            <span style={{ fontWeight: 700 }}>{product.rating}</span>
            <span style={{ color: 'var(--text2)', fontSize: 14 }}>({product.reviews} ta sharh)</span>
            <span style={{ color: 'var(--text2)', fontSize: 14 }}>• {product.sold} ta sotilgan</span>
          </div>
          <p style={{ color: 'var(--text2)', lineHeight: 1.7, marginBottom: 24, fontSize: 16 }}>{product.description}</p>
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 14, padding: '16px', marginBottom: 24 }}>
            <div style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 4 }}>Sotuvchi</div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>{product.sellerName}</div>
            {product.sellerBio && <div style={{ fontSize: 13, color: 'var(--text2)', marginTop: 4 }}>{product.sellerBio}</div>}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 28 }}>
            <div>
              <span style={{ fontSize: 42, fontWeight: 800, color: 'var(--accent)' }}>${product.price}</span>
              {discount > 0 && <><span style={{ fontSize: 20, color: 'var(--text2)', textDecoration: 'line-through', marginLeft: 10 }}>${product.originalPrice}</span><span style={{ background: 'var(--accent2)', color: 'white', padding: '3px 10px', borderRadius: 20, fontSize: 13, fontWeight: 700, marginLeft: 10 }}>-{discount}%</span></>}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>
              <button onClick={() => setQty(q => Math.max(1, q - 1))} style={{ background: 'none', color: 'var(--text)', width: 44, height: 48, fontSize: 20, cursor: 'pointer' }}>−</button>
              <span style={{ width: 48, textAlign: 'center', fontSize: 18, fontWeight: 700 }}>{qty}</span>
              <button onClick={() => setQty(q => q + 1)} style={{ background: 'none', color: 'var(--text)', width: 44, height: 48, fontSize: 20, cursor: 'pointer' }}>+</button>
            </div>
            <button onClick={() => addToCart(product.id)} disabled={product.stock === 0} style={{ flex: 1, background: product.stock === 0 ? 'var(--surface2)' : 'linear-gradient(135deg, var(--accent), #9b59b6)', border: 'none', color: product.stock === 0 ? 'var(--text2)' : 'white', padding: '14px', borderRadius: 14, fontSize: 16, fontWeight: 700, cursor: product.stock === 0 ? 'not-allowed' : 'pointer', transition: 'all 0.2s' }}>
              {product.stock === 0 ? '❌ Tugagan' : '🛒 Savatga qo\'shish'}
            </button>
          </div>
          {product.stock > 0 && product.stock < 10 && <div style={{ fontSize: 13, color: 'var(--accent2)', fontWeight: 500 }}>⚠️ Faqat {product.stock} ta qoldi!</div>}
        </div>
      </div>

      {/* Reviews */}
      <div style={{ marginTop: 60 }}>
        <h2 style={{ fontSize: 28, fontWeight: 700, marginBottom: 24 }}>💬 Sharhlar</h2>
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 18, padding: 24, marginBottom: 24 }}>
          <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Sharh yozish</h3>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            {[1,2,3,4,5].map(n => (
              <button key={n} onClick={() => setReview(r => ({...r, rating: n}))} style={{ background: 'none', border: 'none', fontSize: 28, cursor: 'pointer', opacity: review.rating >= n ? 1 : 0.3, transition: 'opacity 0.2s' }}>⭐</button>
            ))}
          </div>
          <textarea value={review.comment} onChange={e => setReview(r => ({...r, comment: e.target.value}))} placeholder="Mahsulot haqida fikringizni yozing..." style={{ width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', padding: '12px 16px', borderRadius: 12, fontSize: 14, resize: 'vertical', minHeight: 90, outline: 'none', marginBottom: 12 }} />
          <button onClick={submitReview} disabled={submitting || !review.comment} style={{ background: 'linear-gradient(135deg, var(--accent), #9b59b6)', border: 'none', color: 'white', padding: '12px 28px', borderRadius: 12, fontSize: 14, fontWeight: 700, cursor: 'pointer', opacity: submitting || !review.comment ? 0.6 : 1 }}>Yuborish</button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {(product.reviewsList || []).map(r => (
            <div key={r.id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 14, padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontWeight: 700 }}>{r.userName}</span>
                <span style={{ color: '#f7b731' }}>{'⭐'.repeat(r.rating)}</span>
              </div>
              <p style={{ color: 'var(--text2)', fontSize: 14 }}>{r.comment}</p>
              <p style={{ color: 'var(--text3)', fontSize: 12, marginTop: 6 }}>{new Date(r.createdAt).toLocaleDateString('uz-UZ')}</p>
            </div>
          ))}
          {(!product.reviewsList || product.reviewsList.length === 0) && (
            <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text2)' }}>Hali sharh yo'q. Birinchi bo'ling!</div>
          )}
        </div>
      </div>
    </div>
  );
}

// =================== CART PAGE ===================
function CartPage() {
  const { token, toast, setPage, refreshCart } = useApp();
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [address, setAddress] = useState('');
  const [ordering, setOrdering] = useState(false);

  const loadCart = useCallback(async () => {
    if (!token) { setLoading(false); return; }
    const data = await api.get('/api/cart', token);
    setCart(Array.isArray(data) ? data : []);
    setLoading(false);
  }, [token]);

  useEffect(() => { loadCart(); }, [loadCart]);

  const updateQty = async (itemId, qty) => {
    await api.put(`/api/cart/${itemId}`, { quantity: qty }, token);
    loadCart(); refreshCart();
  };
  const remove = async (itemId) => {
    await api.del(`/api/cart/${itemId}`, token);
    loadCart(); refreshCart();
  };
  const order = async () => {
    if (!address.trim()) { toast('Manzilni kiriting', 'error'); return; }
    setOrdering(true);
    const data = await api.post('/api/orders', { address }, token);
    if (data.error) { toast(data.error, 'error'); setOrdering(false); return; }
    toast('Buyurtma qabul qilindi! 🎉');
    loadCart(); refreshCart();
    setOrdering(false);
    setPage('orders');
  };

  const total = cart.reduce((s, i) => s + (i.product?.price || 0) * i.quantity, 0);

  if (!token) return (
    <div style={{ textAlign: 'center', padding: '100px 24px' }}>
      <div style={{ fontSize: 80, marginBottom: 20 }}>🛒</div>
      <h2 style={{ fontSize: 28, marginBottom: 12 }}>Savatni ko'rish uchun kiring</h2>
      <button onClick={() => setPage('login')} style={{ background: 'linear-gradient(135deg, var(--accent), #9b59b6)', border: 'none', color: 'white', padding: '14px 32px', borderRadius: 14, fontSize: 16, fontWeight: 700, cursor: 'pointer' }}>Kirish</button>
    </div>
  );

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '40px 24px' }}>
      <h1 style={{ fontSize: 36, fontWeight: 800, marginBottom: 32 }}>🛒 Savat</h1>
      {loading ? <div className="skeleton" style={{ height: 200, borderRadius: 16 }} /> :
        cart.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px 24px' }}>
            <div style={{ fontSize: 72, marginBottom: 16 }}>🛒</div>
            <h3 style={{ fontSize: 24, marginBottom: 8 }}>Savat bo'sh</h3>
            <button onClick={() => setPage('products')} style={{ background: 'linear-gradient(135deg, var(--accent), #9b59b6)', border: 'none', color: 'white', padding: '14px 32px', borderRadius: 14, fontSize: 16, fontWeight: 700, cursor: 'pointer', marginTop: 16 }}>Xarid qilish</button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 24, alignItems: 'start' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {cart.map(item => (
                <div key={item.id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 20, display: 'flex', gap: 16, alignItems: 'center' }}>
                  <div style={{ fontSize: 48, width: 80, height: 80, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--surface2)', borderRadius: 12 }}>{item.product?.image}</div>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>{item.product?.name}</h4>
                    <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--accent)' }}>${item.product?.price}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}>
                      <button onClick={() => updateQty(item.id, item.quantity - 1)} style={{ background: 'none', color: 'var(--text)', width: 36, height: 36, fontSize: 18, cursor: 'pointer' }}>−</button>
                      <span style={{ width: 36, textAlign: 'center', fontWeight: 700 }}>{item.quantity}</span>
                      <button onClick={() => updateQty(item.id, item.quantity + 1)} style={{ background: 'none', color: 'var(--text)', width: 36, height: 36, fontSize: 18, cursor: 'pointer' }}>+</button>
                    </div>
                    <button onClick={() => remove(item.id)} style={{ background: 'rgba(255,101,132,0.15)', border: '1px solid rgba(255,101,132,0.3)', color: 'var(--accent2)', width: 36, height: 36, borderRadius: 10, fontSize: 14, cursor: 'pointer' }}>✕</button>
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 800, minWidth: 70, textAlign: 'right' }}>${(item.product?.price * item.quantity).toFixed(2)}</div>
                </div>
              ))}
            </div>
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, padding: 24, position: 'sticky', top: 80 }}>
              <h3 style={{ fontSize: 20, fontWeight: 700, marginBottom: 20 }}>Buyurtma</h3>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, color: 'var(--text2)' }}><span>Mahsulotlar</span><span>${total.toFixed(2)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20, color: 'var(--text2)' }}><span>Yetkazib berish</span><span style={{ color: 'var(--accent3)' }}>Bepul</span></div>
              <div style={{ height: 1, background: 'var(--border)', marginBottom: 20 }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}><span style={{ fontWeight: 700, fontSize: 18 }}>Jami</span><span style={{ fontWeight: 800, fontSize: 22, color: 'var(--accent)' }}>${total.toFixed(2)}</span></div>
              <input value={address} onChange={e => setAddress(e.target.value)} placeholder="📍 Yetkazib berish manzili..." style={{ width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', padding: '12px 16px', borderRadius: 12, fontSize: 14, outline: 'none', marginBottom: 16 }} />
              <button onClick={order} disabled={ordering} style={{ width: '100%', background: 'linear-gradient(135deg, var(--accent), #9b59b6)', border: 'none', color: 'white', padding: '16px', borderRadius: 14, fontSize: 16, fontWeight: 700, cursor: 'pointer', opacity: ordering ? 0.7 : 1 }}>
                {ordering ? 'Yuborilmoqda...' : '✅ Buyurtma berish'}
              </button>
            </div>
          </div>
        )
      }
    </div>
  );
}

// =================== ORDERS PAGE ===================
function OrdersPage() {
  const { token, setPage } = useApp();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) api.get('/api/orders', token).then(data => { setOrders(Array.isArray(data) ? data : []); setLoading(false); });
    else setLoading(false);
  }, [token]);

  const statusColors = { pending: '#f7b731', processing: '#6c63ff', shipped: '#43e97b', delivered: '#43e97b', cancelled: '#ff6584' };
  const statusLabels = { pending: '⏳ Kutilmoqda', processing: '🔄 Jarayonda', shipped: '🚚 Yuborildi', delivered: '✅ Yetkazildi', cancelled: '❌ Bekor' };

  if (!token) return <div style={{ textAlign: 'center', padding: 80 }}><button onClick={() => setPage('login')} style={{ background: 'var(--accent)', border: 'none', color: 'white', padding: '14px 32px', borderRadius: 14, cursor: 'pointer', fontSize: 16, fontWeight: 700 }}>Kirish kerak</button></div>;

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '40px 24px' }}>
      <h1 style={{ fontSize: 36, fontWeight: 800, marginBottom: 32 }}>📦 Buyurtmalarim</h1>
      {loading ? <div className="skeleton" style={{ height: 200, borderRadius: 16 }} /> :
        orders.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px', color: 'var(--text2)' }}>
            <div style={{ fontSize: 64, marginBottom: 16 }}>📭</div>
            <h3 style={{ fontSize: 22, marginBottom: 8 }}>Buyurtmalar yo'q</h3>
            <button onClick={() => setPage('products')} style={{ background: 'var(--accent)', border: 'none', color: 'white', padding: '12px 28px', borderRadius: 12, cursor: 'pointer', fontSize: 15, fontWeight: 700, marginTop: 12 }}>Xarid qilish</button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {orders.map(o => (
              <div key={o.id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 18, padding: 24 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 16 }}>Buyurtma #{o.id.slice(0,8)}</div>
                    <div style={{ fontSize: 13, color: 'var(--text2)', marginTop: 2 }}>{new Date(o.createdAt).toLocaleString('uz-UZ')}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ background: `${statusColors[o.status]}22`, color: statusColors[o.status], padding: '6px 14px', borderRadius: 20, fontSize: 13, fontWeight: 700 }}>{statusLabels[o.status]}</span>
                    <span style={{ fontWeight: 800, fontSize: 18, color: 'var(--accent)' }}>${o.total?.toFixed(2)}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  {o.items?.map(item => (
                    <div key={item.productId} style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--surface2)', padding: '8px 14px', borderRadius: 10 }}>
                      <span style={{ fontSize: 20 }}>{item.image}</span>
                      <span style={{ fontSize: 13, fontWeight: 500 }}>{item.name}</span>
                      <span style={{ fontSize: 13, color: 'var(--text2)' }}>×{item.quantity}</span>
                    </div>
                  ))}
                </div>
                {o.address && <div style={{ marginTop: 12, fontSize: 13, color: 'var(--text2)' }}>📍 {o.address}</div>}
              </div>
            ))}
          </div>
        )
      }
    </div>
  );
}

// =================== AUTH PAGE ===================
function AuthPage({ mode }) {
  const { login, setPage } = useApp();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    setError(''); setLoading(true);
    if (mode === 'login') {
      await login(form.email, form.password);
    } else {
      const data = await api.post('/api/auth/register', { ...form, role: 'customer' });
      if (data.error) { setError(data.error); setLoading(false); return; }
      await login(form.email, form.password);
    }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: 'calc(100vh - 64px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 440, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 24, padding: '48px 40px' }}>
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{ fontSize: 52, marginBottom: 12 }}>{mode === 'login' ? '👋' : '🎉'}</div>
          <h2 style={{ fontSize: 32, fontWeight: 800 }}>{mode === 'login' ? 'Xush kelibsiz!' : 'Ro\'yxatdan o\'tish'}</h2>
          <p style={{ color: 'var(--text2)', marginTop: 8 }}>{mode === 'login' ? 'Hisobingizga kiring' : 'Yangi hisob yarating'}</p>
        </div>
        {error && <div style={{ background: 'rgba(255,101,132,0.15)', border: '1px solid rgba(255,101,132,0.3)', color: 'var(--accent2)', padding: '12px 16px', borderRadius: 12, marginBottom: 20, fontSize: 14 }}>❌ {error}</div>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {mode === 'register' && (
            <div>
              <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text2)', marginBottom: 6, display: 'block' }}>Ism</label>
              <input value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))} placeholder="To'liq ismingiz" style={{ width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', padding: '14px 18px', borderRadius: 14, fontSize: 15, outline: 'none', transition: 'border-color 0.2s' }} onFocus={e => e.target.style.borderColor = 'var(--accent)'} onBlur={e => e.target.style.borderColor = 'var(--border)'} />
            </div>
          )}
          <div>
            <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text2)', marginBottom: 6, display: 'block' }}>Email</label>
            <input value={form.email} onChange={e => setForm(f => ({...f, email: e.target.value}))} type="email" placeholder="email@example.com" style={{ width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', padding: '14px 18px', borderRadius: 14, fontSize: 15, outline: 'none', transition: 'border-color 0.2s' }} onFocus={e => e.target.style.borderColor = 'var(--accent)'} onBlur={e => e.target.style.borderColor = 'var(--border)'} />
          </div>
          <div>
            <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text2)', marginBottom: 6, display: 'block' }}>Parol</label>
            <input value={form.password} onChange={e => setForm(f => ({...f, password: e.target.value}))} type="password" placeholder="••••••••" style={{ width: '100%', background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', padding: '14px 18px', borderRadius: 14, fontSize: 15, outline: 'none', transition: 'border-color 0.2s' }} onFocus={e => e.target.style.borderColor = 'var(--accent)'} onBlur={e => e.target.style.borderColor = 'var(--border)'} onKeyDown={e => e.key === 'Enter' && submit()} />
          </div>
          <button onClick={submit} disabled={loading} style={{ background: 'linear-gradient(135deg, var(--accent), #9b59b6)', border: 'none', color: 'white', padding: '16px', borderRadius: 14, fontSize: 16, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', marginTop: 8, opacity: loading ? 0.7 : 1, transition: 'all 0.2s' }}>
            {loading ? '⏳ Kutingiz...' : mode === 'login' ? 'Kirish →' : 'Ro\'yxatdan o\'tish →'}
          </button>
        </div>
        {mode === 'login' ? (
          <p style={{ textAlign: 'center', marginTop: 24, color: 'var(--text2)', fontSize: 14 }}>Hisobingiz yo'qmi? <span onClick={() => setPage('register')} style={{ color: 'var(--accent)', cursor: 'pointer', fontWeight: 600 }}>Ro'yxatdan o'ting</span></p>
        ) : (
          <p style={{ textAlign: 'center', marginTop: 24, color: 'var(--text2)', fontSize: 14 }}>Allaqachon hisobingiz bormi? <span onClick={() => setPage('login')} style={{ color: 'var(--accent)', cursor: 'pointer', fontWeight: 600 }}>Kirish</span></p>
        )}
        {mode === 'login' && (
          <div style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 12, padding: '14px 16px', marginTop: 20, fontSize: 13 }}>
            <div style={{ fontWeight: 700, marginBottom: 6, color: 'var(--text2)' }}>Test hisob:</div>
            <div style={{ color: 'var(--text2)' }}>📧 user@gmail.com</div>
            <div style={{ color: 'var(--text2)' }}>🔑 password123</div>
          </div>
        )}
      </div>
    </div>
  );
}

// =================== PROFILE PAGE ===================
function ProfilePage() {
  const { user, logout, setPage } = useApp();
  if (!user) return <div style={{ textAlign: 'center', padding: 80 }}><button onClick={() => setPage('login')} style={{ background: 'var(--accent)', border: 'none', color: 'white', padding: '14px 32px', borderRadius: 14, cursor: 'pointer', fontSize: 16, fontWeight: 700 }}>Kirish kerak</button></div>;
  return (
    <div style={{ maxWidth: 600, margin: '0 auto', padding: '40px 24px' }}>
      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 24, padding: 40, textAlign: 'center' }}>
        <div style={{ width: 96, height: 96, background: 'linear-gradient(135deg, var(--accent), #9b59b6)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 44, margin: '0 auto 20px' }}>{user.avatar}</div>
        <h2 style={{ fontSize: 28, fontWeight: 800, marginBottom: 4 }}>{user.name}</h2>
        <p style={{ color: 'var(--text2)', marginBottom: 24 }}>{user.email}</p>
        <div style={{ background: 'var(--surface2)', borderRadius: 14, padding: '16px', marginBottom: 24, textAlign: 'left' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)' }}><span style={{ color: 'var(--text2)' }}>Rol</span><span style={{ fontWeight: 600 }}>👤 Mijoz</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}><span style={{ color: 'var(--text2)' }}>A'zo bo'lgan</span><span>{user.joinedAt}</span></div>
        </div>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button onClick={() => setPage('orders')} style={{ background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', padding: '12px 24px', borderRadius: 12, cursor: 'pointer', fontSize: 14, fontWeight: 600 }}>📦 Buyurtmalar</button>
          <button onClick={logout} style={{ background: 'rgba(255,101,132,0.15)', border: '1px solid rgba(255,101,132,0.3)', color: 'var(--accent2)', padding: '12px 24px', borderRadius: 12, cursor: 'pointer', fontSize: 14, fontWeight: 600 }}>🚪 Chiqish</button>
        </div>
      </div>
    </div>
  );
}
