import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Heart,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  Star,
  Truck,
  X,
} from 'lucide-react';
import type { Product, User } from '../types';
import { api, formatCurrency, formatDate } from '../api';
import { useI18n } from '../i18n';

interface ProductModalProps {
  product: Product;
  relatedProducts: Product[];
  isWishlisted: boolean;
  user: User | null;
  onClose: () => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, opts: { variant: string; price: number; quantity: number }) => void;
  onBuyNow: (product: Product, opts: { variant: string; price: number; quantity: number }) => void;
  onSelectRelated: (product: Product) => void;
  onProductUpdated: (product: Product) => void;
}

export function ProductModal({
  product,
  relatedProducts,
  isWishlisted,
  user,
  onClose,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onSelectRelated,
  onProductUpdated,
}: ProductModalProps) {
  const { t, localizeProduct, localizeVariant, localizeCategory, localizeBadge } = useI18n();
  const lp = localizeProduct(product);

  const images = product.gallery && product.gallery.length > 0 ? product.gallery : [product.image];
  const [activeImage, setActiveImage] = useState(images[0]);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [tab, setTab] = useState<'specs' | 'shipping' | 'reviews'>('specs');

  const [author, setAuthor] = useState(user?.name || '');
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reviewMsg, setReviewMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    const nextImages =
      product.gallery && product.gallery.length > 0 ? product.gallery : [product.image];
    setActiveImage(nextImages[0]);
    setSelectedVariantIdx(0);
    setQuantity(1);
  }, [product.id]);

  const activeVariant = product.variants[selectedVariantIdx] || {
    label: 'Standard Pack',
    price: product.price,
  };
  const unitPrice = activeVariant.price;
  const outOfStock = product.stock <= 0;
  const badgeText = localizeBadge(product.badge);

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    setReviewMsg(null);
    if (!author.trim() || !comment.trim()) {
      setReviewMsg({ type: 'err', text: 'Please fill in your name and review comment.' });
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.addReview(product.id, { author, rating, title, comment });
      onProductUpdated(res.product);
      setTitle('');
      setComment('');
      setRating(5);
      setReviewMsg({ type: 'ok', text: 'Thanks! Your review has been published.' });
    } catch (err) {
      setReviewMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to post review.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 sm:p-6 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-[#FAF9F6] shadow-2xl animate-slide-up"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#1A1918] shadow-sm backdrop-blur-sm transition-colors hover:bg-[#1A1918] hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="overflow-y-auto p-5 sm:p-8">
          <div className="grid gap-8 md:grid-cols-2">
            <div className="flex flex-col gap-3">
              <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-[#E6E2DA] bg-[#F3F1EC]">
                <img src={activeImage} alt={lp.name} className="h-full w-full object-cover" />
                {badgeText && (
                  <span
                    className={`absolute left-4 top-4 rounded-full px-3 py-1 text-[11px] font-semibold ${
                      product.badge === 'Value Pack'
                        ? 'bg-[#B86B35] text-white'
                        : 'bg-[#1E3A2F] text-[#FAF9F6]'
                    }`}
                  >
                    {badgeText}
                  </span>
                )}
              </div>

              {images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {images.map((img, i) => (
                    <button
                      key={`${img}-${i}`}
                      type="button"
                      onClick={() => setActiveImage(img)}
                      className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition-all cursor-pointer ${
                        activeImage === img
                          ? 'border-[#1E3A2F]'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={img} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col">
              <p className="text-[12px] font-medium uppercase tracking-widest text-[#8B857B]">
                {t.brandSub} · {localizeCategory(product.category)}
              </p>
              <h2 className="font-editorial mt-1 text-3xl font-medium tracking-tight text-[#1A1918]">
                {lp.name}
              </h2>
              <p className="mt-1.5 text-[14px] text-[#66615A]">{lp.tagline}</p>

              <div className="mt-4 flex items-center justify-between border-b border-[#E6E2DA] pb-4">
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-semibold text-[#1A1918]">
                    {formatCurrency(unitPrice)}
                  </span>
                  <span className="text-[12px] text-[#8B857B]">
                    ({localizeVariant(activeVariant.label)})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('reviews')}
                  className="flex items-center gap-1.5 text-[13px] text-[#66615A] hover:text-[#1A1918] cursor-pointer"
                >
                  <Star className="h-4 w-4 fill-[#B86B35] text-[#B86B35]" />
                  <span className="font-semibold text-[#1A1918]">{product.rating.toFixed(1)}</span>
                  <span>({product.reviewCount})</span>
                </button>
              </div>

              <p className="mt-4 text-[14px] leading-relaxed text-[#4F4B45]">{lp.description}</p>

              <div className="mt-5">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-medium text-[#1A1918]">
                    {product.variants.length > 1 ? t.selectWeight : t.packSize}
                  </span>
                  <span className="text-[#66615A]">{localizeVariant(activeVariant.label)}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {product.variants.map((v, idx) => {
                    const active = idx === selectedVariantIdx;
                    return (
                      <button
                        key={v.label}
                        type="button"
                        onClick={() => setSelectedVariantIdx(idx)}
                        className={`flex flex-col items-start rounded-xl border px-3.5 py-2 text-left transition-all cursor-pointer ${
                          active
                            ? 'border-[#1E3A2F] bg-[#1E3A2F] text-white'
                            : 'border-[#E6E2DA] bg-white text-[#1A1918] hover:border-[#1E3A2F]'
                        }`}
                      >
                        <span className="text-[13px] font-semibold">
                          {localizeVariant(v.label)}
                        </span>
                        <span
                          className={`text-[11px] ${active ? 'text-[#DCE4DE]' : 'text-[#66615A]'}`}
                        >
                          {formatCurrency(v.price)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {lp.disclaimer && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2.5 text-[11px] leading-relaxed text-amber-900">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{lp.disclaimer}</span>
                </div>
              )}

              <div className="mt-4 flex items-center gap-2 text-[13px]">
                {outOfStock ? (
                  <span className="font-medium text-red-700">{t.outOfStock}</span>
                ) : (
                  <>
                    <Check className="h-4 w-4 text-[#1E3A2F]" />
                    <span className="text-[#1E3A2F] font-medium">{t.dispatchedFresh}</span>
                  </>
                )}
              </div>

              <div className="mt-4 flex items-center gap-3">
                <div className="flex items-center rounded-xl border border-[#E6E2DA] bg-white">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={quantity <= 1 || outOfStock}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="flex h-11 w-10 items-center justify-center text-[#1A1918] disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-8 text-center text-[14px] font-semibold">{quantity}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={quantity >= product.stock || outOfStock}
                    onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                    className="flex h-11 w-10 items-center justify-center text-[#1A1918] disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={() =>
                    onAddToCart(product, {
                      variant: activeVariant.label,
                      price: unitPrice,
                      quantity,
                    })
                  }
                  className="flex-1 rounded-xl bg-[#1E3A2F] px-5 py-3 text-[14px] font-semibold text-[#FAF9F6] transition-colors hover:bg-[#152B22] disabled:cursor-not-allowed disabled:bg-[#ACA598] cursor-pointer"
                >
                  {outOfStock
                    ? t.outOfStock
                    : `${t.addToCart} · ${formatCurrency(unitPrice * quantity)}`}
                </button>

                <button
                  type="button"
                  aria-label="Toggle wishlist"
                  onClick={() => onToggleWishlist(product.id)}
                  className={`flex h-11 w-11 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                    isWishlisted
                      ? 'border-[#B86B35] bg-[#B86B35]/10 text-[#B86B35]'
                      : 'border-[#E6E2DA] bg-white text-[#66615A] hover:text-[#1A1918]'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={() =>
                  onBuyNow(product, {
                    variant: activeVariant.label,
                    price: unitPrice,
                    quantity,
                  })
                }
                className="mt-2.5 w-full rounded-xl border border-[#1A1918] bg-transparent py-2.5 text-[13px] font-semibold text-[#1A1918] transition-colors hover:bg-[#1A1918] hover:text-[#FAF9F6] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                {t.buyNow}
              </button>

              <div className="mt-5 grid grid-cols-3 gap-2 border-t border-[#E6E2DA] pt-4 text-[11px] text-[#66615A]">
                <div className="flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 shrink-0 text-[#1E3A2F]" />
                  <span>{t.promiseFreeOver}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <RotateCcw className="h-3.5 w-3.5 shrink-0 text-[#1E3A2F]" />
                  <span>{t.promiseVeg}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#1E3A2F]" />
                  <span>{t.promiseHygienic}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10 border-t border-[#E6E2DA] pt-6">
            <div className="flex gap-6 border-b border-[#E6E2DA] text-[14px] font-medium">
              {(['specs', 'shipping', 'reviews'] as const).map((tabKey) => (
                <button
                  key={tabKey}
                  type="button"
                  onClick={() => setTab(tabKey)}
                  className={`pb-3 transition-colors cursor-pointer ${
                    tab === tabKey
                      ? 'border-b-2 border-[#1E3A2F] text-[#1E3A2F]'
                      : 'text-[#8B857B] hover:text-[#1A1918]'
                  }`}
                >
                  {tabKey === 'reviews'
                    ? `${t.tabReviews} (${product.reviewCount})`
                    : tabKey === 'specs'
                      ? t.tabSpecs
                      : t.tabShipping}
                </button>
              ))}
            </div>

            {tab === 'specs' && (
              <dl className="mt-5 grid gap-3 sm:grid-cols-2">
                {Object.entries(lp.specs).map(([k, v]) => (
                  <div
                    key={k}
                    className="flex flex-col rounded-xl border border-[#E6E2DA] bg-white px-4 py-3"
                  >
                    <dt className="text-[11px] font-medium uppercase tracking-wider text-[#8B857B]">
                      {k}
                    </dt>
                    <dd className="mt-0.5 text-[14px] font-medium text-[#1A1918]">{v}</dd>
                  </div>
                ))}
              </dl>
            )}

            {tab === 'shipping' && (
              <div className="mt-5 grid gap-4 sm:grid-cols-3 text-[13px] text-[#4F4B45]">
                <div className="rounded-xl border border-[#E6E2DA] bg-white p-4">
                  <p className="font-semibold text-[#1A1918]">{t.shipPanIndiaTitle}</p>
                  <p className="mt-1">{t.shipPanIndiaBody}</p>
                </div>
                <div className="rounded-xl border border-[#E6E2DA] bg-white p-4">
                  <p className="font-semibold text-[#1A1918]">{t.shipExpressTitle}</p>
                  <p className="mt-1">{t.shipExpressBody}</p>
                </div>
                <div className="rounded-xl border border-[#E6E2DA] bg-white p-4">
                  <p className="font-semibold text-[#1A1918]">{t.shipStorageTitle}</p>
                  <p className="mt-1">{t.shipStorageBody}</p>
                </div>
              </div>
            )}

            {tab === 'reviews' && (
              <div className="mt-5 grid gap-8 md:grid-cols-5">
                <div className="space-y-4 md:col-span-3">
                  {product.reviews.length === 0 ? (
                    <p className="text-[14px] text-[#66615A]">{t.noReviewsYet}</p>
                  ) : (
                    product.reviews.map((r) => (
                      <div key={r.id} className="rounded-2xl border border-[#E6E2DA] bg-white p-4">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((n) => (
                              <Star
                                key={n}
                                className={`h-3.5 w-3.5 ${
                                  n <= r.rating
                                    ? 'fill-[#B86B35] text-[#B86B35]'
                                    : 'text-[#DDD8CE]'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-[12px] text-[#8B857B]">
                            {formatDate(r.createdAt)}
                          </span>
                        </div>
                        <p className="mt-2 text-[14px] font-semibold text-[#1A1918]">{r.title}</p>
                        <p className="mt-1 text-[13px] leading-relaxed text-[#4F4B45]">
                          {r.comment}
                        </p>
                        <p className="mt-2 text-[12px] text-[#8B857B]">
                          {r.author} {r.verified && `· ${t.verifiedBuyer}`}
                        </p>
                      </div>
                    ))
                  )}
                </div>

                <form
                  onSubmit={handleReviewSubmit}
                  className="rounded-2xl border border-[#E6E2DA] bg-white p-4 md:col-span-2 h-fit"
                >
                  <h4 className="text-[14px] font-semibold text-[#1A1918]">{t.writeReview}</h4>
                  <div className="mt-3 flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRating(n)}
                        className="p-0.5 cursor-pointer"
                        aria-label={`Rate ${n} stars`}
                      >
                        <Star
                          className={`h-5 w-5 ${
                            n <= rating ? 'fill-[#B86B35] text-[#B86B35]' : 'text-[#DDD8CE]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder={t.yourName}
                    className="mt-3 w-full rounded-lg border border-[#E6E2DA] px-3 py-2 text-[13px] focus:border-[#1E3A2F] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={t.reviewHeadline}
                    className="mt-2.5 w-full rounded-lg border border-[#E6E2DA] px-3 py-2 text-[13px] focus:border-[#1E3A2F] focus:outline-none"
                  />
                  <textarea
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder={t.reviewPlaceholder}
                    className="mt-2.5 w-full rounded-lg border border-[#E6E2DA] px-3 py-2 text-[13px] focus:border-[#1E3A2F] focus:outline-none"
                  />
                  {reviewMsg && (
                    <p
                      className={`mt-2 text-[12px] ${
                        reviewMsg.type === 'ok' ? 'text-[#1E3A2F]' : 'text-red-700'
                      }`}
                    >
                      {reviewMsg.text}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="mt-3 w-full rounded-lg bg-[#1A1918] py-2 text-[13px] font-medium text-white hover:bg-[#1E3A2F] disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? t.posting : t.submitReview}
                  </button>
                </form>
              </div>
            )}
          </div>

          {relatedProducts.length > 0 && (
            <div className="mt-10 border-t border-[#E6E2DA] pt-6">
              <h3 className="font-editorial text-xl font-medium text-[#1A1918]">{t.moreFrom}</h3>
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
                {relatedProducts.slice(0, 3).map((rp) => {
                  const rlp = localizeProduct(rp);
                  return (
                    <button
                      key={rp.id}
                      type="button"
                      onClick={() => onSelectRelated(rp)}
                      className="group flex flex-col text-left cursor-pointer"
                    >
                      <div className="aspect-[4/5] w-full overflow-hidden rounded-xl border border-[#E6E2DA] bg-[#F3F1EC]">
                        <img
                          src={rp.image}
                          alt={rlp.name}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <p className="mt-2 truncate text-[13px] font-semibold text-[#1A1918]">
                        {rlp.name}
                      </p>
                      <p className="text-[12px] text-[#66615A]">
                        {rp.maxPrice && rp.maxPrice > rp.price
                          ? `${formatCurrency(rp.price)} – ${formatCurrency(rp.maxPrice)}`
                          : formatCurrency(rp.price)}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
