import { useEffect, useRef } from 'react';
import {
  Globe,
  Heart,
  Package,
  Search,
  ShoppingBag,
  ShieldCheck,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { User } from '../types';
import { useI18n } from '../i18n';

export type ActivePage = 'shop' | 'orders' | 'checkout' | 'confirmation' | 'admin';

interface NavbarProps {
  storeName: string;
  freeShippingThreshold: number;
  announcementPromo?: string;
  page: ActivePage;
  onNavigate: (page: ActivePage) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  cartCount: number;
  wishlistCount: number;
  user: User | null;
  onOpenCart: () => void;
  onOpenWishlist: () => void;
  onOpenAuth: () => void;
}

export function Navbar({
  storeName,
  freeShippingThreshold,
  announcementPromo,
  page,
  onNavigate,
  searchQuery,
  onSearchChange,
  cartCount,
  wishlistCount,
  user,
  onOpenCart,
  onOpenWishlist,
  onOpenAuth,
}: NavbarProps) {
  const { lang, setLang, t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E6E2DA] bg-[#FAF9F6]/92 backdrop-blur-md no-print">
      {/* Announcement bar */}
      <div className="bg-[#1E3A2F] px-4 py-2 text-center text-[12px] tracking-wide text-[#F3F1EC]">
        {lang === 'kn'
          ? `₹${freeShippingThreshold} ಕ್ಕಿಂತ ಹೆಚ್ಚಿನ ಆರ್ಡರ್‌ಗಳಿಗೆ ಉಚಿತ ವಿತರಣೆ`
          : `Free standard shipping on orders over ₹${freeShippingThreshold}`}
        {announcementPromo && (
          <>
            {' '}
            &nbsp;·&nbsp; {lang === 'kn' ? 'ಕೋಡ್' : 'Use code'}{' '}
            <span className="font-semibold text-white">{announcementPromo}</span>
          </>
        )}
      </div>

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Editable Marketplace Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('shop')}
          className="flex items-center gap-2 text-left transition-opacity hover:opacity-80 cursor-pointer shrink-0"
        >
          <span className="font-editorial text-[25px] font-medium tracking-tight text-[#1A1918]">
            {storeName.toLowerCase()}
            <span className="text-[#1E3A2F]">.</span>
          </span>
          <span className="hidden sm:inline border-l border-[#D6D0C5] pl-2.5 text-[10px] font-semibold uppercase tracking-widest text-[#1E3A2F]">
            {t.brandSub}
          </span>
        </button>

        {/* Primary Nav */}
        <nav className="hidden md:flex items-center gap-5 text-[14px] font-medium">
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className={`cursor-pointer transition-colors ${
              page === 'shop' ? 'text-[#1E3A2F]' : 'text-[#66615A] hover:text-[#1A1918]'
            }`}
          >
            {t.navShop}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('orders')}
            className={`flex items-center gap-1.5 cursor-pointer transition-colors ${
              page === 'orders' ? 'text-[#1E3A2F]' : 'text-[#66615A] hover:text-[#1A1918]'
            }`}
          >
            <Package className="h-4 w-4" />
            {t.navOrders}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className={`flex items-center gap-1.5 cursor-pointer transition-colors ${
              page === 'admin' ? 'text-[#1E3A2F]' : 'text-[#66615A] hover:text-[#1A1918]'
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            {t.navManage}
          </button>
        </nav>

        {/* Search Input */}
        <div className="relative hidden lg:flex flex-1 max-w-xs items-center">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#8B857B]" />
          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => {
              onSearchChange(e.target.value);
              if (page !== 'shop') onNavigate('shop');
            }}
            placeholder={t.searchPlaceholder}
            className="w-full rounded-full border border-[#E6E2DA] bg-[#F3F1EC]/80 py-2 pl-9 pr-8 text-[13px] text-[#1A1918] placeholder:text-[#8B857B] transition-all focus:border-[#1E3A2F] focus:bg-white focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 rounded-full p-0.5 text-[#8B857B] hover:bg-[#E6E2DA] hover:text-[#1A1918] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 sm:gap-2">
          {/* Language Toggle: EN / ಕನ್ನಡ */}
          <div
            role="group"
            aria-label="Language selection"
            className="flex items-center rounded-full border border-[#E6E2DA] bg-[#F3F1EC] p-0.5 text-[11px] font-semibold"
          >
            <Globe className="ml-2 mr-1 hidden sm:block h-3.5 w-3.5 text-[#66615A]" />
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`rounded-full px-2.5 py-1 transition-all cursor-pointer ${
                lang === 'en'
                  ? 'bg-[#1E3A2F] text-white shadow-xs'
                  : 'text-[#66615A] hover:text-[#1A1918]'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang('kn')}
              className={`rounded-full px-2.5 py-1 transition-all cursor-pointer ${
                lang === 'kn'
                  ? 'bg-[#1E3A2F] text-white shadow-xs'
                  : 'text-[#66615A] hover:text-[#1A1918]'
              }`}
            >
              ಕನ್ನಡ
            </button>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('orders')}
            aria-label={t.navOrders}
            className="flex md:hidden h-9 w-9 items-center justify-center rounded-full text-[#1A1918] transition-colors hover:bg-[#F3F1EC] cursor-pointer"
          >
            <Package className="h-[18px] w-[18px]" />
          </button>

          <button
            type="button"
            onClick={onOpenWishlist}
            aria-label={t.savedItems}
            className="relative flex h-9 w-9 items-center justify-center rounded-full text-[#1A1918] transition-colors hover:bg-[#F3F1EC] cursor-pointer"
          >
            <Heart className="h-[18px] w-[18px]" />
            {wishlistCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#B86B35] px-1 text-[10px] font-semibold text-white">
                {wishlistCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenAuth}
            aria-label="Account"
            className="flex h-9 items-center gap-1.5 rounded-full px-2 text-[13px] font-medium text-[#1A1918] transition-colors hover:bg-[#F3F1EC] cursor-pointer"
          >
            <UserIcon className="h-[18px] w-[18px]" />
            <span className="hidden xl:inline max-w-[90px] truncate">
              {user ? user.name.split(' ')[0] : t.signIn}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="relative flex h-9 items-center gap-1.5 rounded-full bg-[#1E3A2F] px-3 text-[13px] font-medium text-[#FAF9F6] transition-colors hover:bg-[#152B22] cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">{t.cart}</span>
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white/20 px-1.5 text-[11px] font-semibold">
              {cartCount}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile / tablet search bar */}
      <div className="px-4 pb-3 lg:hidden">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#8B857B]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              onSearchChange(e.target.value);
              if (page !== 'shop') onNavigate('shop');
            }}
            placeholder={t.searchPlaceholderMobile}
            className="w-full rounded-full border border-[#E6E2DA] bg-[#F3F1EC] py-2 pl-9 pr-8 text-[13px] text-[#1A1918] placeholder:text-[#8B857B] focus:border-[#1E3A2F] focus:bg-white focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 text-[#8B857B]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
