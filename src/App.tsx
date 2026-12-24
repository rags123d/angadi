import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Leaf,
  MapPin,
  Phone,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Truck,
} from 'lucide-react';
import type { CartItem, Category, Order, Product, PromoResult, StoreSettings, User } from './types';
import { api, getStoredToken } from './api';
import { useI18n } from './i18n';
import { Navbar, type ActivePage } from './components/Navbar';
import { ProductCard } from './components/ProductCard';
import { ProductModal } from './components/ProductModal';
import { CartDrawer } from './components/CartDrawer';
import { WishlistDrawer } from './components/WishlistDrawer';
import { AuthModal } from './components/AuthModal';
import { CheckoutView } from './components/CheckoutView';
import { OrderConfirmationView } from './components/OrderConfirmationView';
import { OrdersView } from './components/OrdersView';
import { AdminView } from './components/AdminView';

const CATEGORIES: Category[] = ['All', 'Dry Pan', 'Mouth Freshner'];

const CART_STORAGE_KEY = 'df_cart_v2';
const WISHLIST_STORAGE_KEY = 'df_wishlist_v2';

export default function App() {
  const { lang, setLang, t, localizeProduct, localizeCategory } = useI18n();
  const [page, setPage] = useState<ActivePage>('shop');
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [activePromos, setActivePromos] = useState<{ code: string; description: string; minSubtotal: number }[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  const [category, setCategory] = useState<Category>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [inStockOnly, setInStockOnly] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [authOpen, setAuthOpen] = useState(false);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [promo, setPromo] = useState<PromoResult | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [wishlistOpen, setWishlistOpen] = useState(false);

  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterMsg, setNewsletterMsg] = useState('');

  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const catalogRef = useRef<HTMLElement>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const loadProducts = useCallback(async () => {
    try {
      const [prodRes, cfgRes] = await Promise.all([api.getProducts(), api.getConfig()]);
      setProducts(prodRes.products);
      setSettings(cfgRes.settings);
      setActivePromos(cfgRes.activePromos);
      document.title = `${cfgRes.settings.storeName} — ${cfgRes.settings.storeTagline}`;
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  const dynamicCategories = useMemo(() => {
    const base = settings?.categories || ['Tamboolam'];
    const used = new Set<string>(base);
    for (const p of products) {
      if (p.category) used.add(p.category);
    }
    return ['All', ...Array.from(used)];
  }, [settings, products]);

  const storeName = settings?.storeName || 'Angadi';

  useEffect(() => {
    loadProducts();
    if (getStoredToken()) {
      api
        .me()
        .then((res) => setUser(res.user))
        .catch(() => {});
    }
  }, [loadProducts]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore
    }
  }, [wishlist]);

  const visibleProducts = useMemo(() => {
    let list = [...products];
    if (category !== 'All') list = list.filter((p) => p.category === category);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((p) => {
        const lp = localizeProduct(p);
        return (
          p.name.toLowerCase().includes(q) ||
          lp.name.toLowerCase().includes(q) ||
          p.tagline.toLowerCase().includes(q) ||
          lp.tagline.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
        );
      });
    }
    if (inStockOnly) list = list.filter((p) => p.stock > 0);

    switch (sortBy) {
      case 'price-asc':
        list.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        list.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        list.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
        break;
      case 'newest':
        list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
      default:
        list.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    }
    return list;
  }, [products, category, searchQuery, sortBy, inStockOnly, lang]);

  const wishlistedProducts = useMemo(
    () => products.filter((p) => wishlist.includes(p.id)),
    [products, wishlist]
  );

  const cartCount = useMemo(() => cart.reduce((s, i) => s + i.quantity, 0), [cart]);

  function addToCart(
    product: Product,
    opts?: { variant?: string; price?: number; quantity?: number; openDrawer?: boolean }
  ) {
    if (product.stock <= 0) return;
    const defaultVariant = product.variants[0] || { label: 'Standard Pack', price: product.price };
    const variant = opts?.variant ?? defaultVariant.label;
    const unitPrice = opts?.price ?? defaultVariant.price;
    const qtyToAdd = opts?.quantity ?? 1;
    const key = `${product.id}__${variant}`;

    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        const nextQty = Math.min(product.stock, existing.quantity + qtyToAdd);
        return prev.map((i) =>
          i.key === key ? { ...i, quantity: nextQty, maxStock: product.stock } : i
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          name: product.name,
          price: unitPrice,
          image: product.image,
          variant,
          quantity: Math.min(product.stock, qtyToAdd),
          maxStock: product.stock,
        },
      ];
    });

    showToast(t.addedToCart);
    if (opts?.openDrawer) setCartOpen(true);
  }

  function updateCartQty(key: string, qty: number) {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.key !== key));
      return;
    }
    setCart((prev) =>
      prev.map((i) => (i.key === key ? { ...i, quantity: Math.min(i.maxStock, qty) } : i))
    );
  }

  function removeFromCart(key: string) {
    setCart((prev) => prev.filter((i) => i.key !== key));
  }

  function toggleWishlist(productId: string) {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      showToast(exists ? t.removedWishlist : t.savedWishlist);
      return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
    });
  }

  function navigate(next: ActivePage) {
    setPage(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleNewsletter(e: React.FormEvent) {
    e.preventDefault();
    setNewsletterMsg('');
    try {
      const res = await api.subscribeNewsletter(newsletterEmail);
      setNewsletterMsg(res.message);
      setNewsletterEmail('');
    } catch (err) {
      setNewsletterMsg(err instanceof Error ? err.message : 'Subscription failed.');
    }
  }

  const relatedProducts = useMemo(() => {
    if (!activeProduct) return [];
    return products.filter((p) => p.id !== activeProduct.id).slice(0, 3);
  }, [activeProduct, products]);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F6] text-[#1A1918]">
      <Navbar
        storeName={storeName}
        freeShippingThreshold={settings?.freeShippingThreshold ?? 750}
        announcementPromo={activePromos[0]?.code}
        page={page}
        onNavigate={navigate}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        cartCount={cartCount}
        wishlistCount={wishlist.length}
        user={user}
        onOpenCart={() => setCartOpen(true)}
        onOpenWishlist={() => setWishlistOpen(true)}
        onOpenAuth={() => setAuthOpen(true)}
      />

      <main className="flex-1">
        {page === 'shop' && (
          <>
            {!searchQuery && category === 'All' && (
              <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
                <div className="relative overflow-hidden rounded-[28px] bg-[#E9E4DC] min-h-[380px] sm:min-h-[440px] flex items-center">
                  <img
                    src="/images/hero.jpg"
                    alt="Traditional Indian Tamboolam ingredients: Calcutta betel leaves, roasted saunf, cardamom, cloves, gulkand, and ghee-roasted betel nut"
                    className="absolute inset-0 h-full w-full object-cover object-center"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#FAF9F6]/94 via-[#FAF9F6]/70 to-transparent sm:from-[#F4EFE7]/88 sm:via-[#F4EFE7]/45" />

                  <div className="relative z-10 max-w-xl px-7 py-12 sm:px-12 lg:px-16">
                    <span className="inline-block rounded-full bg-[#1E3A2F]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-[#1E3A2F]">
                      {t.heroEyebrow}
                    </span>
                    <h1 className="font-editorial mt-4 text-4xl font-medium leading-[1.12] tracking-tight text-[#1A1918] sm:text-5xl lg:text-[52px]">
                      {t.heroTitle}
                    </h1>
                    <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[#4F4B45]">
                      {t.heroSubtitle}
                    </p>
                    <div className="mt-7 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                        }
                        className="flex items-center gap-2 rounded-full bg-[#1E3A2F] px-6 py-3 text-[14px] font-semibold text-[#FAF9F6] transition-colors hover:bg-[#152B22] cursor-pointer"
                      >
                        {t.heroCtaPrimary}
                        <ArrowRight className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCategory('Tamboolam');
                          catalogRef.current?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="rounded-full border border-[#1A1918]/25 bg-white/75 px-6 py-3 text-[14px] font-medium text-[#1A1918] backdrop-blur-sm transition-colors hover:bg-white cursor-pointer"
                      >
                        {t.heroCtaSecondary}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Trust Strip */}
                <div className="mt-6 grid grid-cols-2 gap-3 rounded-2xl border border-[#E6E2DA] bg-white px-5 py-4 lg:grid-cols-4">
                  {[
                    { icon: Truck, title: t.trustShippingTitle, sub: t.trustShippingSub },
                    { icon: Leaf, title: t.trustVegTitle, sub: t.trustVegSub },
                    { icon: ShieldCheck, title: t.trustHygienicTitle, sub: t.trustHygienicSub },
                    { icon: Sparkles, title: t.trustPaymentTitle, sub: t.trustPaymentSub },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.title} className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F3F1EC] text-[#1E3A2F]">
                          <Icon className="h-[18px] w-[18px]" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-[#1A1918]">
                            {item.title}
                          </p>
                          <p className="truncate text-[12px] text-[#66615A]">{item.sub}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            <section ref={catalogRef} className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
              <div className="flex flex-col gap-5 border-b border-[#E6E2DA] pb-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h2 className="font-editorial text-3xl font-medium tracking-tight text-[#1A1918]">
                      {searchQuery
                        ? `${t.resultsFor} “${searchQuery}”`
                        : category === 'All'
                          ? t.catalogTitleAll
                          : localizeCategory(category)}
                    </h2>
                    <p className="mt-1 text-[13px] text-[#66615A]">
                      {visibleProducts.length} {t.productsLabel}
                      {visibleProducts.length === 1 ? '' : t.productsPlural} · {t.pricesSourceNote}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <label className="flex items-center gap-2 rounded-full border border-[#E6E2DA] bg-white px-3.5 py-2 text-[12px] font-medium text-[#4F4B45] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={inStockOnly}
                        onChange={(e) => setInStockOnly(e.target.checked)}
                        className="h-3.5 w-3.5 rounded accent-[#1E3A2F]"
                      />
                      {t.inStockOnly}
                    </label>
                    <div className="flex items-center gap-1.5 rounded-full border border-[#E6E2DA] bg-white px-3.5 py-1.5">
                      <SlidersHorizontal className="h-3.5 w-3.5 text-[#8B857B]" />
                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        aria-label="Sort products"
                        className="bg-transparent text-[13px] font-medium text-[#1A1918] focus:outline-none cursor-pointer"
                      >
                        <option value="featured">{t.sortFeatured}</option>
                        <option value="price-asc">{t.sortPriceAsc}</option>
                        <option value="price-desc">{t.sortPriceDesc}</option>
                        <option value="rating">{t.sortRating}</option>
                        <option value="newest">{t.sortNewest}</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 overflow-x-auto pb-1">
                  {dynamicCategories.map((c) => {
                    const active = category === c;
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCategory(c)}
                        className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-medium transition-all cursor-pointer ${
                          active
                            ? 'bg-[#1E3A2F] text-[#FAF9F6]'
                            : 'border border-[#E6E2DA] bg-white text-[#4F4B45] hover:border-[#1E3A2F] hover:text-[#1A1918]'
                        }`}
                      >
                        {localizeCategory(c)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {loadingProducts ? (
                <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="animate-pulse">
                      <div className="aspect-[4/5] rounded-2xl bg-[#ECE8E0]" />
                      <div className="mt-3 h-4 w-2/3 rounded bg-[#ECE8E0]" />
                      <div className="mt-2 h-3 w-1/2 rounded bg-[#ECE8E0]" />
                    </div>
                  ))}
                </div>
              ) : visibleProducts.length === 0 ? (
                <div className="mt-14 rounded-3xl border border-dashed border-[#D6D1C7] bg-white/60 py-16 text-center">
                  <p className="font-editorial text-2xl text-[#1A1918]">{t.noMatchingTitle}</p>
                  <p className="mt-1 text-[14px] text-[#66615A]">{t.noMatchingSub}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setCategory('All');
                      setSearchQuery('');
                      setInStockOnly(false);
                    }}
                    className="mt-5 rounded-full bg-[#1E3A2F] px-5 py-2 text-[13px] font-semibold text-white cursor-pointer"
                  >
                    {t.resetFilters}
                  </button>
                </div>
              ) : (
                <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                  {visibleProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      isWishlisted={wishlist.includes(product.id)}
                      onToggleWishlist={toggleWishlist}
                      onQuickAdd={(p) => addToCart(p, { openDrawer: true })}
                      onOpen={(p) => setActiveProduct(p)}
                    />
                  ))}
                </div>
              )}
            </section>

            <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
              <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-[#1E3A2F] px-8 py-10 text-[#FAF9F6] md:flex-row md:items-center md:px-12">
                <div className="max-w-md">
                  <h2 className="font-editorial text-2xl sm:text-3xl font-medium">
                    {t.newsletterTitle}
                  </h2>
                  <p className="mt-1.5 text-[14px] text-[#DCE4DE]">{t.newsletterSub}</p>
                </div>
                <form onSubmit={handleNewsletter} className="w-full max-w-md">
                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    <input
                      type="email"
                      required
                      value={newsletterEmail}
                      onChange={(e) => setNewsletterEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="flex-1 rounded-full bg-white/12 px-4 py-3 text-[14px] text-white placeholder:text-white/60 border border-white/20 focus:border-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded-full bg-[#FAF9F6] px-6 py-3 text-[14px] font-semibold text-[#1E3A2F] hover:bg-white cursor-pointer"
                    >
                      {t.subscribe}
                    </button>
                  </div>
                  {newsletterMsg && (
                    <p className="mt-2.5 text-[12px] text-[#E6EFE9]">{newsletterMsg}</p>
                  )}
                </form>
              </div>
            </section>
          </>
        )}

        {page === 'checkout' && (
          <CheckoutView
            items={cart}
            promo={promo}
            user={user}
            settings={settings}
            onApplyPromo={setPromo}
            onBack={() => navigate('shop')}
            onOrderPlaced={(order) => {
              setConfirmedOrder(order);
              setCart([]);
              setPromo(null);
              loadProducts();
              if (user) {
                api
                  .me()
                  .then((r) => setUser(r.user))
                  .catch(() => {});
              }
              navigate('confirmation');
            }}
          />
        )}

        {page === 'confirmation' && confirmedOrder && (
          <OrderConfirmationView
            order={confirmedOrder}
            onTrackOrder={() => navigate('orders')}
            onContinueShopping={() => navigate('shop')}
          />
        )}

        {page === 'orders' && (
          <OrdersView
            user={user}
            recentOrder={confirmedOrder}
            onOpenAuth={() => setAuthOpen(true)}
            onOrderCancelled={() => {
              loadProducts();
              showToast(t.orderCancelledToast);
            }}
          />
        )}

        {page === 'admin' && <AdminView onStoreChanged={loadProducts} />}
      </main>

      <footer className="border-t border-[#E6E2DA] bg-[#F3F1EC] no-print">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <span className="font-editorial text-2xl font-medium tracking-tight text-[#1A1918]">
                {storeName.toLowerCase()}
                <span className="text-[#1E3A2F]">.</span>
              </span>
              <p className="mt-3 max-w-xs text-[13px] leading-relaxed text-[#66615A]">
                {t.footerTagline}
              </p>
              <p className="mt-3 flex items-center gap-1.5 text-[12px] text-[#4F4B45]">
                <MapPin className="h-3.5 w-3.5 text-[#1E3A2F]" />
                {settings?.location || 'Hubballi, Karnataka'}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-[12px] text-[#4F4B45]">
                <Phone className="h-3.5 w-3.5 text-[#1E3A2F]" />
                {settings?.supportPhone || '+91 94800 90845'} ·{' '}
                {settings?.supportEmail || 'hello@angadi.in'}
              </p>

              {/* Footer Language Switch */}
              <div className="mt-4 inline-flex items-center rounded-full border border-[#D6D0C5] bg-white p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`rounded-full px-3 py-1 cursor-pointer ${
                    lang === 'en' ? 'bg-[#1E3A2F] text-white' : 'text-[#66615A]'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLang('kn')}
                  className={`rounded-full px-3 py-1 cursor-pointer ${
                    lang === 'kn' ? 'bg-[#1E3A2F] text-white' : 'text-[#66615A]'
                  }`}
                >
                  ಕನ್ನಡ
                </button>
              </div>
            </div>
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[#1A1918]">
                {t.footerCategories}
              </p>
              <ul className="mt-3 space-y-2 text-[13px] text-[#66615A]">
                {dynamicCategories.slice(1, 6).map((c) => (
                  <li key={c}>
                    <button
                      type="button"
                      onClick={() => {
                        setCategory(c);
                        navigate('shop');
                      }}
                      className="hover:text-[#1E3A2F] cursor-pointer"
                    >
                      {localizeCategory(c)}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[#1A1918]">
                {t.footerCare}
              </p>
              <ul className="mt-3 space-y-2 text-[13px] text-[#66615A]">
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('orders')}
                    className="hover:text-[#1E3A2F] cursor-pointer"
                  >
                    {t.footerTrack}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setWishlistOpen(true)}
                    className="hover:text-[#1E3A2F] cursor-pointer"
                  >
                    {t.footerSaved}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setAuthOpen(true)}
                    className="hover:text-[#1E3A2F] cursor-pointer"
                  >
                    {t.footerAccount}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('admin')}
                    className="hover:text-[#1E3A2F] cursor-pointer"
                  >
                    {t.footerManage}
                  </button>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[#1A1918]">
                {t.footerPromos}
              </p>
              <ul className="mt-3 space-y-2 text-[13px] text-[#66615A]">
                {activePromos.length === 0 ? (
                  <li className="text-[#8B857B]">Add codes in Manage → Discounts</li>
                ) : (
                  activePromos.slice(0, 4).map((ap) => (
                    <li key={ap.code}>
                      <code className="rounded bg-white px-1.5 py-0.5 font-semibold text-[#1E3A2F]">
                        {ap.code}
                      </code>{' '}
                      — {ap.description}
                    </li>
                  ))
                )}
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-[#E6E2DA] pt-6 text-[12px] text-[#8B857B] sm:flex-row">
            <p>{t.footerCopy}</p>
            <p>{t.footerSource}</p>
          </div>
        </div>
      </footer>

      {activeProduct && (
        <ProductModal
          product={activeProduct}
          relatedProducts={relatedProducts}
          isWishlisted={wishlist.includes(activeProduct.id)}
          user={user}
          onClose={() => setActiveProduct(null)}
          onToggleWishlist={toggleWishlist}
          onAddToCart={(product, opts) => {
            addToCart(product, { ...opts, openDrawer: true });
            setActiveProduct(null);
          }}
          onBuyNow={(product, opts) => {
            addToCart(product, { ...opts, openDrawer: false });
            setActiveProduct(null);
            navigate('checkout');
          }}
          onSelectRelated={(p) => setActiveProduct(p)}
          onProductUpdated={(updated) => {
            setActiveProduct(updated);
            setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
          }}
        />
      )}

      <CartDrawer
        open={cartOpen}
        items={cart}
        promo={promo}
        settings={settings}
        onClose={() => setCartOpen(false)}
        onUpdateQty={updateCartQty}
        onRemove={removeFromCart}
        onApplyPromo={setPromo}
        onCheckout={() => {
          setCartOpen(false);
          navigate('checkout');
        }}
      />

      <WishlistDrawer
        open={wishlistOpen}
        products={wishlistedProducts}
        onClose={() => setWishlistOpen(false)}
        onRemove={toggleWishlist}
        onMoveToCart={(product) => {
          addToCart(product, { openDrawer: true });
          setWishlistOpen(false);
        }}
        onOpenProduct={(product) => setActiveProduct(product)}
      />

      <AuthModal
        open={authOpen}
        user={user}
        onClose={() => setAuthOpen(false)}
        onAuthChange={setUser}
        onViewOrders={() => navigate('orders')}
      />

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 flex items-center gap-2 rounded-full bg-[#1A1918] px-5 py-2.5 text-[13px] font-medium text-[#FAF9F6] shadow-xl animate-slide-up no-print">
          <Check className="h-4 w-4 text-emerald-400" />
          {toast}
        </div>
      )}
    </div>
  );
}
