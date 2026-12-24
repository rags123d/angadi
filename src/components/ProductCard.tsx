import { Heart, Plus, Star } from 'lucide-react';
import type { Product } from '../types';
import { formatCurrency } from '../api';
import { useI18n } from '../i18n';

interface ProductCardProps {
  product: Product;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onQuickAdd: (product: Product) => void;
  onOpen: (product: Product) => void;
}

export function ProductCard({
  product,
  isWishlisted,
  onToggleWishlist,
  onQuickAdd,
  onOpen,
}: ProductCardProps) {
  const { t, localizeProduct, localizeVariant, localizeCategory, localizeBadge } = useI18n();
  const lp = localizeProduct(product);
  const outOfStock = product.stock <= 0;
  const hasRange = Boolean(product.maxPrice && product.maxPrice > product.price);
  const badgeText = localizeBadge(product.badge);

  return (
    <article className="group flex flex-col">
      <div
        onClick={() => onOpen(product)}
        className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-[#F3F1EC] border border-[#E6E2DA]/70 cursor-pointer"
      >
        <img
          src={product.image}
          alt={lp.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />

        {badgeText && !outOfStock && (
          <span
            className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide ${
              product.badge === 'Value Pack'
                ? 'bg-[#B86B35] text-white'
                : product.badge === 'Bestseller'
                  ? 'bg-[#1E3A2F] text-[#FAF9F6]'
                  : 'bg-white/92 text-[#1A1918] backdrop-blur-sm shadow-xs'
            }`}
          >
            {badgeText}
          </span>
        )}
        {outOfStock && (
          <span className="absolute left-3 top-3 rounded-full bg-[#1A1918]/80 px-2.5 py-1 text-[11px] font-semibold text-white">
            {t.outOfStock}
          </span>
        )}

        <button
          type="button"
          aria-label={isWishlisted ? t.removedWishlist : t.savedWishlist}
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product.id);
          }}
          className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-sm transition-all cursor-pointer ${
            isWishlisted
              ? 'bg-white text-[#B86B35] shadow-sm'
              : 'bg-white/85 text-[#66615A] hover:bg-white hover:text-[#1A1918]'
          }`}
        >
          <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>

        <button
          type="button"
          disabled={outOfStock}
          onClick={(e) => {
            e.stopPropagation();
            if (product.variants.length > 1) onOpen(product);
            else onQuickAdd(product);
          }}
          className="absolute bottom-3 left-3 right-3 flex items-center justify-center gap-1.5 rounded-xl bg-[#1A1918]/92 py-2.5 text-[13px] font-medium text-[#FAF9F6] opacity-100 sm:opacity-0 sm:translate-y-2 backdrop-blur-sm transition-all duration-200 hover:bg-[#1E3A2F] sm:group-hover:opacity-100 sm:group-hover:translate-y-0 disabled:cursor-not-allowed disabled:bg-[#8B857B]/70 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          {outOfStock ? t.soldOut : product.variants.length > 1 ? t.selectWeight : t.addToCart}
        </button>
      </div>

      <div className="mt-3.5 flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#8B857B]">
              {product.brand ? `${product.brand} · ` : ''}
              {localizeCategory(product.category)}
            </p>
            <h3
              onClick={() => onOpen(product)}
              className="mt-0.5 truncate text-[15px] font-semibold text-[#1A1918] transition-colors hover:text-[#1E3A2F] cursor-pointer"
            >
              {lp.name}
            </h3>
          </div>
          <div className="shrink-0 text-right">
            <span className="text-[15px] font-semibold text-[#1A1918]">
              {hasRange
                ? `${formatCurrency(product.price)} – ${formatCurrency(product.maxPrice!)}`
                : formatCurrency(product.price)}
            </span>
          </div>
        </div>

        <p className="mt-1 line-clamp-2 text-[13px] text-[#66615A]">{lp.tagline}</p>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 text-[12px] text-[#66615A]">
            <Star className="h-3.5 w-3.5 fill-[#B86B35] text-[#B86B35]" />
            <span className="font-medium text-[#1A1918]">{product.rating.toFixed(1)}</span>
            <span>({product.reviewCount})</span>
          </div>

          <div className="flex flex-wrap gap-1">
            {product.variants.map((v) => (
              <span
                key={v.label}
                className="rounded-md bg-[#F3F1EC] px-2 py-0.5 text-[10px] font-medium text-[#4F4B45]"
              >
                {localizeVariant(v.label)}
              </span>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
