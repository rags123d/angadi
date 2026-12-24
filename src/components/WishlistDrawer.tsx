import { Heart, ShoppingBag, Trash2, X } from 'lucide-react';
import type { Product } from '../types';
import { formatCurrency } from '../api';
import { useI18n } from '../i18n';

interface WishlistDrawerProps {
  open: boolean;
  products: Product[];
  onClose: () => void;
  onRemove: (productId: string) => void;
  onMoveToCart: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
}

export function WishlistDrawer({
  open,
  products,
  onClose,
  onRemove,
  onMoveToCart,
  onOpenProduct,
}: WishlistDrawerProps) {
  const { t, localizeProduct } = useI18n();
  if (!open) return null;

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
            <Heart className="h-5 w-5 text-[#B86B35]" />
            <h2 className="font-editorial text-xl font-medium text-[#1A1918]">{t.savedItems}</h2>
            <span className="rounded-full bg-[#F3F1EC] px-2 py-0.5 text-[12px] font-medium text-[#66615A]">
              {products.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wishlist"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#66615A] hover:bg-[#F3F1EC] hover:text-[#1A1918] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {products.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F3F1EC] text-[#8B857B]">
                <Heart className="h-7 w-7" />
              </div>
              <p className="mt-4 font-editorial text-xl text-[#1A1918]">{t.nothingSaved}</p>
              <p className="mt-1 max-w-[240px] text-[13px] text-[#66615A]">{t.nothingSavedSub}</p>
            </div>
          ) : (
            <ul className="space-y-4">
              {products.map((product) => {
                const lp = localizeProduct(product);
                return (
                  <li
                    key={product.id}
                    className="flex gap-4 rounded-2xl border border-[#E6E2DA] bg-white p-3"
                  >
                    <img
                      src={product.image}
                      alt={lp.name}
                      onClick={() => {
                        onClose();
                        onOpenProduct(product);
                      }}
                      className="h-20 w-20 shrink-0 rounded-xl bg-[#F3F1EC] object-cover cursor-pointer"
                    />
                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p
                            onClick={() => {
                              onClose();
                              onOpenProduct(product);
                            }}
                            className="truncate text-[14px] font-semibold text-[#1A1918] cursor-pointer hover:text-[#1E3A2F]"
                          >
                            {lp.name}
                          </p>
                          <p className="text-[13px] font-medium text-[#66615A]">
                            {product.maxPrice && product.maxPrice > product.price
                              ? `${formatCurrency(product.price)} – ${formatCurrency(product.maxPrice)}`
                              : formatCurrency(product.price)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemove(product.id)}
                          aria-label="Remove saved item"
                          className="rounded-md p-1 text-[#8B857B] hover:bg-[#F3F1EC] hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        disabled={product.stock <= 0}
                        onClick={() => onMoveToCart(product)}
                        className="mt-2 flex items-center justify-center gap-1.5 rounded-lg bg-[#1E3A2F] py-1.5 text-[12px] font-semibold text-white hover:bg-[#152B22] disabled:bg-[#ACA598] cursor-pointer"
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        {product.stock <= 0 ? t.outOfStock : t.moveToCart}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
