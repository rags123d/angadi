import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Category, DeliveryMethod, OrderStatus, Product } from './types';

export type Lang = 'en' | 'kn';

const LANG_STORAGE_KEY = 'df_lang_v1';

export interface ProductTranslation {
  name: string;
  tagline: string;
  description: string;
  disclaimer?: string;
  specs: Record<string, string>;
}

const KN_PRODUCTS: Record<string, ProductTranslation> = {
  'df-657': {
    name: 'ಎಲೈಟ್ ಡ್ರೈ ಪಾನ್ (30 ಪ್ಯಾಕ್)',
    tagline: 'ದೀರ್ಘಕಾಲದ ತಾಜಾತನಕ್ಕಾಗಿ ಕಲ್ಕತ್ತಾ ವೀಳ್ಯದೆಲೆಯಿಂದ ತಯಾರಿಸಿದ ತಾಂಬೂಲಂ ಡ್ರೈ ಪಾನ್',
    description:
      'ಭಾರತೀಯ ಸಂಪ್ರದಾಯದಲ್ಲಿ ಊಟದ ನಂತರ ಮತ್ತು ಶುಭ ಸಮಾರಂಭಗಳಲ್ಲಿ ಪಾನ್ ನೀಡುವುದು ವಿಶೇಷ. ವೀಳ್ಯದೆಲೆ, ಗುಲ್ಕಂದ್, ಏಲಕ್ಕಿ, ಲವಂಗ, ಟೂಟಿ ಫ್ರೂಟಿ, ಧನಿಯಾ ದಾಲ್, ಗುಲಾಬಿ ಪುಡಿ ಮತ್ತು ಪಾನ್ ಚಟ್ನಿಗಳ ಸಮತೋಲಿತ ಮಿಶ್ರಣದಿಂದ ಡಿಎಫ್ ತಾಂಬೂಲಂ ಎಲೈಟ್ ಡ್ರೈ ಪಾನ್ ತಯಾರಿಸಲಾಗಿದೆ. ಪ್ರಯಾಣದಲ್ಲಿರುವಾಗಲೂ ಮೂಲ ಪಾನ್ ರುಚಿ ಮತ್ತು ತಾಜಾತನವನ್ನು ತಿಂಗಳುಗಳ ಕಾಲ ಆಸ್ವಾದಿಸಬಹುದು.',
    specs: {
      ಬ್ರ್ಯಾಂಡ್: 'ತಾಂಬೂಲಂ — ದೇಶಪಾಂಡೆ ಫುಡ್ಸ್',
      ಪ್ಯಾಕ್: '30 ಪ್ರತ್ಯೇಕ ಡ್ರೈ ಪಾನ್‌ಗಳು',
      'ಪ್ರಮುಖ ಪದಾರ್ಥಗಳು': 'ಕಲ್ಕತ್ತಾ ವೀಳ್ಯದೆಲೆ, ಗುಲ್ಕಂದ್, ಏಲಕ್ಕಿ, ಲವಂಗ, ಧನಿಯಾ ದಾಲ್, ಗುಲಾಬಿ ಪುಡಿ, ಪಾನ್ ಚಟ್ನಿ',
      ಮೂಲ: 'ನವನಗರ, ಹುಬ್ಬಳ್ಳಿ, ಕರ್ನಾಟಕ',
      'ತಾಜಾತನದ ಅವಧಿ': 'ದೀರ್ಘಕಾಲ ಉಳಿಯುವ ಪ್ರಯಾಣ ಸ್ನೇಹಿ ಪ್ಯಾಕ್',
    },
  },
  'df-655': {
    name: 'ಪ್ರೀಮಿಯಂ ಡ್ರೈ ಪಾನ್ (20 ಪ್ಯಾಕ್)',
    tagline: 'ಪ್ರಯಾಣಕ್ಕೆ ಅನುಕೂಲಕರ ಬಾಕ್ಸ್‌ನಲ್ಲಿ ಸಾಂಪ್ರದಾಯಿಕ ಡ್ರೈ ಪಾನ್ ಮಿಶ್ರಣ',
    description:
      'ಡಿಎಫ್ ತಾಂಬೂಲಂ ಪ್ರೀಮಿಯಂ ಡ್ರೈ ಪಾನ್ ಕಲ್ಕತ್ತಾ ವೀಳ್ಯದೆಲೆ, ಗುಣಮಟ್ಟದ ಪಾನ್ ಚಟ್ನಿ, ಗುಲ್ಕಂದ್, ಏಲಕ್ಕಿ, ಲವಂಗ, ಟೂಟಿ ಫ್ರೂಟಿ, ಧನಿಯಾ ದಾಲ್ ಮತ್ತು ದೇಶಪಾಂಡೆ ಫುಡ್ಸ್‌ನ ವಿಶೇಷ ಮಸಾಲೆಗಳೊಂದಿಗೆ ತಯಾರಿಸಲಾಗಿದೆ. ಮನೆಯಲ್ಲಿ ಸಂಗ್ರಹಿಸಿಡಲು, ಅತಿಥಿಗಳಿಗೆ ನೀಡಲು ಅಥವಾ ಉಡುಗೊರೆಗಾಗಿ ಇದು ಅತ್ಯುತ್ತಮವಾಗಿದೆ.',
    specs: {
      ಬ್ರ್ಯಾಂಡ್: 'ತಾಂಬೂಲಂ — ದೇಶಪಾಂಡೆ ಫುಡ್ಸ್',
      ಪ್ಯಾಕ್: '20 ಪ್ರತ್ಯೇಕ ಡ್ರೈ ಪಾನ್‌ಗಳು',
      'ಪ್ರಮುಖ ಪದಾರ್ಥಗಳು': 'ಕಲ್ಕತ್ತಾ ವೀಳ್ಯದೆಲೆ, ಪಾನ್ ಚಟ್ನಿ, ಗುಲ್ಕಂದ್, ಏಲಕ್ಕಿ, ಲವಂಗ, ಧನಿಯಾ ದಾಲ್',
      ಮೂಲ: 'ನವನಗರ, ಹುಬ್ಬಳ್ಳಿ, ಕರ್ನಾಟಕ',
      ಆಹಾರ: 'ಸಸ್ಯಾಹಾರಿ (100% Veg)',
    },
  },
  'df-93': {
    name: 'ತುಪ್ಪದಲ್ಲಿ ಹುರಿದ ಹಳದಿಕೆ',
    tagline: 'ಶುದ್ಧ ತುಪ್ಪ ಮತ್ತು ಮಸಾಲೆಯೊಂದಿಗೆ ಹುರಿದ ಉತ್ಕೃಷ್ಟ ಹಳದಿಕೆ (ಅಡಿಕೆ ಪುಡಿ)',
    description:
      'ಹಬ್ಬ-ಹರಿದಿನಗಳು, ಮದುವೆ ಮತ್ತು ಗೃಹಪ್ರವೇಶದಂತಹ ಶುಭ ಸಮಾರಂಭಗಳಲ್ಲಿ ಊಟದ ನಂತರ ಅಡಿಕೆ ನೀಡುವುದು ನಮ್ಮ ಸಂಸ್ಕೃತಿಯ ಅವಿಭಾಜ್ಯ ಅಂಗ. ತಾಂಬೂಲಂ ತುಪ್ಪದಲ್ಲಿ ಹುರಿದ ಮಸಾಲೆ ಹಳದಿಕೆಯನ್ನು ಶುದ್ಧ ತುಪ್ಪದಲ್ಲಿ ಹದವಾಗಿ ಹುರಿದು, ಸೋಂಪು, ಏಲಕ್ಕಿ, ಲವಂಗ, ಮಗಜ್ ಬೀಜ, ಧನಿಯಾ ದಾಲ್ ಮತ್ತು ದೇಶಪಾಂಡೆ ಫುಡ್ಸ್‌ನ ವಿಶೇಷ ಮಸಾಲೆಗಳೊಂದಿಗೆ ಮಿಶ್ರಣ ಮಾಡಲಾಗಿದೆ.',
    disclaimer:
      'ದಯವಿಟ್ಟು ಗಮನಿಸಿ: ಅಡಿಕೆ ಸೇವನೆಯು ಆರೋಗ್ಯದ ಮೇಲೆ ಪರಿಣಾಮ ಬೀರಬಹುದು; ಮಿತವಾಗಿ ಸೇವಿಸಿ ಮತ್ತು ಅಗತ್ಯವಿದ್ದರೆ ವೈದ್ಯರನ್ನು ಸಂಪರ್ಕಿಸಿ.',
    specs: {
      ಬ್ರ್ಯಾಂಡ್: 'ತಾಂಬೂಲಂ — ದೇಶಪಾಂಡೆ ಫುಡ್ಸ್',
      ತೂಕಗಳು: '250 ಗ್ರಾಂ / 500 ಗ್ರಾಂ / 1 ಕೆಜಿ',
      'ಪ್ರಮುಖ ಪದಾರ್ಥಗಳು': 'ಶುದ್ಧ ತುಪ್ಪದಲ್ಲಿ ಹುರಿದ ಹಳದಿಕೆ, ಸೋಂಪು, ಏಲಕ್ಕಿ, ಲವಂಗ, ಮಗಜ್, ಧನಿಯಾ ದಾಲ್',
      ಮೂಲ: 'ನವನಗರ, ಹುಬ್ಬಳ್ಳಿ, ಕರ್ನಾಟಕ',
      ಆಹಾರ: 'ಸಸ್ಯಾಹಾರಿ (100% Veg)',
    },
  },
  'df-95': {
    name: 'ತುಪ್ಪದಲ್ಲಿ ಹುರಿದ ರಾಶಿ ಅಡಿಕೆ',
    tagline: 'ಸಾಂಪ್ರದಾಯಿಕ ಮಸಾಲೆಗಳೊಂದಿಗೆ ಶುದ್ಧ ತುಪ್ಪದಲ್ಲಿ ಹುರಿದ ಸುವಾಸನೆಭರಿತ ರಾಶಿ ಅಡಿಕೆ',
    description:
      'ದೇಶಪಾಂಡೆ ಫುಡ್ಸ್‌ನ ಜನಪ್ರಿಯ ಉತ್ಪನ್ನ. ಉತ್ತಮ ಗುಣಮಟ್ಟದ ರಾಶಿ ಅಡಿಕೆಯನ್ನು ಶುದ್ಧ ತುಪ್ಪದಲ್ಲಿ ಕುರುಕುಲಾಗಿ ಹುರಿದು, ಸೋಂಪು, ಏಲಕ್ಕಿ, ಲವಂಗ, ಮಗಜ್ ಬೀಜ, ಧನಿಯಾ ದಾಲ್ ಮತ್ತು ವಿಶೇಷ ಮಸಾಲೆಗಳೊಂದಿಗೆ ಮಿಶ್ರಣ ಮಾಡಲಾಗಿದೆ. ಕುಟುಂಬದ ಊಟದ ನಂತರ ಮತ್ತು ಶುಭ ಸಮಾರಂಭಗಳಿಗೆ ಸೂಕ್ತವಾಗಿದೆ.',
    disclaimer:
      'ದಯವಿಟ್ಟು ಗಮನಿಸಿ: ಅಡಿಕೆ ಸೇವನೆಯು ಆರೋಗ್ಯದ ಮೇಲೆ ಪರಿಣಾಮ ಬೀರಬಹುದು; ಮಿತವಾಗಿ ಸೇವಿಸಿ ಮತ್ತು ಅಗತ್ಯವಿದ್ದರೆ ವೈದ್ಯರನ್ನು ಸಂಪರ್ಕಿಸಿ.',
    specs: {
      ಬ್ರ್ಯಾಂಡ್: 'ತಾಂಬೂಲಂ — ದೇಶಪಾಂಡೆ ಫುಡ್ಸ್',
      ತೂಕಗಳು: '250 ಗ್ರಾಂ / 500 ಗ್ರಾಂ / 1 ಕೆಜಿ',
      'ಪ್ರಮುಖ ಪದಾರ್ಥಗಳು': 'ಶುದ್ಧ ತುಪ್ಪದಲ್ಲಿ ಹುರಿದ ರಾಶಿ ಅಡಿಕೆ, ಸೋಂಪು, ಏಲಕ್ಕಿ, ಲವಂಗ, ಮಗಜ್, ಧನಿಯಾ ದಾಲ್',
      ಮೂಲ: 'ನವನಗರ, ಹುಬ್ಬಳ್ಳಿ, ಕರ್ನಾಟಕ',
      ಆಹಾರ: 'ಸಸ್ಯಾಹಾರಿ (100% Veg)',
    },
  },
  'df-96': {
    name: 'ಸ್ಪೆಷಲ್ ಸೋಂಪು',
    tagline: 'ಸುವಾಸನೆಭರಿತ ಹುರಿದ ಸೋಂಪು ಮತ್ತು ಧನಿಯಾ ದಾಲ್ ಮೌತ್ ಫ್ರೆಶ್ನರ್',
    description:
      'ಸ್ಪೆಷಲ್ ಸೋಂಪು ಹುರಿದ ಸೋಂಪು ಕಾಳುಗಳು ಮತ್ತು ಕುರುಕುಲಾದ ಧನಿಯಾ ದಾಲ್‌ನಿಂದ ತಯಾರಿಸಿದ ಪರಿಮಳಯುಕ್ತ ಮುಖವಾಸ್ ಆಗಿದೆ. ಸ್ವಲ್ಪ ಸಿಹಿ ಮತ್ತು ತಾಜಾ ಸುವಾಸನೆ ಹೊಂದಿರುವ ಇದು ಊಟದ ನಂತರ ಜೀರ್ಣಕ್ರಿಯೆಗೆ ಸಹಾಯ ಮಾಡುತ್ತದೆ ಮತ್ತು ಬಾಯಿಗೆ ತಾಜಾತನ ನೀಡುತ್ತದೆ.',
    specs: {
      ಬ್ರ್ಯಾಂಡ್: 'ತಾಂಬೂಲಂ — ದೇಶಪಾಂಡೆ ಫುಡ್ಸ್',
      ತೂಕಗಳು: '250 ಗ್ರಾಂ / 500 ಗ್ರಾಂ / 1 ಕೆಜಿ',
      'ಪ್ರಮುಖ ಪದಾರ್ಥಗಳು': 'ಹುರಿದ ಸೋಂಪು, ಧನಿಯಾ ದಾಲ್, ನೈಸರ್ಗಿಕ ಪರಿಮಳಗಳು',
      'ಅಡಿಕೆ ರಹಿತ': 'ಹೌದು — ಇದರಲ್ಲಿ ಅಡಿಕೆ ಇಲ್ಲ',
      ಮೂಲ: 'ನವನಗರ, ಹುಬ್ಬಳ್ಳಿ, ಕರ್ನಾಟಕ',
    },
  },
  'df-759': {
    name: 'ಮಸಾಲೆ ಸೋಂಪು',
    tagline: 'ಚಟಪಟ ಮಸಾಲೆಯುಕ್ತ ತಾಂಬೂಲಂ ಪ್ರೀಮಿಯಂ ಸೋಂಪು ಮಿಶ್ರಣ',
    description:
      'ತಾಂಬೂಲಂನ ವಿಶೇಷ ಪ್ರೀಮಿಯಂ ಮಸಾಲೆ ಸೋಂಪಿನ ಸವಿಯನ್ನು ಆನಂದಿಸಿ. ಮಧ್ಯಾಹ್ನ ಅಥವಾ ರಾತ್ರಿಯ ಊಟದ ನಂತರ ಉಲ್ಲಾಸದಾಯಕ ಮತ್ತು ತಾಜಾ ಅನುಭವಕ್ಕಾಗಿ ಸಾಂಪ್ರದಾಯಿಕ ಭಾರತೀಯ ಮಸಾಲೆಗಳೊಂದಿಗೆ ಹದವಾಗಿ ಹುರಿದ ಸೋಂಪು ಕಾಳುಗಳು.',
    specs: {
      ಬ್ರ್ಯಾಂಡ್: 'ತಾಂಬೂಲಂ — ದೇಶಪಾಂಡೆ ಫುಡ್ಸ್',
      ತೂಕಗಳು: '250 ಗ್ರಾಂ / 500 ಗ್ರಾಂ / 1 ಕೆಜಿ',
      'ಪ್ರಮುಖ ಪದಾರ್ಥಗಳು': 'ಹುರಿದ ಸೋಂಪು, ಸಾಂಪ್ರದಾಯಿಕ ಮಸಾಲೆ ಮಿಶ್ರಣ',
      'ಅಡಿಕೆ ರಹಿತ': 'ಹೌದು — ಇದರಲ್ಲಿ ಅಡಿಕೆ ಇಲ್ಲ',
      ಮೂಲ: 'ನವನಗರ, ಹುಬ್ಬಳ್ಳಿ, ಕರ್ನಾಟಕ',
    },
  },
};

const KN_VARIANTS: Record<string, string> = {
  '250 gm': '250 ಗ್ರಾಂ',
  '500 gm': '500 ಗ್ರಾಂ',
  '1 Kg': '1 ಕೆಜಿ',
  'Pack of 30 Box': '30 ಪ್ಯಾಕ್ ಬಾಕ್ಸ್',
  'Pack of 20 Box': '20 ಪ್ಯಾಕ್ ಬಾಕ್ಸ್',
  'Standard Pack': 'ಸ್ಟ್ಯಾಂಡರ್ಡ್ ಪ್ಯಾಕ್',
};

const KN_CATEGORIES: Record<string, string> = {
  All: 'ಎಲ್ಲಾ ಉತ್ಪನ್ನಗಳು',
  Tamboolam: 'ತಾಂಬೂಲಂ',
  'Homegrown Fruits': 'ಮನೆಬೆಳೆ ಹಣ್ಣುಗಳು',
  'Homemade Dishes': 'ಮನೆತಿಂಡಿ & ಅಡುಗೆ',
  'Sweets & Snacks': 'ಸಿಹಿ & ತಿಂಡಿಗಳು',
  'Spices & Pickles': 'ಮಸಾಲೆ & ಉಪ್ಪಿನಕಾಯಿ',
  'Dry Pan': 'ಡ್ರೈ ಪಾನ್',
  'Mouth Freshner': 'ಮೌತ್ ಫ್ರೆಶ್ನರ್',
};

const KN_BADGES: Record<string, string> = {
  Bestseller: 'ಹೆಚ್ಚು ಮಾರಾಟ',
  Popular: 'ಜನಪ್ರಿಯ',
  New: 'ಹೊಸದು',
  'Value Pack': 'ಉತ್ತಮ ಮೌಲ್ಯ',
  Fresh: 'ತಾಜಾ',
};

const KN_STATUSES: Record<OrderStatus, string> = {
  Placed: 'ಸ್ವೀಕರಿಸಲಾಗಿದೆ',
  Confirmed: 'ದೃಢೀಕರಿಸಲಾಗಿದೆ',
  Packed: 'ಪ್ಯಾಕ್ ಮಾಡಲಾಗಿದೆ',
  Shipped: 'ರವಾನಿಸಲಾಗಿದೆ',
  Delivered: 'ವಿತರಿಸಲಾಗಿದೆ',
  Cancelled: 'ರದ್ದುಗೊಂಡಿದೆ',
};

const KN_DELIVERY: Record<DeliveryMethod, { label: string; eta: string }> = {
  standard: { label: 'ಸಾಮಾನ್ಯ ವಿತರಣೆ', eta: '3–5 ಕಾರ್ಯದಿನಗಳು' },
  express: { label: 'ಎಕ್ಸ್‌ಪ್ರೆಸ್ ವಿತರಣೆ', eta: '2 ಕಾರ್ಯದಿನಗಳು' },
  overnight: { label: 'ಮರುದಿನದ ಆದ್ಯತಾ ವಿತರಣೆ', eta: 'ಮುಂದಿನ ಕಾರ್ಯದಿನ' },
};

const UI_STRINGS = {
  en: {
    brandSub: 'Marketplace',
    announcementPrefix: 'Free standard shipping across India on orders over ₹750 · Use code',
    announcementSuffix: 'for 10% off',
    navShop: 'Shop',
    navOrders: 'Orders',
    navManage: 'Manage',
    searchPlaceholder: 'Search Tamboolam, fruits, dishes...  ( / )',
    searchPlaceholderMobile: 'Search products & makers...',
    signIn: 'Sign in',
    cart: 'Cart',
    heroEyebrow: 'Curated Homegrown & Handmade Market',
    heroTitle: 'Honest goods, straight from home.',
    heroSubtitle:
      'From Deshpande Foods Tamboolam blends to upcoming homegrown fruits, homemade dishes, and small-batch pantry staples — all in one place.',
    heroCtaPrimary: 'Explore Store',
    heroCtaSecondary: 'Shop Tamboolam',
    trustShippingTitle: 'Free Shipping',
    trustShippingSub: 'Configurable threshold & rates',
    trustVegTitle: 'Small-Batch & Fresh',
    trustVegSub: 'Homegrown & trusted local makers',
    trustHygienicTitle: 'Hygienically Packed',
    trustHygienicSub: 'Dispatched from Hubballi, Karnataka',
    trustPaymentTitle: 'UPI, Card & COD',
    trustPaymentSub: 'Customizable payment gateways',
    catalogTitleAll: 'Featured Collection',
    resultsFor: 'Results for',
    productsLabel: 'curated product',
    productsPlural: 's',
    pricesSourceNote: 'Multi-maker catalog · Add more in Manage',
    inStockOnly: 'In stock only',
    sortFeatured: 'Featured',
    sortPriceAsc: 'Price: Low to High',
    sortPriceDesc: 'Price: High to Low',
    sortRating: 'Top Rated',
    sortNewest: 'Newest Arrivals',
    noMatchingTitle: 'No matching products',
    noMatchingSub: 'Try clearing your search or choosing another category.',
    resetFilters: 'Reset Filters',
    selectWeight: 'Select Weight',
    addToCart: 'Add to Cart',
    soldOut: 'Sold Out',
    outOfStock: 'Out of Stock',
    packSize: 'Pack Size',
    dispatchedFresh: 'In stock — dispatched fresh from Hubballi',
    buyNow: 'Buy Now — Express Checkout',
    promiseFreeOver: 'Free over ₹750',
    promiseVeg: '100% Veg',
    promiseHygienic: 'Hygienic Pack',
    tabSpecs: 'Ingredients & Details',
    tabShipping: 'Shipping & Storage',
    tabReviews: 'Reviews',
    shipPanIndiaTitle: 'Pan-India Delivery',
    shipPanIndiaBody: '3–5 business days. Free on orders ₹750+, otherwise ₹49.',
    shipExpressTitle: 'Express Shipping',
    shipExpressBody: '2-day express (₹99) or next-day priority (₹149) available at checkout.',
    shipStorageTitle: 'Storage Advice',
    shipStorageBody: 'Keep tightly sealed in a cool, dry place away from direct moisture to preserve freshness.',
    writeReview: 'Write a review',
    yourName: 'Your name',
    reviewHeadline: 'Headline (optional)',
    reviewPlaceholder: 'How did you like the taste & freshness?',
    submitReview: 'Submit Review',
    posting: 'Posting...',
    moreFrom: 'You Might Also Like',
    noReviewsYet: 'No reviews yet. Be the first to share your thoughts.',
    verifiedBuyer: 'Verified Buyer',
    newsletterTitle: '10% off your first order.',
    newsletterSub: 'Hear first when fresh homegrown fruits, homemade dishes, and new makers arrive.',
    subscribe: 'Subscribe',
    footerTagline: 'A curated local marketplace for Tamboolam, homegrown fruits, homemade dishes, and everyday pantry goods.',
    footerCategories: 'Categories',
    footerCare: 'Customer Care',
    footerTrack: 'Track Your Order',
    footerSaved: 'Saved Items',
    footerAccount: 'Account & Addresses',
    footerManage: 'Store Management',
    footerPromos: 'Active Promo Codes',
    footerCopy: '© 2026 Marketplace · Customizable storefront.',
    footerSource: 'Featuring Tamboolam by Deshpande Foods & more local makers',
    yourCart: 'Your Cart',
    freeShippingUnlocked: 'You unlocked free standard shipping!',
    addMoreFreeShipPre: 'Add',
    addMoreFreeShipPost: 'more for free shipping',
    cartEmptyTitle: 'Your cart is empty',
    cartEmptySub: 'Explore Tamboolam dry pan, ghee-roasted adike, and aromatic saunf blends.',
    continueShopping: 'Continue Shopping',
    promoPlaceholder: 'Promo code (WELCOME10, SAVE100)',
    apply: 'Apply',
    remove: 'Remove',
    subtotal: 'Subtotal',
    discount: 'Discount',
    estimatedShipping: 'Estimated Shipping',
    free: 'Free',
    gst: 'GST (5%)',
    total: 'Total',
    proceedCheckout: 'Proceed to Checkout',
    savedItems: 'Saved Items',
    nothingSaved: 'Nothing saved yet',
    nothingSavedSub: 'Tap the heart icon on any item to keep a shortlist for later.',
    moveToCart: 'Move to Cart',
    welcomeBack: 'Welcome back',
    createAccount: 'Create your account',
    loginSub: 'Sign in for faster checkout and full order history.',
    registerSub: 'Save addresses, track orders, and reorder Tamboolam favorites quickly.',
    continueDemo: 'Continue with Demo Account',
    or: 'or',
    fullName: 'Full Name',
    email: 'Email',
    password: 'Password',
    saveChanges: 'Save Changes',
    savedShippingAddress: 'Saved Shipping Address',
    myOrders: 'My Orders',
    signOut: 'Sign Out',
    noAccount: "Don't have an account?",
    haveAccount: 'Already have an account?',
    signUp: 'Sign up',
    backToShopping: 'Back to Shopping',
    checkout: 'Checkout',
    demoCheckoutNote: 'Demo checkout — no real payment is charged.',
    stepShipping: 'Shipping',
    stepDeliveryPayment: 'Delivery & Payment',
    stepReview: 'Review',
    contactShippingTitle: 'Contact & Shipping Address',
    mobileNumber: 'Mobile Number',
    streetAddress: 'House No., Building, Street',
    city: 'City',
    state: 'State',
    pinCode: 'PIN Code',
    country: 'Country',
    saveAddressCheck: 'Save this address to my account for next time',
    continueDelivery: 'Continue to Delivery & Payment',
    deliveryMethod: 'Delivery Method',
    estimated: 'Estimated',
    paymentMethod: 'Payment Method',
    paymentSimNote: 'Simulated payment gateway for demo — enter any valid format.',
    upiLabel: 'UPI / GPay',
    cardLabel: 'Card',
    codLabel: 'Cash on Delivery',
    codNote: 'Pay by cash or UPI directly to the courier when your Tamboolam order arrives.',
    back: 'Back',
    reviewOrder: 'Review Order',
    reviewPlaceOrder: 'Review & Place Order',
    shippingTo: 'Shipping to',
    edit: 'Edit',
    qty: 'Qty',
    placeOrder: 'Place Order',
    placingOrder: 'Placing Order...',
    orderSummary: 'Order Summary',
    orderConfirmed: 'Order Confirmed',
    thankYou: 'Thank you',
    orderId: 'Order ID',
    date: 'Date',
    estDelivery: 'Est. Delivery',
    payment: 'Payment',
    itemsOrdered: 'Items Ordered',
    totalPaid: 'Total Paid',
    trackOrder: 'Track Order',
    printReceipt: 'Print Receipt',
    ordersTitle: 'Orders & Tracking',
    ordersSub: 'Track a shipment from Hubballi or review your past Tamboolam orders.',
    trackAnOrder: 'Track an Order',
    trySampleOrder: 'Try sample order',
    withWord: 'with',
    track: 'Track',
    finding: 'Finding...',
    trackedOrder: 'Tracked Order',
    yourOrderHistory: 'Your Order History',
    signInOrdersPrompt: 'Sign in to view all orders linked to your account',
    signInOrdersSub: 'Or use the tracking form above to look up any guest order by ID and email.',
    cancel: 'Cancel',
    cancelling: 'Cancelling...',
    shipTo: 'Ship to',
    noOrdersYet: 'No orders placed under this account yet.',
    storeOps: 'Deshpande Foods Operations',
    manageStorefront: 'Manage Storefront',
    addProduct: 'Add Product',
    revenue: 'Revenue',
    ordersCount: 'Orders',
    productsCount: 'Products',
    lowStock: 'Low Stock (≤8)',
    inventory: 'Inventory',
    addedToCart: 'Added to cart',
    removedWishlist: 'Removed from saved items',
    savedWishlist: 'Saved to wishlist',
    orderCancelledToast: 'Order cancelled and stock restored',
  },
  kn: {
    brandSub: 'ಮಾರುಕಟ್ಟೆ',
    announcementPrefix: '₹750 ಕ್ಕಿಂತ ಹೆಚ್ಚಿನ ಆರ್ಡರ್‌ಗಳಿಗೆ ಭಾರತದಾದ್ಯಂತ ಉಚಿತ ವಿತರಣೆ · ಕೋಡ್',
    announcementSuffix: 'ಬಳಸಿ 10% ರಿಯಾಯಿತಿ ಪಡೆಯಿರಿ',
    navShop: 'ಶಾಪ್',
    navOrders: 'ಆರ್ಡರ್‌ಗಳು',
    navManage: 'ನಿರ್ವಹಣೆ',
    searchPlaceholder: 'ತಾಂಬೂಲಂ, ಹಣ್ಣುಗಳು, ತಿಂಡಿ ಹುಡುಕಿ...  ( / )',
    searchPlaceholderMobile: 'ಉತ್ಪನ್ನಗಳನ್ನು ಹುಡುಕಿ...',
    signIn: 'ಲಾಗಿನ್',
    cart: 'ಕಾರ್ಟ್',
    heroEyebrow: 'ಮನೆಬೆಳೆ & ಮನೆತಯಾರಿಕೆಯ ಮಾರುಕಟ್ಟೆ',
    heroTitle: 'ನಂಬಿಕೆಯ ರುಚಿ, ನೇರವಾಗಿ ಮನೆಯಿಂದ ನಿಮ್ಮ ಮನೆಗೆ.',
    heroSubtitle:
      'ದೇಶಪಾಂಡೆ ಫುಡ್ಸ್‌ನ ತಾಂಬೂಲಂ ಉತ್ಪನ್ನಗಳಿಂದ ಹಿಡಿದು ಮನೆಬೆಳೆ ಹಣ್ಣುಗಳು, ಮನೆತಿಂಡಿ ಮತ್ತು ಸಾಂಪ್ರದಾಯಿಕ ಪದಾರ್ಥಗಳವರೆಗೆ — ಎಲ್ಲವೂ ಒಂದೇ ಸ್ಥಳದಲ್ಲಿ.',
    heroCtaPrimary: 'ಅಂಗಡಿ ನೋಡಿ',
    heroCtaSecondary: 'ತಾಂಬೂಲಂ ನೋಡಿ',
    trustShippingTitle: 'ಉಚಿತ ವಿತರಣೆ',
    trustShippingSub: 'ನಿಗದಿತ ಮೌಲ್ಯದ ಆರ್ಡರ್‌ಗಳಿಗೆ',
    trustVegTitle: 'ತಾಜಾ & ಸಣ್ಣ ಪ್ರಮಾಣದಲ್ಲಿ',
    trustVegSub: 'ಮನೆಬೆಳೆ ಮತ್ತು ಸ್ಥಳೀಯ ತಯಾರಕರು',
    trustHygienicTitle: 'ಶುಚಿಯಾದ ಪ್ಯಾಕಿಂಗ್',
    trustHygienicSub: 'ಹುಬ್ಬಳ್ಳಿಯಿಂದ ತಾಜಾ ರವಾನೆ',
    trustPaymentTitle: 'UPI, ಕಾರ್ಡ್ & COD',
    trustPaymentSub: 'ಕಸ್ಟಮ್ ಪೇಮೆಂಟ್ ಗೇಟ್‌ವೇ ಆಯ್ಕೆಗಳು',
    catalogTitleAll: 'ವಿಶೇಷ ಉತ್ಪನ್ನಗಳು',
    resultsFor: 'ಹುಡುಕಾಟದ ಫಲಿತಾಂಶ',
    productsLabel: 'ಆಯ್ಕೆಮಾಡಿದ ಉತ್ಪನ್ನಗಳು',
    productsPlural: '',
    pricesSourceNote: 'ನಿರ್ವಹಣಾ ಪುಟದಿಂದ ಹೊಸ ಉತ್ಪನ್ನಗಳನ್ನು ಸೇರಿಸಿ',
    inStockOnly: 'ಸ್ಟಾಕ್ ಇರುವವು ಮಾತ್ರ',
    sortFeatured: 'ವಿಶೇಷವಾದವು',
    sortPriceAsc: 'ಬೆಲೆ: ಕಡಿಮೆಯಿಂದ ಹೆಚ್ಚು',
    sortPriceDesc: 'ಬೆಲೆ: ಹೆಚ್ಚಿನಿಂದ ಕಡಿಮೆ',
    sortRating: 'ಅತ್ಯುತ್ತಮ ರೇಟಿಂಗ್',
    sortNewest: 'ಹೊಸ ಉತ್ಪನ್ನಗಳು',
    noMatchingTitle: 'ಯಾವುದೇ ಉತ್ಪನ್ನಗಳು ಸಿಗಲಿಲ್ಲ',
    noMatchingSub: 'ದಯವಿಟ್ಟು ಬೇರೆ ಪದವನ್ನು ಹುಡುಕಿ ಅಥವಾ ವಿಭಾಗವನ್ನು ಬದಲಿಸಿ.',
    resetFilters: 'ಫಿಲ್ಟರ್ ತೆರವುಗೊಳಿಸಿ',
    selectWeight: 'ತೂಕ ಆಯ್ಕೆಮಾಡಿ',
    addToCart: 'ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಿ',
    soldOut: 'ಖಾಲಿಯಾಗಿದೆ',
    outOfStock: 'ಸ್ಟಾಕ್ ಇಲ್ಲ',
    packSize: 'ಪ್ಯಾಕ್ ಗಾತ್ರ',
    dispatchedFresh: 'ಸ್ಟಾಕ್ ಇದೆ — ಹುಬ್ಬಳ್ಳಿಯಿಂದ ತಾಜಾವಾಗಿ ರವಾನಿಸಲಾಗುತ್ತದೆ',
    buyNow: 'ಈಗಲೇ ಖರೀದಿಸಿ — ತ್ವರಿತ ಚೆಕೌಟ್',
    promiseFreeOver: '₹750 ಮೇಲೆ ಉಚಿತ',
    promiseVeg: '100% ಸಸ್ಯಾಹಾರಿ',
    promiseHygienic: 'ಶುಚಿಯಾದ ಪ್ಯಾಕ್',
    tabSpecs: 'ಪದಾರ್ಥಗಳು & ವಿವರ',
    tabShipping: 'ವಿತರಣೆ & ಸಂಗ್ರಹಣೆ',
    tabReviews: 'ವಿಮರ್ಶೆಗಳು',
    shipPanIndiaTitle: 'ಭಾರತದಾದ್ಯಂತ ವಿತರಣೆ',
    shipPanIndiaBody: '3–5 ಕಾರ್ಯದಿನಗಳು. ₹750+ ಆರ್ಡರ್‌ಗಳಿಗೆ ಉಚಿತ, ಇಲ್ಲದಿದ್ದರೆ ₹49.',
    shipExpressTitle: 'ಎಕ್ಸ್‌ಪ್ರೆಸ್ ವಿತರಣೆ',
    shipExpressBody: '2-ದಿನದ ಎಕ್ಸ್‌ಪ್ರೆಸ್ (₹99) ಅಥವಾ ಮರುದಿನದ ವಿತರಣೆ (₹149) ಲಭ್ಯ.',
    shipStorageTitle: 'ಸಂಗ್ರಹಣೆ ಸಲಹೆ',
    shipStorageBody: 'ತಾಜಾತನ ಉಳಿಸಿಕೊಳ್ಳಲು ತೇವಾಂಶದಿಂದ ದೂರವಿಟ್ಟು ತಂಪಾದ, ಒಣ ಸ್ಥಳದಲ್ಲಿ ಗಾಳಿಯಾಡದಂತೆ ಇರಿಸಿ.',
    writeReview: 'ವಿಮರ್ಶೆ ಬರೆಯಿರಿ',
    yourName: 'ನಿಮ್ಮ ಹೆಸರು',
    reviewHeadline: 'ಶೀರ್ಷಿಕೆ (ಐಚ್ಛಿಕ)',
    reviewPlaceholder: 'ರುಚಿ ಮತ್ತು ತಾಜಾತನ ನಿಮಗೆ ಹೇಗೆ ಇಷ್ಟವಾಯಿತು?',
    submitReview: 'ವಿಮರ್ಶೆ ಸಲ್ಲಿಸಿ',
    posting: 'ಸಲ್ಲಿಸಲಾಗುತ್ತಿದೆ...',
    moreFrom: 'ನಿಮಗೆ ಇಷ್ಟವಾಗಬಹುದಾದ ಇತರವು',
    noReviewsYet: 'ಇನ್ನೂ ಯಾವುದೇ ವಿಮರ್ಶೆಗಳಿಲ್ಲ. ಮೊದಲು ನಿಮ್ಮ ಅಭಿಪ್ರಾಯ ಹಂಚಿಕೊಳ್ಳಿ.',
    verifiedBuyer: 'ದೃಢೀಕೃತ ಖರೀದಿದಾರರು',
    newsletterTitle: 'ನಿಮ್ಮ ಮೊದಲ ಆರ್ಡರ್‌ಗೆ 10% ರಿಯಾಯಿತಿ.',
    newsletterSub: 'ಹೊಸ ಮನೆಬೆಳೆ ಹಣ್ಣುಗಳು, ಮನೆತಿಂಡಿ ಮತ್ತು ವಿಶೇಷ ಕೊಡುಗೆಗಳ ಮಾಹಿತಿಯನ್ನು ಮೊದಲು ಪಡೆಯಿರಿ.',
    subscribe: 'ಚಂದಾದಾರರಾಗಿ',
    footerTagline: 'ತಾಂಬೂಲಂ, ಮನೆಬೆಳೆ ಹಣ್ಣುಗಳು, ಮನೆತಿಂಡಿ ಮತ್ತು ದಿನನಿತ್ಯದ ಸಾಂಪ್ರದಾಯಿಕ ಪದಾರ್ಥಗಳ ಸ್ಥಳೀಯ ಮಾರುಕಟ್ಟೆ.',
    footerCategories: 'ವಿಭಾಗಗಳು',
    footerCare: 'ಗ್ರಾಹಕ ಸೇವೆ',
    footerTrack: 'ಆರ್ಡರ್ ಟ್ರ್ಯಾಕ್ ಮಾಡಿ',
    footerSaved: 'ಉಳಿಸಿದ ಉತ್ಪನ್ನಗಳು',
    footerAccount: 'ಖಾತೆ & ವಿಳಾಸಗಳು',
    footerManage: 'ಅಂಗಡಿ ನಿರ್ವಹಣೆ',
    footerPromos: 'ಸಕ್ರಿಯ ಪ್ರೋಮೋ ಕೋಡ್‌ಗಳು',
    footerCopy: '© 2026 ಮಾರುಕಟ್ಟೆ · ಕಸ್ಟಮೈಸ್ ಮಾಡಬಹುದಾದ ಆರ್ಡರಿಂಗ್ ಸ್ಟೋರ್.',
    footerSource: 'ದೇಶಪಾಂಡೆ ಫುಡ್ಸ್ ತಾಂಬೂಲಂ ಮತ್ತು ಇತರ ಸ್ಥಳೀಯ ತಯಾರಕರ ಉತ್ಪನ್ನಗಳು',
    yourCart: 'ನಿಮ್ಮ ಕಾರ್ಟ್',
    freeShippingUnlocked: 'ನಿಮಗೆ ಉಚಿತ ಸಾಮಾನ್ಯ ವಿತರಣೆ ಲಭಿಸಿದೆ!',
    addMoreFreeShipPre: 'ಉಚಿತ ವಿತರಣೆಗಾಗಿ ಇನ್ನೂ',
    addMoreFreeShipPost: 'ಮೌಲ್ಯದ ಉತ್ಪನ್ನಗಳನ್ನು ಸೇರಿಸಿ',
    cartEmptyTitle: 'ನಿಮ್ಮ ಕಾರ್ಟ್ ಖಾಲಿಯಾಗಿದೆ',
    cartEmptySub: 'ತಾಂಬೂಲಂ ಡ್ರೈ ಪಾನ್, ತುಪ್ಪದಲ್ಲಿ ಹುರಿದ ಅಡಿಕೆ ಮತ್ತು ಸೋಂಪು ಉತ್ಪನ್ನಗಳನ್ನು ನೋಡಿ.',
    continueShopping: 'ಶಾಪಿಂಗ್ ಮುಂದುವರಿಸಿ',
    promoPlaceholder: 'ಪ್ರೋಮೋ ಕೋಡ್ (WELCOME10, SAVE100)',
    apply: 'ಅನ್ವಯಿಸಿ',
    remove: 'ತೆಗೆದುಹಾಕಿ',
    subtotal: 'ಉಪ ಒಟ್ಟು',
    discount: 'ರಿಯಾಯಿತಿ',
    estimatedShipping: 'ಅಂದಾಜು ವಿತರಣಾ ಶುಲ್ಕ',
    free: 'ಉಚಿತ',
    gst: 'GST (5%)',
    total: 'ಒಟ್ಟು ಮೊತ್ತ',
    proceedCheckout: 'ಚೆಕೌಟ್‌ಗೆ ಮುಂದುವರಿಯಿರಿ',
    savedItems: 'ಉಳಿಸಿದ ಉತ್ಪನ್ನಗಳು',
    nothingSaved: 'ಇನ್ನೂ ಯಾವುದನ್ನೂ ಉಳಿಸಿಲ್ಲ',
    nothingSavedSub: 'ನಂತರ ಖರೀದಿಸಲು ಯಾವುದೇ ಉತ್ಪನ್ನದ ಹೃದಯ ಚಿಹ್ನೆಯನ್ನು ಒತ್ತಿ.',
    moveToCart: 'ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಿ',
    welcomeBack: 'ಮತ್ತೆ ಸ್ವಾಗತ',
    createAccount: 'ಹೊಸ ಖಾತೆ ತೆರೆಯಿರಿ',
    loginSub: 'ವೇಗದ ಚೆಕೌಟ್ ಮತ್ತು ಆರ್ಡರ್ ಇತಿಹಾಸಕ್ಕಾಗಿ ಲಾಗಿನ್ ಮಾಡಿ.',
    registerSub: 'ವಿಳಾಸ ಉಳಿಸಲು ಮತ್ತು ಆರ್ಡರ್‌ಗಳನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಲು ಖಾತೆ ತೆರೆಯಿರಿ.',
    continueDemo: 'ಡೆಮೊ ಖಾತೆಯೊಂದಿಗೆ ಮುಂದುವರಿಯಿರಿ',
    or: 'ಅಥವಾ',
    fullName: 'ಪೂರ್ಣ ಹೆಸರು',
    email: 'ಇಮೇಲ್',
    password: 'ಪಾಸ್‌ವರ್ಡ್',
    saveChanges: 'ಬದಲಾವಣೆಗಳನ್ನು ಉಳಿಸಿ',
    savedShippingAddress: 'ಉಳಿಸಿದ ವಿತರಣಾ ವಿಳಾಸ',
    myOrders: 'ನನ್ನ ಆರ್ಡರ್‌ಗಳು',
    signOut: 'ಲಾಗೌಟ್',
    noAccount: 'ಖಾತೆ ಇಲ್ಲವೇ?',
    haveAccount: 'ಈಗಾಗಲೇ ಖಾತೆ ಇದೆಯೇ?',
    signUp: 'ಸೈನ್ ಅಪ್ ಮಾಡಿ',
    backToShopping: 'ಶಾಪಿಂಗ್‌ಗೆ ಹಿಂತಿರುಗಿ',
    checkout: 'ಚೆಕೌಟ್',
    demoCheckoutNote: 'ಡೆಮೊ ಚೆಕೌಟ್ — ಯಾವುದೇ ನೈಜ ಪಾವತಿ ಕಡಿತವಾಗುವುದಿಲ್ಲ.',
    stepShipping: 'ವಿಳಾಸ',
    stepDeliveryPayment: 'ವಿತರಣೆ & ಪಾವತಿ',
    stepReview: 'ಪರಿಶೀಲನೆ',
    contactShippingTitle: 'ಸಂಪರ್ಕ & ವಿತರಣಾ ವಿಳಾಸ',
    mobileNumber: 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ',
    streetAddress: 'ಮನೆ ಸಂಖ್ಯೆ, ಕಟ್ಟಡ, ಬೀದಿ',
    city: 'ನಗರ',
    state: 'ರಾಜ್ಯ',
    pinCode: 'ಪಿನ್ ಕೋಡ್',
    country: 'ದೇಶ',
    saveAddressCheck: 'ಮುಂದಿನ ಬಾರಿ ಬಳಸಲು ಈ ವಿಳಾಸವನ್ನು ಉಳಿಸಿ',
    continueDelivery: 'ವಿತರಣೆ & ಪಾವತಿಗೆ ಮುಂದುವರಿಯಿರಿ',
    deliveryMethod: 'ವಿತರಣಾ ವಿಧಾನ',
    estimated: 'ಅಂದಾಜು',
    paymentMethod: 'ಪಾವತಿ ವಿಧಾನ',
    paymentSimNote: 'ಡೆಮೊ ಪಾವತಿ ವಿಧಾನ — ಯಾವುದೇ ಮಾನ್ಯ ಮಾದರಿಯನ್ನು ನಮೂದಿಸಿ.',
    upiLabel: 'UPI / GPay',
    cardLabel: 'ಕಾರ್ಡ್',
    codLabel: 'ಕ್ಯಾಶ್ ಆನ್ ಡೆಲಿವರಿ',
    codNote: 'ನಿಮ್ಮ ತಾಂಬೂಲಂ ಆರ್ಡರ್ ಬಂದಾಗ ನಗದು ಅಥವಾ UPI ಮೂಲಕ ಪಾವತಿಸಿ.',
    back: 'ಹಿಂದೆ',
    reviewOrder: 'ಆರ್ಡರ್ ಪರಿಶೀಲಿಸಿ',
    reviewPlaceOrder: 'ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಆರ್ಡರ್ ಮಾಡಿ',
    shippingTo: 'ವಿತರಣಾ ವಿಳಾಸ',
    edit: 'ತಿದ್ದುಪಡಿ',
    qty: 'ಪ್ರಮಾಣ',
    placeOrder: 'ಆರ್ಡರ್ ಮಾಡಿ',
    placingOrder: 'ಆರ್ಡರ್ ಆಗುತ್ತಿದೆ...',
    orderSummary: 'ಆರ್ಡರ್ ಸಾರಾಂಶ',
    orderConfirmed: 'ಆರ್ಡರ್ ದೃಢೀಕರಿಸಲಾಗಿದೆ',
    thankYou: 'ಧನ್ಯವಾದಗಳು',
    orderId: 'ಆರ್ಡರ್ ಐಡಿ',
    date: 'ದಿನಾಂಕ',
    estDelivery: 'ಅಂದಾಜು ವಿತರಣೆ',
    payment: 'ಪಾವತಿ',
    itemsOrdered: 'ಆರ್ಡರ್ ಮಾಡಿದ ಉತ್ಪನ್ನಗಳು',
    totalPaid: 'ಒಟ್ಟು ಪಾವತಿಸಿದ ಮೊತ್ತ',
    trackOrder: 'ಆರ್ಡರ್ ಟ್ರ್ಯಾಕ್ ಮಾಡಿ',
    printReceipt: 'ರಸೀದಿ ಮುದ್ರಿಸಿ',
    ordersTitle: 'ಆರ್ಡರ್‌ಗಳು & ಟ್ರ್ಯಾಕಿಂಗ್',
    ordersSub: 'ಹುಬ್ಬಳ್ಳಿಯಿಂದ ರವಾನೆಯಾದ ಆರ್ಡರ್ ಟ್ರ್ಯಾಕ್ ಮಾಡಿ ಅಥವಾ ಹಿಂದಿನ ಆರ್ಡರ್‌ಗಳನ್ನು ನೋಡಿ.',
    trackAnOrder: 'ಆರ್ಡರ್ ಟ್ರ್ಯಾಕ್ ಮಾಡಿ',
    trySampleOrder: 'ಮಾದರಿ ಆರ್ಡರ್ ಪ್ರಯತ್ನಿಸಿ',
    withWord: 'ಜೊತೆ',
    track: 'ಟ್ರ್ಯಾಕ್ ಮಾಡಿ',
    finding: 'ಹುಡುಕಲಾಗುತ್ತಿದೆ...',
    trackedOrder: 'ಟ್ರ್ಯಾಕ್ ಮಾಡಿದ ಆರ್ಡರ್',
    yourOrderHistory: 'ನಿಮ್ಮ ಆರ್ಡರ್ ಇತಿಹಾಸ',
    signInOrdersPrompt: 'ನಿಮ್ಮ ಖಾತೆಯ ಎಲ್ಲಾ ಆರ್ಡರ್‌ಗಳನ್ನು ನೋಡಲು ಲಾಗಿನ್ ಮಾಡಿ',
    signInOrdersSub: 'ಅಥವಾ ಮೇಲಿನ ಫಾರ್ಮ್ ಬಳಸಿ ಯಾವುದೇ ಆರ್ಡರ್ ಐಡಿ ಮತ್ತು ಇಮೇಲ್ ಮೂಲಕ ಟ್ರ್ಯಾಕ್ ಮಾಡಿ.',
    cancel: 'ರದ್ದುಮಾಡಿ',
    cancelling: 'ರದ್ದಾಗುತ್ತಿದೆ...',
    shipTo: 'ವಿತರಣೆ',
    noOrdersYet: 'ಈ ಖಾತೆಯಲ್ಲಿ ಇನ್ನೂ ಯಾವುದೇ ಆರ್ಡರ್ ಮಾಡಿಲ್ಲ.',
    storeOps: 'ದೇಶಪಾಂಡೆ ಫುಡ್ಸ್ ಕಾರ್ಯಾಚರಣೆ',
    manageStorefront: 'ಅಂಗಡಿ ನಿರ್ವಹಣೆ',
    addProduct: 'ಹೊಸ ಉತ್ಪನ್ನ ಸೇರಿಸಿ',
    revenue: 'ಆದಾಯ',
    ordersCount: 'ಆರ್ಡರ್‌ಗಳು',
    productsCount: 'ಉತ್ಪನ್ನಗಳು',
    lowStock: 'ಕಡಿಮೆ ಸ್ಟಾಕ್ (≤8)',
    inventory: 'ಸ್ಟಾಕ್',
    addedToCart: 'ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಲಾಗಿದೆ',
    removedWishlist: 'ಉಳಿಸಿದ ಪಟ್ಟಿಯಿಂದ ತೆಗೆದುಹಾಕಲಾಗಿದೆ',
    savedWishlist: 'ಇಷ್ಟದ ಪಟ್ಟಿಯಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ',
    orderCancelledToast: 'ಆರ್ಡರ್ ರದ್ದುಗೊಳಿಸಲಾಗಿದೆ ಮತ್ತು ಸ್ಟಾಕ್ ಮರುಸ್ಥಾಪಿಸಲಾಗಿದೆ',
  },
} as const;

export type UIStrings = { [K in keyof (typeof UI_STRINGS)['en']]: string };

interface I18nContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: UIStrings;
  localizeProduct: (product: Product) => {
    name: string;
    tagline: string;
    description: string;
    disclaimer?: string;
    specs: Record<string, string>;
  };
  localizeVariant: (label: string) => string;
  localizeCategory: (cat: Category) => string;
  localizeBadge: (badge?: string) => string | undefined;
  localizeStatus: (status: OrderStatus) => string;
  localizeDelivery: (id: DeliveryMethod, fallbackLabel: string, fallbackEta: string) => {
    label: string;
    eta: string;
  };
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === 'kn' ? 'kn' : 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  const value: I18nContextValue = {
    lang,
    setLang: setLangState,
    t: UI_STRINGS[lang],
    localizeProduct: (product) => {
      if (lang === 'kn') {
        if (KN_PRODUCTS[product.id]) return KN_PRODUCTS[product.id];
        return {
          name: product.nameKn || product.name,
          tagline: product.taglineKn || product.tagline,
          description: product.description,
          disclaimer: product.disclaimer,
          specs: product.specs,
        };
      }
      return {
        name: product.name,
        tagline: product.tagline,
        description: product.description,
        disclaimer: product.disclaimer,
        specs: product.specs,
      };
    },
    localizeVariant: (label) => (lang === 'kn' ? KN_VARIANTS[label] || label : label),
    localizeCategory: (cat) => (lang === 'kn' ? KN_CATEGORIES[cat] || cat : cat === 'All' ? 'All Products' : cat),
    localizeBadge: (badge) => (badge ? (lang === 'kn' ? KN_BADGES[badge] || badge : badge) : undefined),
    localizeStatus: (status) => (lang === 'kn' ? KN_STATUSES[status] || status : status),
    localizeDelivery: (id, fallbackLabel, fallbackEta) =>
      lang === 'kn' ? KN_DELIVERY[id] : { label: fallbackLabel, eta: fallbackEta },
  };

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}
