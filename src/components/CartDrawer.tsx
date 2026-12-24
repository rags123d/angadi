import { useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, Truck, X } from 'lucide-react';
import type { CartItem, PromoResult, StoreSettings } from '../types';
import { api, formatCurrency } from '../api';
import { useI18n } from '../i18n';

const FREE_SHIPPING_THRESHOLD = 750;
const STANDARD_SHIPPING_FEE = 49;
const TAX_RATE = 0.05;

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  promo: PromoResult | null;
  settings?: StoreSettings | null;
  onClose: () => void;
  onUpdateQty: (key: string, qty: number) => void;
  onRemove: (key: string) => void;
  onApplyPromo: (promo: PromoResult | null) => void;
  onCheckout: () => void;
}

export function CartDrawer({
  open,
  items,
  promo,
  settings,
  onClose,
  onUpdateQty,
  onRemove,
  onApplyPromo,
  onCheckout,
}: CartDrawerProps) {
  const { t, localizeVariant } = useI18n();
  const [promoInput, setPromoInput] = useState(promo?.code || '');
  const [promoError, setPromoError] = useState('');
  const [applying, setApplying] = useState(false);

  if (!open) return null;

  const freeThreshold = settings?.freeShippingThreshold ?? FREE_SHIPPING_THRESHOLD;
  const standardFee = settings?.standardShippingFee ?? STANDARD_SHIPPING_FEE;
  const taxRate = settings?.taxRate ?? TAX_RATE;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discount = promo ? Math.min(subtotal, promo.discount) : 0;
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const qualifiesFreeShipping = subtotal >= freeThreshold || Boolean(promo?.freeShipping);
  const remainingForFree = Math.max(0, freeThreshold - subtotal);
  const shippingEstimate = items.length === 0 ? 0 : qualifiesFreeShipping ? 0 : standardFee;
  const taxEstimate = discountedSubtotal * taxRate;
  const total = discountedSubtotal + shippingEstimate + taxEstimate;
  const progress = Math.min(100, (subtotal / Math.max(1, freeThreshold)) * 100);

  async function handleApplyPromo(e: React.FormEvent) {
    e.preventDefault();
    setPromoError('');
    if (!promoInput.trim()) return;
    setApplying(true);
    try {
      const res = await api.validatePromo(promoInput.trim(), subtotal);
      onApplyPromo(res.promo);
    } catch (err) {
      setPromoError(err instanceof Error ? err.message : 'Invalid promo code.');
    } finally {
      setApplying(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col bg-[#FAF9F6] shadow-2xl animate-slide-left"
      >
        <div className="flex items-center justify-between border-b border-[#E6E2DA] px-6 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[#1E3A2F]" />
            <h2 className="font-editorial text-xl font-medium text-[#1A1918]">{t.yourCart}</h2>
            <span className="rounded-full bg-[#F3F1EC] px-2 py-0.5 text-[12px] font-medium text-[#66615A]">
              {items.reduce((a, b) => a + b.quantity, 0)}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#66615A] hover:bg-[#F3F1EC] hover:text-[#1A1918] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {items.length > 0 && (
          <div className="border-b border-[#E6E2DA] bg-white px-6 py-3">
            <div className="flex items-center gap-2 text-[12px] font-medium text-[#1A1918]">
              <Truck className="h-4 w-4 text-[#1E3A2F]" />
              {qualifiesFreeShipping ? (
                <span className="text-[#1E3A2F]">{t.freeShippingUnlocked}</span>
              ) : (
                <span>
                  {t.addMoreFreeShipPre}{' '}
                  <span className="font-semibold">{formatCurrency(remainingForFree)}</span>{' '}
                  {t.addMoreFreeShipPost}
                </span>
              )}
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#ECE8E1]">
              <div
                className="h-full rounded-full bg-[#1E3A2F] transition-all duration-300"
                style={{ width: `${qualifiesFreeShipping ? 100 : progress}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F3F1EC] text-[#8B857B]">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <p className="mt-4 font-editorial text-xl text-[#1A1918]">{t.cartEmptyTitle}</p>
              <p className="mt-1 max-w-[240px] text-[13px] text-[#66615A]">{t.cartEmptySub}</p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 rounded-full bg-[#1E3A2F] px-6 py-2.5 text-[13px] font-semibold text-white hover:bg-[#152B22] cursor-pointer"
              >
                {t.continueShopping}
              </button>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => (
                <li
                  key={item.key}
                  className="flex gap-4 rounded-2xl border border-[#E6E2DA] bg-white p-3"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-20 w-20 shrink-0 rounded-xl bg-[#F3F1EC] object-cover"
                  />
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-semibold text-[#1A1918]">
                          {item.name}
                        </p>
                        {item.variant && (
                          <p className="mt-0.5 text-[12px] text-[#66615A]">
                            {localizeVariant(item.variant)}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemove(item.key)}
                        aria-label={`Remove ${item.name}`}
                        className="rounded-md p-1 text-[#8B857B] hover:bg-[#F3F1EC] hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center rounded-lg border border-[#E6E2DA] bg-[#FAF9F6]">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.key, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="flex h-7 w-7 items-center justify-center text-[#1A1918] hover:bg-[#E6E2DA]/50 cursor-pointer"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-7 text-center text-[12px] font-semibold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.quantity >= item.maxStock}
                          onClick={() => onUpdateQty(item.key, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="flex h-7 w-7 items-center justify-center text-[#1A1918] hover:bg-[#E6E2DA]/50 disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-[14px] font-semibold text-[#1A1918]">
                        {formatCurrency(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#E6E2DA] bg-white px-6 py-5">
            <form onSubmit={handleApplyPromo} className="mb-4">
              {promo ? (
                <div className="flex items-center justify-between rounded-xl border border-[#1E3A2F]/25 bg-[#1E3A2F]/5 px-3 py-2 text-[12px]">
                  <div className="flex items-center gap-2 text-[#1E3A2F]">
                    <Tag className="h-3.5 w-3.5" />
                    <span>
                      <strong className="font-semibold">{promo.code}</strong> — {promo.description}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onApplyPromo(null);
                      setPromoInput('');
                    }}
                    className="text-[#66615A] hover:text-[#1A1918] cursor-pointer"
                  >
                    {t.remove}
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder={t.promoPlaceholder}
                    className="flex-1 rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3 py-2 text-[13px] placeholder:text-[#8B857B] focus:border-[#1E3A2F] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={applying}
                    className="rounded-xl border border-[#1A1918] px-4 py-2 text-[13px] font-medium text-[#1A1918] hover:bg-[#1A1918] hover:text-white disabled:opacity-50 cursor-pointer"
                  >
                    {t.apply}
                  </button>
                </div>
              )}
              {promoError && <p className="mt-1.5 text-[12px] text-red-700">{promoError}</p>}
            </form>

            <dl className="space-y-1.5 text-[13px]">
              <div className="flex justify-between text-[#66615A]">
                <dt>{t.subtotal}</dt>
                <dd className="text-[#1A1918]">{formatCurrency(subtotal)}</dd>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[#1E3A2F]">
                  <dt>
                    {t.discount} ({promo?.code})
                  </dt>
                  <dd>-{formatCurrency(discount)}</dd>
                </div>
              )}
              <div className="flex justify-between text-[#66615A]">
                <dt>{t.estimatedShipping}</dt>
                <dd className="text-[#1A1918]">
                  {shippingEstimate === 0 ? t.free : formatCurrency(shippingEstimate)}
                </dd>
              </div>
              <div className="flex justify-between text-[#66615A]">
                <dt>GST ({Math.round(taxRate * 1000) / 10}%)</dt>
                <dd className="text-[#1A1918]">{formatCurrency(taxEstimate)}</dd>
              </div>
              <div className="flex justify-between border-t border-[#E6E2DA] pt-2.5 text-[15px] font-semibold text-[#1A1918]">
                <dt>{t.total}</dt>
                <dd>{formatCurrency(total)}</dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={onCheckout}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E3A2F] py-3.5 text-[14px] font-semibold text-[#FAF9F6] transition-colors hover:bg-[#152B22] cursor-pointer"
            >
              {t.proceedCheckout}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
