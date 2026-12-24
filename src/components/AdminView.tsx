import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CreditCard,
  IndianRupee,
  Package,
  Plus,
  ShoppingCart,
  Tag,
  Trash2,
} from 'lucide-react';
import type {
  Order,
  OrderStatus,
  PaymentProvider,
  Product,
  ProductVariant,
  PromoCode,
  StoreSettings,
} from '../types';
import { api, formatCurrency, formatDate } from '../api';
import { useI18n } from '../i18n';

const STATUS_OPTIONS: OrderStatus[] = [
  'Placed',
  'Confirmed',
  'Packed',
  'Shipped',
  'Delivered',
  'Cancelled',
];

const PRODUCT_IMAGES = [
  { label: 'Elite Dry Pan', url: '/images/elite-dry-pan.jpg' },
  { label: 'Premium Dry Pan', url: '/images/premium-dry-pan.jpg' },
  { label: 'Ghee-Roasted Haladike', url: '/images/haladike.jpg' },
  { label: 'Ghee-Roasted Raashi Adike', url: '/images/raashi-adike.jpg' },
  { label: 'Special Saunf', url: '/images/special-saunf.jpg' },
  { label: 'Masala Saunf', url: '/images/masala-saunf.jpg' },
  { label: 'Tamboolam Hero', url: '/images/hero.jpg' },
];

interface AdminViewProps {
  onStoreChanged: () => void;
}

export function AdminView({ onStoreChanged }: AdminViewProps) {
  const { t, localizeStatus } = useI18n();
  const [tab, setTab] = useState<'orders' | 'products' | 'discounts' | 'settings'>('orders');
  const [metrics, setMetrics] = useState({
    totalRevenue: 0,
    orderCount: 0,
    activeOrderCount: 0,
    productCount: 0,
    lowStockCount: 0,
  });
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  // Add Product form state
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [nameKn, setNameKn] = useState('');
  const [brand, setBrand] = useState('');
  const [tagline, setTagline] = useState('');
  const [taglineKn, setTaglineKn] = useState('');
  const [category, setCategory] = useState('Homegrown Fruits');
  const [customCategory, setCustomCategory] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('25');
  const [image, setImage] = useState('/images/hero.jpg');
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [badge, setBadge] = useState('New');
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [variantLabel, setVariantLabel] = useState('');
  const [variantPrice, setVariantPrice] = useState('');
  const [adding, setAdding] = useState(false);

  // Promo form state
  const [promoCode, setPromoCode] = useState('');
  const [promoDesc, setPromoDesc] = useState('');
  const [promoType, setPromoType] = useState<'percent' | 'fixed' | 'shipping'>('percent');
  const [promoValue, setPromoValue] = useState('15');
  const [promoMin, setPromoMin] = useState('0');
  const [promoFreeShip, setPromoFreeShip] = useState(false);
  const [addingPromo, setAddingPromo] = useState(false);

  // Settings saving state
  const [savingSettings, setSavingSettings] = useState(false);
  const [newCategoryInput, setNewCategoryInput] = useState('');

  function flash(msg: string) {
    setNotice(msg);
    setTimeout(() => setNotice(null), 2800);
  }

  async function refresh() {
    setLoading(true);
    try {
      const data = await api.getAdminOverview();
      setMetrics(data.metrics);
      setOrders(data.orders);
      setProducts(data.products);
      setPromos(data.promos);
      setSettings(data.settings);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleStatusChange(orderId: string, status: OrderStatus) {
    await api.updateOrderStatus(orderId, status);
    await refresh();
    onStoreChanged();
    flash(`Order ${orderId} updated to ${status}`);
  }

  async function handleStockChange(productId: string, nextStock: number) {
    await api.updateProductStock(productId, Math.max(0, nextStock));
    await refresh();
    onStoreChanged();
  }

  async function handleDeleteProduct(productId: string, productName: string) {
    if (!window.confirm(`Delete "${productName}" from the catalog?`)) return;
    await api.deleteProduct(productId);
    await refresh();
    onStoreChanged();
    flash(`Deleted ${productName}`);
  }

  function handleAddVariant() {
    if (!variantLabel.trim() || Number(variantPrice) <= 0) return;
    setVariants((prev) => [
      ...prev,
      { label: variantLabel.trim(), price: Number(variantPrice), inStock: true },
    ]);
    setVariantLabel('');
    setVariantPrice('');
  }

  async function handleAddProduct(e: React.FormEvent) {
    e.preventDefault();
    setAdding(true);
    try {
      const finalCategory = category === '__custom__' ? customCategory.trim() : category;
      const finalImage = customImageUrl.trim() || image;
      const finalPrice =
        variants.length > 0 ? Math.min(...variants.map((v) => v.price)) : Number(price);

      await api.createProduct({
        name,
        nameKn: nameKn || undefined,
        brand: brand || settings?.storeName || 'House Brand',
        tagline,
        taglineKn: taglineKn || undefined,
        description: tagline,
        category: finalCategory || 'Tamboolam',
        price: finalPrice,
        stock: Number(stock),
        image: finalImage,
        badge,
        variants: variants.length > 0 ? variants : undefined,
      });
      setName('');
      setNameKn('');
      setBrand('');
      setTagline('');
      setTaglineKn('');
      setPrice('');
      setStock('25');
      setCustomImageUrl('');
      setCustomCategory('');
      setVariants([]);
      setShowAdd(false);
      await refresh();
      onStoreChanged();
      flash('New product published to storefront!');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to create product.');
    } finally {
      setAdding(false);
    }
  }

  async function handleAddPromo(e: React.FormEvent) {
    e.preventDefault();
    setAddingPromo(true);
    try {
      await api.createPromo({
        code: promoCode,
        description: promoDesc,
        type: promoType,
        value: Number(promoValue) || 0,
        minSubtotal: Number(promoMin) || 0,
        freeShipping: promoFreeShip,
      });
      setPromoCode('');
      setPromoDesc('');
      setPromoValue('15');
      setPromoMin('0');
      setPromoFreeShip(false);
      await refresh();
      onStoreChanged();
      flash('Discount code created!');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to create promo code.');
    } finally {
      setAddingPromo(false);
    }
  }

  async function handleTogglePromo(promo: PromoCode) {
    await api.updatePromo(promo.id, { active: !promo.active });
    await refresh();
    onStoreChanged();
    flash(`${promo.code} ${promo.active ? 'paused' : 'activated'}`);
  }

  async function handleDeletePromo(promo: PromoCode) {
    if (!window.confirm(`Delete promo code "${promo.code}"?`)) return;
    await api.deletePromo(promo.id);
    await refresh();
    onStoreChanged();
    flash(`Deleted ${promo.code}`);
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSavingSettings(true);
    try {
      await api.updateSettings(settings);
      await refresh();
      onStoreChanged();
      flash('Store settings & payment gateways saved!');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSavingSettings(false);
    }
  }

  const categories = settings?.categories || [
    'Tamboolam',
    'Homegrown Fruits',
    'Homemade Dishes',
    'Sweets & Snacks',
    'Spices & Pickles',
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E6E2DA] pb-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#1E3A2F]">
            {t.storeOps}
          </p>
          <h1 className="font-editorial mt-1 text-3xl sm:text-4xl font-medium text-[#1A1918]">
            {t.manageStorefront}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          {notice && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1E3A2F]/10 px-3 py-1.5 text-[12px] font-medium text-[#1E3A2F]">
              <Check className="h-3.5 w-3.5" />
              {notice}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              setTab('products');
              setShowAdd((v) => !v);
            }}
            className="flex items-center gap-1.5 rounded-full bg-[#1E3A2F] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#152B22] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            {t.addProduct}
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E6E2DA] bg-white p-5">
          <div className="flex items-center justify-between text-[#66615A]">
            <span className="text-[12px] font-medium">{t.revenue}</span>
            <IndianRupee className="h-4 w-4 text-[#1E3A2F]" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-[#1A1918]">
            {formatCurrency(metrics.totalRevenue)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E6E2DA] bg-white p-5">
          <div className="flex items-center justify-between text-[#66615A]">
            <span className="text-[12px] font-medium">{t.ordersCount}</span>
            <ShoppingCart className="h-4 w-4 text-[#1E3A2F]" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-[#1A1918]">{metrics.orderCount}</p>
        </div>
        <div className="rounded-2xl border border-[#E6E2DA] bg-white p-5">
          <div className="flex items-center justify-between text-[#66615A]">
            <span className="text-[12px] font-medium">{t.productsCount}</span>
            <Package className="h-4 w-4 text-[#1E3A2F]" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-[#1A1918]">{metrics.productCount}</p>
        </div>
        <div className="rounded-2xl border border-[#E6E2DA] bg-white p-5">
          <div className="flex items-center justify-between text-[#66615A]">
            <span className="text-[12px] font-medium">{t.lowStock}</span>
            <AlertTriangle className="h-4 w-4 text-[#B86B35]" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-[#B86B35]">{metrics.lowStockCount}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-8 flex gap-5 overflow-x-auto border-b border-[#E6E2DA]">
        {[
          { id: 'orders' as const, label: `${t.ordersCount} (${orders.length})` },
          { id: 'products' as const, label: `${t.productsCount} (${products.length})` },
          { id: 'discounts' as const, label: `Discounts (${promos.length})` },
          { id: 'settings' as const, label: 'Store & Payment Gateways' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`shrink-0 pb-3 text-[14px] font-semibold cursor-pointer ${
              tab === item.id
                ? 'border-b-2 border-[#1E3A2F] text-[#1E3A2F]'
                : 'text-[#8B857B] hover:text-[#1A1918]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="py-10 text-center text-[14px] text-[#66615A]">Loading store data...</p>
      ) : tab === 'orders' ? (
        <div className="mt-5 overflow-x-auto rounded-2xl border border-[#E6E2DA] bg-white">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-[#E6E2DA] bg-[#FAF9F6] text-[11px] uppercase tracking-wider text-[#66615A]">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E2DA]">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-[#FAF9F6]/60">
                  <td className="px-4 py-3.5 font-semibold text-[#1A1918]">{o.id}</td>
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-[#1A1918]">{o.shippingAddress.fullName}</p>
                    <p className="text-[12px] text-[#66615A]">{o.customerEmail}</p>
                  </td>
                  <td className="px-4 py-3.5 text-[#4F4B45]">
                    {o.items.reduce((s, i) => s + i.quantity, 0)} item(s)
                  </td>
                  <td className="px-4 py-3.5 text-[#66615A]">{formatDate(o.createdAt)}</td>
                  <td className="px-4 py-3.5 font-semibold text-[#1A1918]">
                    {formatCurrency(o.total)}
                  </td>
                  <td className="px-4 py-3.5">
                    <select
                      value={o.status}
                      onChange={(e) => handleStatusChange(o.id, e.target.value as OrderStatus)}
                      className="rounded-lg border border-[#E6E2DA] bg-[#FAF9F6] px-2.5 py-1.5 text-[12px] font-medium focus:border-[#1E3A2F] focus:outline-none"
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {localizeStatus(st)}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : tab === 'products' ? (
        <div className="mt-5 space-y-6">
          {showAdd && (
            <form
              onSubmit={handleAddProduct}
              className="rounded-3xl border border-[#E6E2DA] bg-white p-6"
            >
              <h2 className="text-[16px] font-semibold text-[#1A1918]">Add New Product</h2>
              <p className="mt-0.5 text-[12px] text-[#66615A]">
                Add homegrown fruits, homemade dishes, sweets, spices, or more makers alongside
                Tamboolam.
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Product name (English) *"
                  className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[13px]"
                />
                <input
                  value={nameKn}
                  onChange={(e) => setNameKn(e.target.value)}
                  placeholder="Product name (ಕನ್ನಡ - optional)"
                  className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[13px]"
                />
                <input
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="Maker / Brand (e.g. Deshpande Foods, Home Farm)"
                  className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[13px]"
                />
                <input
                  required
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="Short description *"
                  className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[13px] sm:col-span-2"
                />
                <input
                  value={taglineKn}
                  onChange={(e) => setTaglineKn(e.target.value)}
                  placeholder="Short description (ಕನ್ನಡ - optional)"
                  className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[13px]"
                />
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[13px]"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value="__custom__">+ Create new category...</option>
                </select>
                {category === '__custom__' && (
                  <input
                    required
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    placeholder="New category name"
                    className="rounded-xl border border-[#1E3A2F] bg-white px-3.5 py-2.5 text-[13px]"
                  />
                )}
                <input
                  required={variants.length === 0}
                  type="number"
                  min="1"
                  step="1"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="Base Price (₹) *"
                  className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[13px]"
                />
                <input
                  required
                  type="number"
                  min="0"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  placeholder="Stock quantity *"
                  className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[13px]"
                />
                <select
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[13px]"
                >
                  <option value="New">Badge: New</option>
                  <option value="Fresh">Badge: Fresh</option>
                  <option value="Bestseller">Badge: Bestseller</option>
                  <option value="Popular">Badge: Popular</option>
                  <option value="Value Pack">Badge: Value Pack</option>
                </select>
                <select
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[13px]"
                >
                  {PRODUCT_IMAGES.map((img) => (
                    <option key={img.url} value={img.url}>
                      Preset: {img.label}
                    </option>
                  ))}
                </select>
                <input
                  value={customImageUrl}
                  onChange={(e) => setCustomImageUrl(e.target.value)}
                  placeholder="Or paste image URL (https://...)"
                  className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[13px]"
                />
              </div>

              {/* Optional weight/pack variants */}
              <div className="mt-4 rounded-2xl border border-[#E6E2DA] bg-[#FAF9F6] p-4">
                <p className="text-[12px] font-semibold text-[#1A1918]">
                  Optional Weight / Pack Variants
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <input
                    value={variantLabel}
                    onChange={(e) => setVariantLabel(e.target.value)}
                    placeholder="e.g. 500 gm or 1 Dozen"
                    className="rounded-lg border border-[#E6E2DA] bg-white px-3 py-1.5 text-[12px]"
                  />
                  <input
                    type="number"
                    min="1"
                    value={variantPrice}
                    onChange={(e) => setVariantPrice(e.target.value)}
                    placeholder="Price (₹)"
                    className="w-28 rounded-lg border border-[#E6E2DA] bg-white px-3 py-1.5 text-[12px]"
                  />
                  <button
                    type="button"
                    onClick={handleAddVariant}
                    className="rounded-lg border border-[#1E3A2F] px-3 py-1.5 text-[12px] font-medium text-[#1E3A2F] hover:bg-[#1E3A2F] hover:text-white cursor-pointer"
                  >
                    + Add Variant
                  </button>
                </div>
                {variants.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {variants.map((v, i) => (
                      <span
                        key={`${v.label}-${i}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#E6E2DA] px-3 py-1 text-[12px]"
                      >
                        <strong>{v.label}</strong> — {formatCurrency(v.price)}
                        <button
                          type="button"
                          onClick={() => setVariants((prev) => prev.filter((_, idx) => idx !== i))}
                          className="text-red-600 hover:text-red-800 cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  type="submit"
                  disabled={adding}
                  className="rounded-xl bg-[#1E3A2F] px-5 py-2.5 text-[13px] font-semibold text-white cursor-pointer"
                >
                  {adding ? 'Publishing...' : 'Publish Product'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="rounded-xl border border-[#E6E2DA] px-4 py-2.5 text-[13px] text-[#66615A] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto rounded-2xl border border-[#E6E2DA] bg-white">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-[#E6E2DA] bg-[#FAF9F6] text-[11px] uppercase tracking-wider text-[#66615A]">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Maker</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E2DA]">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FAF9F6]/60">
                    <td className="flex items-center gap-3 px-4 py-3">
                      <img
                        src={p.image}
                        alt={p.name}
                        className="h-10 w-10 rounded-lg bg-[#F3F1EC] object-cover"
                      />
                      <span className="font-semibold text-[#1A1918]">{p.name}</span>
                    </td>
                    <td className="px-4 py-3 text-[#4F4B45]">{p.brand || 'House Brand'}</td>
                    <td className="px-4 py-3 text-[#66615A]">{p.category}</td>
                    <td className="px-4 py-3 font-medium text-[#1A1918]">
                      {p.maxPrice && p.maxPrice > p.price
                        ? `${formatCurrency(p.price)} – ${formatCurrency(p.maxPrice)}`
                        : formatCurrency(p.price)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
                          p.stock === 0
                            ? 'bg-red-50 text-red-700'
                            : p.stock <= 8
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-[#1E3A2F]/10 text-[#1E3A2F]'
                        }`}
                      >
                        {p.stock}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleStockChange(p.id, p.stock - 1)}
                          className="h-7 w-7 rounded-lg border border-[#E6E2DA] bg-[#FAF9F6] hover:bg-[#E6E2DA] cursor-pointer"
                        >
                          -
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStockChange(p.id, p.stock + 5)}
                          className="rounded-lg border border-[#E6E2DA] bg-[#FAF9F6] px-2.5 py-1 text-[12px] font-medium hover:bg-[#1E3A2F] hover:text-white cursor-pointer"
                        >
                          +5
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${p.name}`}
                          onClick={() => handleDeleteProduct(p.id, p.name)}
                          className="ml-1 rounded-lg p-1.5 text-[#8B857B] hover:bg-red-50 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'discounts' ? (
        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          {/* Create Promo Form */}
          <form
            onSubmit={handleAddPromo}
            className="rounded-3xl border border-[#E6E2DA] bg-white p-6 lg:col-span-5 h-fit"
          >
            <h2 className="flex items-center gap-2 text-[16px] font-semibold text-[#1A1918]">
              <Tag className="h-4 w-4 text-[#1E3A2F]" />
              Create Discount Code
            </h2>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#4F4B45]">Code *</label>
                <input
                  required
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase().replace(/\s+/g, ''))}
                  placeholder="FESTIVE15"
                  className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[13px] font-semibold uppercase"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#4F4B45]">
                  Discount Type
                </label>
                <select
                  value={promoType}
                  onChange={(e) => setPromoType(e.target.value as 'percent' | 'fixed' | 'shipping')}
                  className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[13px]"
                >
                  <option value="percent">Percentage Off (%)</option>
                  <option value="fixed">Flat Amount Off (₹)</option>
                  <option value="shipping">Free Shipping Only</option>
                </select>
              </div>
              {promoType !== 'shipping' && (
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#4F4B45]">
                    {promoType === 'percent' ? 'Percent Off (%)' : 'Amount Off (₹)'}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={promoType === 'percent' ? 90 : 10000}
                    value={promoValue}
                    onChange={(e) => setPromoValue(e.target.value)}
                    className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[13px]"
                  />
                </div>
              )}
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#4F4B45]">
                  Minimum Order Value (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={promoMin}
                  onChange={(e) => setPromoMin(e.target.value)}
                  className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[13px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#4F4B45]">
                  Description (optional)
                </label>
                <input
                  value={promoDesc}
                  onChange={(e) => setPromoDesc(e.target.value)}
                  placeholder="15% off harvest specials"
                  className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[13px]"
                />
              </div>
              <label className="flex items-center gap-2 text-[13px] text-[#4F4B45] cursor-pointer">
                <input
                  type="checkbox"
                  checked={promoFreeShip || promoType === 'shipping'}
                  disabled={promoType === 'shipping'}
                  onChange={(e) => setPromoFreeShip(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#1E3A2F]"
                />
                Include free standard shipping
              </label>
              <button
                type="submit"
                disabled={addingPromo}
                className="w-full rounded-xl bg-[#1E3A2F] py-2.5 text-[13px] font-semibold text-white hover:bg-[#152B22] cursor-pointer"
              >
                {addingPromo ? 'Creating...' : 'Create Discount Code'}
              </button>
            </div>
          </form>

          {/* Existing Promos */}
          <div className="space-y-3 lg:col-span-7">
            {promos.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E6E2DA] bg-white p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <code className="rounded-md bg-[#F3F1EC] px-2.5 py-1 text-[13px] font-bold text-[#1E3A2F]">
                      {p.code}
                    </code>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        p.active
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-[#F3F1EC] text-[#66615A]'
                      }`}
                    >
                      {p.active ? 'Active' : 'Paused'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[13px] text-[#4F4B45]">{p.description}</p>
                  <p className="text-[11px] text-[#8B857B]">
                    Min order: {p.minSubtotal ? formatCurrency(p.minSubtotal) : 'None'}
                    {p.freeShipping ? ' · Free shipping included' : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleTogglePromo(p)}
                    className="rounded-lg border border-[#E6E2DA] px-3 py-1.5 text-[12px] font-medium hover:border-[#1E3A2F] cursor-pointer"
                  >
                    {p.active ? 'Pause' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePromo(p)}
                    aria-label={`Delete ${p.code}`}
                    className="rounded-lg p-1.5 text-[#8B857B] hover:bg-red-50 hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        settings && (
          <form onSubmit={handleSaveSettings} className="mt-5 grid gap-6 lg:grid-cols-2">
            {/* Store Identity & Shipping */}
            <section className="rounded-3xl border border-[#E6E2DA] bg-white p-6 space-y-4">
              <h2 className="text-[16px] font-semibold text-[#1A1918]">Store Identity & Contact</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#4F4B45]">
                    Brand / Store Name
                  </label>
                  <input
                    value={settings.storeName}
                    onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
                    className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2 text-[13px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#4F4B45]">
                    Location
                  </label>
                  <input
                    value={settings.location}
                    onChange={(e) => setSettings({ ...settings, location: e.target.value })}
                    className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2 text-[13px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#4F4B45]">
                    Support Email
                  </label>
                  <input
                    value={settings.supportEmail}
                    onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                    className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2 text-[13px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#4F4B45]">
                    Support Phone / WhatsApp
                  </label>
                  <input
                    value={settings.supportPhone}
                    onChange={(e) => setSettings({ ...settings, supportPhone: e.target.value })}
                    className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2 text-[13px]"
                  />
                </div>
              </div>

              <div className="border-t border-[#E6E2DA] pt-4">
                <h3 className="text-[14px] font-semibold text-[#1A1918]">Shipping & GST</h3>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#4F4B45]">
                      Free Ship Over (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={settings.freeShippingThreshold}
                      onChange={(e) =>
                        setSettings({ ...settings, freeShippingThreshold: Number(e.target.value) })
                      }
                      className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3 py-2 text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#4F4B45]">
                      Standard (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={settings.standardShippingFee}
                      onChange={(e) =>
                        setSettings({ ...settings, standardShippingFee: Number(e.target.value) })
                      }
                      className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3 py-2 text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#4F4B45]">
                      Express (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={settings.expressShippingFee}
                      onChange={(e) =>
                        setSettings({ ...settings, expressShippingFee: Number(e.target.value) })
                      }
                      className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3 py-2 text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#4F4B45]">
                      Next-Day (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={settings.overnightShippingFee}
                      onChange={(e) =>
                        setSettings({ ...settings, overnightShippingFee: Number(e.target.value) })
                      }
                      className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3 py-2 text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#4F4B45]">
                      GST Rate (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="28"
                      step="0.5"
                      value={Math.round(settings.taxRate * 1000) / 10}
                      onChange={(e) =>
                        setSettings({ ...settings, taxRate: Number(e.target.value) / 100 })
                      }
                      className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3 py-2 text-[13px]"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-[#E6E2DA] pt-4">
                <h3 className="text-[14px] font-semibold text-[#1A1918]">Storefront Categories</h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {settings.categories.map((cat) => (
                    <span
                      key={cat}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F1EC] px-3 py-1 text-[12px] font-medium text-[#1A1918]"
                    >
                      {cat}
                      {settings.categories.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setSettings({
                              ...settings,
                              categories: settings.categories.filter((c) => c !== cat),
                            })
                          }
                          className="text-[#66615A] hover:text-red-700 cursor-pointer"
                        >
                          ×
                        </button>
                      )}
                    </span>
                  ))}
                </div>
                <div className="mt-2.5 flex gap-2">
                  <input
                    value={newCategoryInput}
                    onChange={(e) => setNewCategoryInput(e.target.value)}
                    placeholder="Add category (e.g. Organic Honey)"
                    className="flex-1 rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3 py-2 text-[12px]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = newCategoryInput.trim();
                      if (val && !settings.categories.includes(val)) {
                        setSettings({ ...settings, categories: [...settings.categories, val] });
                      }
                      setNewCategoryInput('');
                    }}
                    className="rounded-xl border border-[#1E3A2F] px-3 py-2 text-[12px] font-medium text-[#1E3A2F] cursor-pointer"
                  >
                    + Add
                  </button>
                </div>
              </div>
            </section>

            {/* Payment Gateways */}
            <section className="rounded-3xl border border-[#E6E2DA] bg-white p-6 space-y-4 h-fit">
              <h2 className="flex items-center gap-2 text-[16px] font-semibold text-[#1A1918]">
                <CreditCard className="h-4 w-4 text-[#1E3A2F]" />
                Payment Gateways
              </h2>
              <p className="text-[12px] text-[#66615A]">
                Toggle accepted checkout methods and prepare live Indian payment gateway keys.
              </p>

              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#4F4B45]">
                  Active Payment Gateway
                </label>
                <select
                  value={settings.payments.provider}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      payments: {
                        ...settings.payments,
                        provider: e.target.value as PaymentProvider,
                      },
                    })
                  }
                  className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[13px] font-medium"
                >
                  <option value="demo">Demo Checkout (Simulated)</option>
                  <option value="razorpay">Razorpay (UPI, Cards, Netbanking — India)</option>
                  <option value="cashfree">Cashfree Payments (India)</option>
                  <option value="stripe">Stripe (Global Cards & UPI)</option>
                </select>
              </div>

              {settings.payments.provider === 'razorpay' && (
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#4F4B45]">
                    Razorpay Key ID (public)
                  </label>
                  <input
                    value={settings.payments.razorpayKeyId}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        payments: { ...settings.payments, razorpayKeyId: e.target.value },
                      })
                    }
                    placeholder="rzp_live_xxxxxxxxxxxx"
                    className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2 text-[13px]"
                  />
                </div>
              )}

              {settings.payments.provider === 'cashfree' && (
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#4F4B45]">
                    Cashfree App ID
                  </label>
                  <input
                    value={settings.payments.cashfreeAppId}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        payments: { ...settings.payments, cashfreeAppId: e.target.value },
                      })
                    }
                    placeholder="CF_APP_ID"
                    className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2 text-[13px]"
                  />
                </div>
              )}

              {settings.payments.provider === 'stripe' && (
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#4F4B45]">
                    Stripe Publishable Key
                  </label>
                  <input
                    value={settings.payments.stripePublishableKey}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        payments: { ...settings.payments, stripePublishableKey: e.target.value },
                      })
                    }
                    placeholder="pk_live_xxxxxxxxxxxx"
                    className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2 text-[13px]"
                  />
                </div>
              )}

              <div className="space-y-2.5 border-t border-[#E6E2DA] pt-4 text-[13px]">
                <label className="flex items-center justify-between rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-4 py-2.5 cursor-pointer">
                  <span className="font-medium text-[#1A1918]">UPI / GPay / PhonePe</span>
                  <input
                    type="checkbox"
                    checked={settings.payments.upiEnabled}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        payments: { ...settings.payments, upiEnabled: e.target.checked },
                      })
                    }
                    className="h-4 w-4 accent-[#1E3A2F]"
                  />
                </label>

                {settings.payments.upiEnabled && (
                  <input
                    value={settings.payments.upiId}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        payments: { ...settings.payments, upiId: e.target.value },
                      })
                    }
                    placeholder="Merchant UPI ID (e.g. yourstore@okaxis)"
                    className="w-full rounded-xl border border-[#E6E2DA] bg-white px-3.5 py-2 text-[13px]"
                  />
                )}

                <label className="flex items-center justify-between rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-4 py-2.5 cursor-pointer">
                  <span className="font-medium text-[#1A1918]">Credit / Debit Cards</span>
                  <input
                    type="checkbox"
                    checked={settings.payments.cardEnabled}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        payments: { ...settings.payments, cardEnabled: e.target.checked },
                      })
                    }
                    className="h-4 w-4 accent-[#1E3A2F]"
                  />
                </label>

                <label className="flex items-center justify-between rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-4 py-2.5 cursor-pointer">
                  <span className="font-medium text-[#1A1918]">Cash on Delivery (COD)</span>
                  <input
                    type="checkbox"
                    checked={settings.payments.codEnabled}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        payments: { ...settings.payments, codEnabled: e.target.checked },
                      })
                    }
                    className="h-4 w-4 accent-[#1E3A2F]"
                  />
                </label>

                {settings.payments.codEnabled && (
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#4F4B45]">
                      Extra COD Handling Fee (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={settings.payments.codFee}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          payments: { ...settings.payments, codFee: Number(e.target.value) },
                        })
                      }
                      className="w-36 rounded-xl border border-[#E6E2DA] bg-white px-3 py-2 text-[13px]"
                    />
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="w-full rounded-xl bg-[#1E3A2F] py-3 text-[14px] font-semibold text-white hover:bg-[#152B22] disabled:opacity-50 cursor-pointer"
              >
                {savingSettings ? 'Saving...' : 'Save Settings & Gateways'}
              </button>
            </section>
          </form>
        )
      )}
    </div>
  );
}
