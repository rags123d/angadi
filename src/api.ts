import type {
  DeliveryMethod,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductVariant,
  PromoCode,
  PromoResult,
  PublicStoreConfig,
  ShippingAddress,
  StoreSettings,
  User,
} from './types';

const TOKEN_KEY = 'df_auth_token';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getConfig() {
    return request<PublicStoreConfig>('/api/config');
  },

  getProducts(params?: { category?: string; q?: string; sort?: string; inStock?: boolean }) {
    const sp = new URLSearchParams();
    if (params?.category && params.category !== 'All') sp.set('category', params.category);
    if (params?.q) sp.set('q', params.q);
    if (params?.sort) sp.set('sort', params.sort);
    if (params?.inStock) sp.set('inStock', 'true');
    const qs = sp.toString();
    return request<{ products: Product[] }>(`/api/products${qs ? `?${qs}` : ''}`);
  },

  addReview(productId: string, body: { author: string; rating: number; title: string; comment: string }) {
    return request<{ product: Product }>(`/api/products/${productId}/reviews`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  validatePromo(code: string, subtotal: number) {
    return request<{ promo: PromoResult }>('/api/promos/validate', {
      method: 'POST',
      body: JSON.stringify({ code, subtotal }),
    });
  },

  register(name: string, email: string, password: string) {
    return request<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
  },

  login(email: string, password: string) {
    return request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  logout() {
    return request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  },

  me() {
    return request<{ user: User }>('/api/auth/me');
  },

  updateProfile(body: { name?: string; savedAddress?: Partial<ShippingAddress> }) {
    return request<{ user: User }>('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  },

  placeOrder(body: {
    items: { productId: string; quantity: number; variant?: string }[];
    shippingAddress: ShippingAddress;
    deliveryMethod: DeliveryMethod;
    paymentMethod: PaymentMethod;
    paymentSummary?: string;
    promoCode?: string | null;
    saveAddress?: boolean;
  }) {
    return request<{ order: Order }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  getMyOrders() {
    return request<{ orders: Order[] }>('/api/orders/mine');
  },

  lookupOrder(id: string, email: string) {
    const sp = new URLSearchParams({ id, email });
    return request<{ order: Order }>(`/api/orders/lookup?${sp.toString()}`);
  },

  cancelOrder(id: string, email?: string) {
    return request<{ order: Order }>(`/api/orders/${encodeURIComponent(id)}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  getAdminOverview() {
    return request<{
      metrics: {
        totalRevenue: number;
        orderCount: number;
        activeOrderCount: number;
        productCount: number;
        lowStockCount: number;
      };
      orders: Order[];
      products: Product[];
      promos: PromoCode[];
      settings: StoreSettings;
    }>('/api/admin/overview');
  },

  updateOrderStatus(id: string, status: OrderStatus, note?: string) {
    return request<{ order: Order }>(`/api/admin/orders/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, note }),
    });
  },

  updateProductStock(id: string, stock: number) {
    return request<{ product: Product }>(`/api/admin/products/${encodeURIComponent(id)}/stock`, {
      method: 'PATCH',
      body: JSON.stringify({ stock }),
    });
  },

  createProduct(body: {
    name: string;
    nameKn?: string;
    brand?: string;
    tagline: string;
    taglineKn?: string;
    description?: string;
    category: string;
    price: number;
    stock: number;
    image: string;
    badge?: string;
    variants?: ProductVariant[];
    disclaimer?: string;
  }) {
    return request<{ product: Product }>('/api/admin/products', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  updateProduct(
    id: string,
    body: Partial<{
      name: string;
      nameKn: string;
      brand: string;
      tagline: string;
      taglineKn: string;
      description: string;
      category: string;
      price: number;
      stock: number;
      image: string;
      badge: string;
      variants: ProductVariant[];
      disclaimer: string;
    }>
  ) {
    return request<{ product: Product }>(`/api/admin/products/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  },

  deleteProduct(id: string) {
    return request<{ ok: boolean }>(`/api/admin/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  createPromo(body: {
    code: string;
    description: string;
    type: 'percent' | 'fixed' | 'shipping';
    value: number;
    minSubtotal: number;
    freeShipping: boolean;
  }) {
    return request<{ promo: PromoCode }>('/api/admin/promos', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  updatePromo(
    id: string,
    body: Partial<{
      description: string;
      type: 'percent' | 'fixed' | 'shipping';
      value: number;
      minSubtotal: number;
      freeShipping: boolean;
      active: boolean;
    }>
  ) {
    return request<{ promo: PromoCode }>(`/api/admin/promos/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },

  deletePromo(id: string) {
    return request<{ ok: boolean }>(`/api/admin/promos/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  updateSettings(settings: Partial<StoreSettings>) {
    return request<{ settings: StoreSettings }>('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  },

  subscribeNewsletter(email: string) {
    return request<{ ok: boolean; message: string }>('/api/newsletter', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },
};

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' });
}
