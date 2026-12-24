import { CheckCircle2, Package, Printer, ShoppingBag } from 'lucide-react';
import type { Order } from '../types';
import { formatCurrency, formatDate } from '../api';
import { useI18n } from '../i18n';

interface OrderConfirmationViewProps {
  order: Order;
  onTrackOrder: () => void;
  onContinueShopping: () => void;
}

export function OrderConfirmationView({
  order,
  onTrackOrder,
  onContinueShopping,
}: OrderConfirmationViewProps) {
  const { t, localizeVariant } = useI18n();
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="rounded-3xl border border-[#E6E2DA] bg-white p-6 sm:p-10 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#1E3A2F]/10 text-[#1E3A2F]">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <p className="mt-4 text-[12px] font-semibold uppercase tracking-widest text-[#1E3A2F]">
            {t.orderConfirmed}
          </p>
          <h1 className="font-editorial mt-1 text-3xl sm:text-4xl font-medium text-[#1A1918]">
            {t.thankYou}, {order.shippingAddress.fullName.split(' ')[0]}!
          </h1>
          <p className="mt-2 max-w-md text-[14px] text-[#66615A]">
            Your Tamboolam order <strong className="text-[#1A1918]">{order.id}</strong> is confirmed
            for <strong className="text-[#1A1918]">{order.customerEmail}</strong>.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 rounded-2xl bg-[#FAF9F6] p-5 text-[13px] sm:grid-cols-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#8B857B]">
              {t.orderId}
            </p>
            <p className="mt-1 font-semibold text-[#1A1918]">{order.id}</p>
          </div>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#8B857B]">{t.date}</p>
            <p className="mt-1 font-semibold text-[#1A1918]">{formatDate(order.createdAt)}</p>
          </div>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#8B857B]">
              {t.estDelivery}
            </p>
            <p className="mt-1 font-semibold text-[#1E3A2F]">
              {formatDate(order.estimatedDelivery)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#8B857B]">
              {t.payment}
            </p>
            <p className="mt-1 truncate font-semibold text-[#1A1918]">{order.paymentSummary}</p>
          </div>
        </div>

        <div className="mt-6">
          <h2 className="text-[13px] font-semibold uppercase tracking-wider text-[#8B857B]">
            {t.itemsOrdered}
          </h2>
          <ul className="mt-3 divide-y divide-[#E6E2DA] rounded-2xl border border-[#E6E2DA] px-4">
            {order.items.map((item, idx) => (
              <li key={`${item.productId}-${idx}`} className="flex items-center gap-4 py-3.5">
                <img
                  src={item.image}
                  alt={item.name}
                  className="h-16 w-16 rounded-xl bg-[#F3F1EC] object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold text-[#1A1918]">{item.name}</p>
                  <p className="text-[12px] text-[#66615A]">
                    {t.qty} {item.quantity}
                    {item.variant ? ` · ${localizeVariant(item.variant)}` : ''}
                  </p>
                </div>
                <span className="text-[14px] font-semibold text-[#1A1918]">
                  {formatCurrency(item.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 grid gap-6 border-t border-[#E6E2DA] pt-6 sm:grid-cols-2">
          <div className="text-[13px]">
            <p className="font-semibold text-[#1A1918]">Shipping Address</p>
            <p className="mt-1.5 leading-relaxed text-[#4F4B45]">
              {order.shippingAddress.fullName}
              <br />
              {order.shippingAddress.street}
              <br />
              {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
              {order.shippingAddress.postalCode}
              <br />
              {order.shippingAddress.country}
              <br />
              {order.shippingAddress.phone}
            </p>
          </div>
          <dl className="space-y-1.5 text-[13px]">
            <div className="flex justify-between text-[#66615A]">
              <dt>{t.subtotal}</dt>
              <dd className="text-[#1A1918]">{formatCurrency(order.subtotal)}</dd>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-[#1E3A2F]">
                <dt>{t.discount} ({order.promoCode})</dt>
                <dd>-{formatCurrency(order.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between text-[#66615A]">
              <dt>{t.estimatedShipping}</dt>
              <dd className="text-[#1A1918]">
                {order.shippingFee === 0 ? t.free : formatCurrency(order.shippingFee)}
              </dd>
            </div>
            <div className="flex justify-between text-[#66615A]">
              <dt>{t.gst}</dt>
              <dd className="text-[#1A1918]">{formatCurrency(order.tax)}</dd>
            </div>
            <div className="flex justify-between border-t border-[#E6E2DA] pt-2.5 text-[16px] font-semibold text-[#1A1918]">
              <dt>{t.totalPaid}</dt>
              <dd>{formatCurrency(order.total)}</dd>
            </div>
          </dl>
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row no-print">
          <button
            type="button"
            onClick={onTrackOrder}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#1E3A2F] py-3 text-[14px] font-semibold text-white hover:bg-[#152B22] cursor-pointer"
          >
            <Package className="h-4 w-4" />
            {t.trackOrder}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#E6E2DA] px-5 py-3 text-[14px] font-medium text-[#1A1918] hover:border-[#1A1918] cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            {t.printReceipt}
          </button>
          <button
            type="button"
            onClick={onContinueShopping}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#1A1918] py-3 text-[14px] font-semibold text-[#1A1918] hover:bg-[#1A1918] hover:text-white cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4" />
            {t.continueShopping}
          </button>
        </div>
      </div>
    </div>
  );
}
