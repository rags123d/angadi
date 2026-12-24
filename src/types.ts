export type Category = string;

export interface ProductVariant {
  label: string;
  price: number;
  inStock?: boolean;
}

export interface Review {
  id: string;
  author: string;
  rating: number;
  title: string;
  comment: string;
  createdAt: string;
  verified?: boolean;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  nameKn?: string;
  brand?: string; // e.g., "Deshpande Foods", "Homegrown Harvest", "Amma's Kitchen"
  tagline: string;
  taglineKn?: string;
  description: string;
  category: string;
  price: number;
  maxPrice?: number;
  compareAtPrice?: number;
  stock: number;
  rating: number;
  reviewCount: number;
  badge?: 'Bestseller' | 'New' | 'Popular' | 'Value Pack' | 'Fresh';
  image: string;
  gallery?: string[];
  variants: ProductVariant[];
  specs: Record<string, string>;
  disclaimer?: string;
  featured?: boolean;
  createdAt: string;
  reviews: Review[];
}

export interface CartItem {
  key: string;
  productId: string;
  name: string;
  price: number;
  image: string;
  variant?: string;
  quantity: number;
  maxStock: number;
}

export interface ShippingAddress {
  fullName: string;
  email: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'customer' | 'admin';
  savedAddress?: Partial<ShippingAddress>;
  createdAt: string;
}

export type OrderStatus =
  | 'Placed'
  | 'Confirmed'
  | 'Packed'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type DeliveryMethod = 'standard' | 'express' | 'overnight';
export type PaymentMethod = 'card' | 'upi' | 'cod';
export type PaymentProvider = 'demo' | 'razorpay' | 'cashfree' | 'stripe';

export interface OrderItem {
  productId: string;
  name: string;
  image: string;
  price: number;
  quantity: number;
  variant?: string;
}

export interface Order {
  id: string;
  userId?: string | null;
  customerEmail: string;
  items: OrderItem[];
  shippingAddress: ShippingAddress;
  deliveryMethod: DeliveryMethod;
  paymentMethod: PaymentMethod;
  paymentSummary: string;
  promoCode?: string | null;
  subtotal: number;
  discount: number;
  shippingFee: number;
  tax: number;
  total: number;
  status: OrderStatus;
  statusHistory: { status: OrderStatus; at: string; note?: string }[];
  estimatedDelivery: string;
  createdAt: string;
}

export interface PromoCode {
  id: string;
  code: string;
  description: string;
  type: 'percent' | 'fixed' | 'shipping';
  value: number;
  minSubtotal: number;
  freeShipping: boolean;
  active: boolean;
}

export interface PromoResult {
  code: string;
  description: string;
  discount: number;
  freeShipping: boolean;
}

export interface PaymentSettings {
  provider: PaymentProvider;
  upiEnabled: boolean;
  upiId: string;
  cardEnabled: boolean;
  codEnabled: boolean;
  codFee: number;
  razorpayKeyId: string;
  cashfreeAppId: string;
  stripePublishableKey: string;
}

export interface StoreSettings {
  storeName: string;
  storeTagline: string;
  storeTaglineKn: string;
  supportEmail: string;
  supportPhone: string;
  location: string;
  currency: string;
  freeShippingThreshold: number;
  standardShippingFee: number;
  expressShippingFee: number;
  overnightShippingFee: number;
  taxRate: number; // e.g., 0.05 = 5% GST
  categories: string[];
  payments: PaymentSettings;
}

export interface PublicStoreConfig {
  settings: StoreSettings;
  activePromos: { code: string; description: string; minSubtotal: number }[];
}
