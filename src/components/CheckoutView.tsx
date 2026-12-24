import { useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  Check,
  CreditCard,
  Lock,
  ShieldCheck,
  Smartphone,
  Tag,
  Truck,
} from 'lucide-react';
import type {
  CartItem,
  DeliveryMethod,
  Order,
  PaymentMethod,
  PromoResult,
  ShippingAddress,
  StoreSettings,
  User,
} from '../types';
import { api, formatCurrency } from '../api';
import { useI18n } from '../i18n';

const DELIVERY_OPTIONS: {
  id: DeliveryMethod;
  label: string;
  eta: string;
  price: number;
  freeOver?: number;
}[] = [
  { id: 'standard', label: 'Standard Shipping', eta: '3–5 business days', price: 49, freeOver: 750 },
  { id: 'express', label: 'Express Shipping', eta: '2 business days', price: 99 },
  { id: 'overnight', label: 'Next-Day Priority', eta: 'Next business day', price: 149 },
];

const TAX_RATE = 0.05; // 5% GST

interface CheckoutViewProps {
  items: CartItem[];
  promo: PromoResult | null;
  user: User | null;
  settings?: StoreSettings | null;
  onApplyPromo: (promo: PromoResult | null) => void;
  onBack: () => void;
  onOrderPlaced: (order: Order) => void;
}

export function CheckoutView({
  items,
  promo,
  user,
  settings,
  onApplyPromo,
  onBack,
  onOrderPlaced,
}: CheckoutViewProps) {
  const { t, localizeVariant, localizeDelivery } = useI18n();
  const pSet = settings?.payments;
  const upiEnabled = pSet ? pSet.upiEnabled : true;
  const cardEnabled = pSet ? pSet.cardEnabled : true;
  const codEnabled = pSet ? pSet.codEnabled : true;
  const defaultPm: PaymentMethod = upiEnabled ? 'upi' : cardEnabled ? 'card' : 'cod';

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [address, setAddress] = useState<ShippingAddress>({
    fullName: user?.savedAddress?.fullName || user?.name || '',
    email: user?.savedAddress?.email || user?.email || '',
    phone: user?.savedAddress?.phone || '',
    street: user?.savedAddress?.street || '',
    city: user?.savedAddress?.city || '',
    state: user?.savedAddress?.state || 'Karnataka',
    postalCode: user?.savedAddress?.postalCode || '',
    country: user?.savedAddress?.country || 'India',
  });
  const [saveAddress, setSaveAddress] = useState(Boolean(user));
  const [delivery, setDelivery] = useState<DeliveryMethod>('standard');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(defaultPm);

  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [upiId, setUpiId] = useState('');

  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [promoError, setPromoError] = useState('');
  const [formError, setFormError] = useState('');
  const [placing, setPlacing] = useState(false);

  const dynamicDelivery = [
    {
      id: 'standard' as DeliveryMethod,
      label: 'Standard Shipping',
      eta: '3–5 business days',
      price: settings?.standardShippingFee ?? 49,
      freeOver: settings?.freeShippingThreshold ?? 750,
    },
    {
      id: 'express' as DeliveryMethod,
      label: 'Express Shipping',
      eta: '2 business days',
      price: settings?.expressShippingFee ?? 99,
    },
    {
      id: 'overnight' as DeliveryMethod,
      label: 'Next-Day Priority',
      eta: 'Next business day',
      price: settings?.overnightShippingFee ?? 149,
    },
  ];
  const taxRate = settings?.taxRate ?? TAX_RATE;
  const codFee = paymentMethod === 'cod' ? Math.max(0, pSet?.codFee || 0) : 0;

  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const discount = promo ? Math.min(subtotal, promo.discount) : 0;
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const selectedDelivery = dynamicDelivery.find((d) => d.id === delivery)!;
  let shippingFee = selectedDelivery.price;
  if (
    delivery === 'standard' &&
    (subtotal >= (selectedDelivery.freeOver || Infinity) || promo?.freeShipping)
  ) {
    shippingFee = 0;
  } else if (promo?.freeShipping && delivery !== 'overnight') {
    shippingFee = 0;
  }
  const tax = Number((discountedSubtotal * taxRate).toFixed(2));
  const total = Number((discountedSubtotal + shippingFee + codFee + tax).toFixed(2));

  function updateField<K extends keyof ShippingAddress>(key: K, val: string) {
    setAddress((prev) => ({ ...prev, [key]: val }));
  }

  function validateStep1() {
    setFormError('');
    if (!address.fullName.trim()) return 'Please enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.email.trim()))
      return 'Please enter a valid email address.';
    if (address.phone.trim().length < 7) return 'Please enter a valid phone number.';
    if (!address.street.trim()) return 'Please enter your street address.';
    if (!address.city.trim()) return 'Please enter your city.';
    if (!address.state.trim()) return 'Please enter your state.';
    if (!address.postalCode.trim()) return 'Please enter your PIN / postal code.';
    return '';
  }

  function validateStep2() {
    setFormError('');
    if (paymentMethod === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 12) return 'Please enter a valid card number (any 16 digits for demo).';
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) return 'Enter expiry as MM/YY.';
      if (cardCvc.replace(/\D/g, '').length < 3) return 'Enter a 3- or 4-digit CVV.';
    } else if (paymentMethod === 'upi') {
      if (!upiId.includes('@')) return 'Enter a valid UPI ID (e.g. name@okaxis).';
    }
    return '';
  }

  function handleCardChange(raw: string) {
    const digits = raw.replace(/\D/g, '').slice(0, 16);
    setCardNumber(digits.replace(/(\d{4})(?=\d)/g, '$1 '));
  }

  function handleExpiryChange(raw: string) {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) setCardExpiry(`${digits.slice(0, 2)}/${digits.slice(2)}`);
    else setCardExpiry(digits);
  }

  async function handleApplyPromo(e: React.FormEvent) {
    e.preventDefault();
    setPromoError('');
    try {
      const res = await api.validatePromo(promoCodeInput, subtotal);
      onApplyPromo(res.promo);
      setPromoCodeInput('');
    } catch (err) {
      setPromoError(err instanceof Error ? err.message : 'Invalid code');
    }
  }

  async function handlePlaceOrder() {
    setFormError('');
    setPlacing(true);
    try {
      const digits = cardNumber.replace(/\D/g, '');
      const paymentSummary =
        paymentMethod === 'card'
          ? `Card ending in ${digits.slice(-4) || '0000'}`
          : paymentMethod === 'upi'
            ? `UPI (${upiId})`
            : 'Cash on Delivery';

      const res = await api.placeOrder({
        items: items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          variant: i.variant,
        })),
        shippingAddress: address,
        deliveryMethod: delivery,
        paymentMethod,
        paymentSummary,
        promoCode: promo?.code || null,
        saveAddress: Boolean(user && saveAddress),
      });
      onOrderPlaced(res.order);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not place order. Please try again.');
    } finally {
      setPlacing(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <p className="font-editorial text-2xl text-[#1A1918]">{t.cartEmptyTitle}</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-6 rounded-full bg-[#1E3A2F] px-6 py-2.5 text-[14px] font-semibold text-white cursor-pointer"
        >
          {t.continueShopping}
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1.5 text-[13px] font-medium text-[#66615A] hover:text-[#1A1918] cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        {t.backToShopping}
      </button>

      <div className="mt-4 flex flex-col justify-between gap-4 border-b border-[#E6E2DA] pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-editorial text-3xl font-medium text-[#1A1918]">{t.checkout}</h1>
          <p className="mt-1 flex items-center gap-1.5 text-[13px] text-[#66615A]">
            <Lock className="h-3.5 w-3.5 text-[#1E3A2F]" />
            {t.demoCheckoutNote}
          </p>
        </div>

        <ol className="flex items-center gap-3 text-[13px]">
          {[
            { n: 1 as const, label: t.stepShipping },
            { n: 2 as const, label: t.stepDeliveryPayment },
            { n: 3 as const, label: t.stepReview },
          ].map((s, idx) => (
            <li key={s.n} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (s.n < step) setStep(s.n);
                }}
                className={`flex items-center gap-2 font-medium ${
                  step === s.n
                    ? 'text-[#1E3A2F]'
                    : step > s.n
                      ? 'text-[#1A1918] cursor-pointer'
                      : 'text-[#9B958B]'
                }`}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-semibold ${
                    step > s.n
                      ? 'bg-[#1E3A2F] text-white'
                      : step === s.n
                        ? 'border-2 border-[#1E3A2F] text-[#1E3A2F]'
                        : 'border border-[#D5D0C6] text-[#9B958B]'
                  }`}
                >
                  {step > s.n ? <Check className="h-3.5 w-3.5" /> : s.n}
                </span>
                <span className="hidden sm:inline">{s.label}</span>
              </button>
              {idx < 2 && <span className="h-px w-6 bg-[#E6E2DA]" />}
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {step === 1 && (
            <section className="rounded-3xl border border-[#E6E2DA] bg-white p-6 sm:p-8">
              <h2 className="font-editorial text-2xl font-medium text-[#1A1918]">
                {t.contactShippingTitle}
              </h2>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[12px] font-medium text-[#4F4B45]">
                    {t.fullName} *
                  </label>
                  <input
                    type="text"
                    value={address.fullName}
                    onChange={(e) => updateField('fullName', e.target.value)}
                    placeholder="Priya Kulkarni"
                    className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[14px] focus:border-[#1E3A2F] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#4F4B45]">
                    {t.email} *
                  </label>
                  <input
                    type="email"
                    value={address.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[14px] focus:border-[#1E3A2F] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#4F4B45]">
                    {t.mobileNumber} *
                  </label>
                  <input
                    type="tel"
                    value={address.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[14px] focus:border-[#1E3A2F] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[12px] font-medium text-[#4F4B45]">
                    {t.streetAddress} *
                  </label>
                  <input
                    type="text"
                    value={address.street}
                    onChange={(e) => updateField('street', e.target.value)}
                    placeholder="Plot 42, Navanagar"
                    className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[14px] focus:border-[#1E3A2F] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#4F4B45]">
                    {t.city} *
                  </label>
                  <input
                    type="text"
                    value={address.city}
                    onChange={(e) => updateField('city', e.target.value)}
                    placeholder="Hubballi"
                    className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[14px] focus:border-[#1E3A2F] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#4F4B45]">
                    {t.state} *
                  </label>
                  <input
                    type="text"
                    value={address.state}
                    onChange={(e) => updateField('state', e.target.value)}
                    placeholder="Karnataka"
                    className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[14px] focus:border-[#1E3A2F] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#4F4B45]">
                    {t.pinCode} *
                  </label>
                  <input
                    type="text"
                    value={address.postalCode}
                    onChange={(e) => updateField('postalCode', e.target.value)}
                    placeholder="580025"
                    className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[14px] focus:border-[#1E3A2F] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#4F4B45]">
                    {t.country} *
                  </label>
                  <select
                    value={address.country}
                    onChange={(e) => updateField('country', e.target.value)}
                    className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[14px] focus:border-[#1E3A2F] focus:bg-white focus:outline-none"
                  >
                    <option>India</option>
                    <option>United States</option>
                    <option>United Kingdom</option>
                    <option>UAE</option>
                    <option>Singapore</option>
                    <option>Australia</option>
                  </select>
                </div>
              </div>

              {user && (
                <label className="mt-4 flex items-center gap-2 text-[13px] text-[#4F4B45] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={saveAddress}
                    onChange={(e) => setSaveAddress(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#1E3A2F]"
                  />
                  {t.saveAddressCheck}
                </label>
              )}

              {formError && <p className="mt-4 text-[13px] font-medium text-red-700">{formError}</p>}

              <button
                type="button"
                onClick={() => {
                  const err = validateStep1();
                  if (err) setFormError(err);
                  else setStep(2);
                }}
                className="mt-6 w-full rounded-xl bg-[#1E3A2F] py-3.5 text-[14px] font-semibold text-white hover:bg-[#152B22] cursor-pointer"
              >
                {t.continueDelivery}
              </button>
            </section>
          )}

          {step === 2 && (
            <section className="space-y-6">
              <div className="rounded-3xl border border-[#E6E2DA] bg-white p-6 sm:p-8">
                <div className="flex items-center gap-2">
                  <Truck className="h-5 w-5 text-[#1E3A2F]" />
                  <h2 className="font-editorial text-2xl font-medium text-[#1A1918]">
                    {t.deliveryMethod}
                  </h2>
                </div>
                <div className="mt-4 space-y-2.5">
                  {dynamicDelivery.map((opt) => {
                    const loc = localizeDelivery(opt.id, opt.label, opt.eta);
                    const isFree =
                      (opt.id === 'standard' &&
                        (subtotal >= (opt.freeOver || Infinity) || promo?.freeShipping)) ||
                      (promo?.freeShipping && opt.id !== 'overnight');
                    const active = delivery === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDelivery(opt.id)}
                        className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                          active
                            ? 'border-[#1E3A2F] bg-[#1E3A2F]/5'
                            : 'border-[#E6E2DA] bg-[#FAF9F6] hover:border-[#ACA598]'
                        }`}
                      >
                        <div>
                          <p className="text-[14px] font-semibold text-[#1A1918]">{loc.label}</p>
                          <p className="text-[12px] text-[#66615A]">
                            {t.estimated}: {loc.eta}
                          </p>
                        </div>
                        <span className="text-[14px] font-semibold text-[#1E3A2F]">
                          {isFree ? t.free : formatCurrency(opt.price)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-3xl border border-[#E6E2DA] bg-white p-6 sm:p-8">
                <h2 className="font-editorial text-2xl font-medium text-[#1A1918]">
                  {t.paymentMethod}
                </h2>
                <p className="mt-1 text-[12px] text-[#66615A]">{t.paymentSimNote}</p>

                <div className="mt-4 grid grid-cols-3 gap-2.5">
                  {[
                    ...(upiEnabled ? [{ id: 'upi' as const, label: t.upiLabel, icon: Smartphone }] : []),
                    ...(cardEnabled ? [{ id: 'card' as const, label: t.cardLabel, icon: CreditCard }] : []),
                    ...(codEnabled ? [{ id: 'cod' as const, label: t.codLabel, icon: Banknote }] : []),
                  ].map((pm) => {
                    const Icon = pm.icon;
                    const active = paymentMethod === pm.id;
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => {
                          setPaymentMethod(pm.id);
                          setFormError('');
                        }}
                        className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3.5 text-[12px] font-semibold transition-all cursor-pointer ${
                          active
                            ? 'border-[#1E3A2F] bg-[#1E3A2F] text-white'
                            : 'border-[#E6E2DA] bg-[#FAF9F6] text-[#1A1918] hover:border-[#ACA598]'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                        <span>{pm.label}</span>
                      </button>
                    );
                  })}
                </div>

                {paymentMethod === 'upi' && (
                  <div className="mt-5">
                    <label className="mb-1 block text-[12px] font-medium text-[#4F4B45]">
                      UPI ID
                    </label>
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="yourname@okaxis"
                      className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[14px] focus:border-[#1E3A2F] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}

                {paymentMethod === 'card' && (
                  <div className="mt-5 space-y-3">
                    <div>
                      <label className="mb-1 block text-[12px] font-medium text-[#4F4B45]">
                        Card Number
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={cardNumber}
                        onChange={(e) => handleCardChange(e.target.value)}
                        placeholder="4242 4242 4242 4242"
                        className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[14px] tracking-wider focus:border-[#1E3A2F] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-[12px] font-medium text-[#4F4B45]">
                          Expiry Date
                        </label>
                        <input
                          type="text"
                          value={cardExpiry}
                          onChange={(e) => handleExpiryChange(e.target.value)}
                          placeholder="08/29"
                          className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[14px] focus:border-[#1E3A2F] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[12px] font-medium text-[#4F4B45]">
                          CVV
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={4}
                          value={cardCvc}
                          onChange={(e) => setCardCvc(e.target.value.replace(/\D/g, ''))}
                          placeholder="123"
                          className="w-full rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[14px] focus:border-[#1E3A2F] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {paymentMethod === 'cod' && (
                  <div className="mt-5 rounded-xl bg-[#F3F1EC] p-4 text-[13px] text-[#4F4B45]">
                    {t.codNote}
                  </div>
                )}

                {formError && <p className="mt-4 text-[13px] font-medium text-red-700">{formError}</p>}

                <div className="mt-6 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="rounded-xl border border-[#E6E2DA] px-5 py-3.5 text-[14px] font-medium text-[#1A1918] hover:border-[#1A1918] cursor-pointer"
                  >
                    {t.back}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const err = validateStep2();
                      if (err) setFormError(err);
                      else setStep(3);
                    }}
                    className="flex-1 rounded-xl bg-[#1E3A2F] py-3.5 text-[14px] font-semibold text-white hover:bg-[#152B22] cursor-pointer"
                  >
                    {t.reviewOrder}
                  </button>
                </div>
              </div>
            </section>
          )}

          {step === 3 && (
            <section className="rounded-3xl border border-[#E6E2DA] bg-white p-6 sm:p-8">
              <h2 className="font-editorial text-2xl font-medium text-[#1A1918]">
                {t.reviewPlaceOrder}
              </h2>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl bg-[#FAF9F6] p-4 text-[13px]">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#1A1918]">{t.shippingTo}</span>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="text-[12px] font-medium text-[#1E3A2F] hover:underline cursor-pointer"
                    >
                      {t.edit}
                    </button>
                  </div>
                  <p className="mt-1.5 text-[#4F4B45]">
                    {address.fullName}
                    <br />
                    {address.street}
                    <br />
                    {address.city}, {address.state} {address.postalCode}
                    <br />
                    {address.country}
                    <br />
                    <span className="text-[#8B857B]">
                      {address.email} · {address.phone}
                    </span>
                  </p>
                </div>

                <div className="rounded-2xl bg-[#FAF9F6] p-4 text-[13px]">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#1A1918]">{t.stepDeliveryPayment}</span>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="text-[12px] font-medium text-[#1E3A2F] hover:underline cursor-pointer"
                    >
                      {t.edit}
                    </button>
                  </div>
                  <p className="mt-1.5 text-[#4F4B45]">
                    <span className="font-medium text-[#1A1918]">{selectedDelivery.label}</span> (
                    {selectedDelivery.eta})
                    <br />
                    {paymentMethod === 'card'
                      ? `Card ending in ${cardNumber.replace(/\D/g, '').slice(-4)}`
                      : paymentMethod === 'upi'
                        ? `UPI: ${upiId}`
                        : 'Cash on Delivery'}
                  </p>
                </div>
              </div>

              <div className="mt-5 divide-y divide-[#E6E2DA] rounded-2xl border border-[#E6E2DA] px-4">
                {items.map((item) => (
                  <div key={item.key} className="flex items-center gap-3 py-3">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-14 w-14 rounded-lg bg-[#F3F1EC] object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-[#1A1918]">
                        {item.name}
                      </p>
                      <p className="text-[12px] text-[#66615A]">
                        {t.qty} {item.quantity}
                        {item.variant ? ` · ${localizeVariant(item.variant)}` : ''}
                      </p>
                    </div>
                    <span className="text-[13px] font-semibold text-[#1A1918]">
                      {formatCurrency(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              {formError && <p className="mt-4 text-[13px] font-medium text-red-700">{formError}</p>}

              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="rounded-xl border border-[#E6E2DA] px-5 py-3.5 text-[14px] font-medium text-[#1A1918] hover:border-[#1A1918] cursor-pointer"
                >
                  {t.back}
                </button>
                <button
                  type="button"
                  disabled={placing}
                  onClick={handlePlaceOrder}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#1E3A2F] py-3.5 text-[14px] font-semibold text-white hover:bg-[#152B22] disabled:opacity-60 cursor-pointer"
                >
                  <ShieldCheck className="h-4 w-4" />
                  {placing ? t.placingOrder : `${t.placeOrder} · ${formatCurrency(total)}`}
                </button>
              </div>
            </section>
          )}
        </div>

        <aside className="lg:col-span-5">
          <div className="sticky top-28 rounded-3xl border border-[#E6E2DA] bg-white p-6">
            <h3 className="font-editorial text-xl font-medium text-[#1A1918]">{t.orderSummary}</h3>

            <ul className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1">
              {items.map((item) => (
                <li key={item.key} className="flex items-center gap-3">
                  <div className="relative h-14 w-14 shrink-0">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-full w-full rounded-xl bg-[#F3F1EC] object-cover"
                    />
                    <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#1A1918] px-1 text-[10px] font-semibold text-white">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-[#1A1918]">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-[#66615A]">
                      {localizeVariant(item.variant || 'Standard Pack')}
                    </p>
                  </div>
                  <span className="text-[13px] font-medium text-[#1A1918]">
                    {formatCurrency(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-5 border-t border-[#E6E2DA] pt-4">
              {promo ? (
                <div className="flex items-center justify-between rounded-xl bg-[#1E3A2F]/5 px-3 py-2 text-[12px] text-[#1E3A2F]">
                  <span className="flex items-center gap-1.5">
                    <Tag className="h-3.5 w-3.5" />
                    <strong>{promo.code}</strong> applied
                  </span>
                  <button
                    type="button"
                    onClick={() => onApplyPromo(null)}
                    className="underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyPromo} className="flex gap-2">
                  <input
                    type="text"
                    value={promoCodeInput}
                    onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                    placeholder={t.promoPlaceholder}
                    className="flex-1 rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3 py-2 text-[12px] focus:border-[#1E3A2F] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-xl border border-[#1A1918] px-3.5 py-2 text-[12px] font-medium hover:bg-[#1A1918] hover:text-white cursor-pointer"
                  >
                    {t.apply}
                  </button>
                </form>
              )}
              {promoError && <p className="mt-1 text-[11px] text-red-700">{promoError}</p>}
            </div>

            <dl className="mt-5 space-y-2 border-t border-[#E6E2DA] pt-4 text-[13px]">
              <div className="flex justify-between text-[#66615A]">
                <dt>{t.subtotal}</dt>
                <dd className="text-[#1A1918]">{formatCurrency(subtotal)}</dd>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[#1E3A2F]">
                  <dt>{t.discount}</dt>
                  <dd>-{formatCurrency(discount)}</dd>
                </div>
              )}
              <div className="flex justify-between text-[#66615A]">
                <dt>{t.estimatedShipping}</dt>
                <dd className="text-[#1A1918]">
                  {shippingFee === 0 ? t.free : formatCurrency(shippingFee)}
                </dd>
              </div>
              {codFee > 0 && (
                <div className="flex justify-between text-[#66615A]">
                  <dt>COD Fee</dt>
                  <dd className="text-[#1A1918]">{formatCurrency(codFee)}</dd>
                </div>
              )}
              <div className="flex justify-between text-[#66615A]">
                <dt>GST ({Math.round(taxRate * 1000) / 10}%)</dt>
                <dd className="text-[#1A1918]">{formatCurrency(tax)}</dd>
              </div>
              <div className="flex justify-between border-t border-[#E6E2DA] pt-3 text-[16px] font-semibold text-[#1A1918]">
                <dt>{t.total}</dt>
                <dd>{formatCurrency(total)}</dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}
