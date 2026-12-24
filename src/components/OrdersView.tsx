import { useEffect, useState } from 'react';
import { Check, Package, Search, XCircle } from 'lucide-react';
import type { Order, OrderStatus, User } from '../types';
import { api, formatCurrency, formatDate } from '../api';
import { useI18n } from '../i18n';

const TIMELINE_STEPS: OrderStatus[] = ['Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered'];

const STATUS_BADGE: Record<OrderStatus, string> = {
  Placed: 'bg-[#F3F1EC] text-[#4F4B45]',
  Confirmed: 'bg-[#1E3A2F]/10 text-[#1E3A2F]',
  Packed: 'bg-amber-50 text-amber-800',
  Shipped: 'bg-blue-50 text-blue-800',
  Delivered: 'bg-emerald-50 text-emerald-800',
  Cancelled: 'bg-red-50 text-red-700',
};

interface OrdersViewProps {
  user: User | null;
  recentOrder?: Order | null;
  onOpenAuth: () => void;
  onOrderCancelled: (order: Order) => void;
}

export function OrdersView({ user, recentOrder, onOpenAuth, onOrderCancelled }: OrdersViewProps) {
  const { t, localizeStatus, localizeVariant } = useI18n();
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [loadingMine, setLoadingMine] = useState(false);

  const [lookupId, setLookupId] = useState(recentOrder?.id || '');
  const [lookupEmail, setLookupEmail] = useState(recentOrder?.customerEmail || '');
  const [lookedUpOrder, setLookedUpOrder] = useState<Order | null>(recentOrder || null);
  const [lookupError, setLookupError] = useState('');
  const [lookingUp, setLookingUp] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setMyOrders([]);
      return;
    }
    setLoadingMine(true);
    api
      .getMyOrders()
      .then((res) => setMyOrders(res.orders))
      .catch(() => {})
      .finally(() => setLoadingMine(false));
  }, [user]);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setLookupError('');
    setLookingUp(true);
    try {
      const res = await api.lookupOrder(lookupId, lookupEmail);
      setLookedUpOrder(res.order);
    } catch (err) {
      setLookedUpOrder(null);
      setLookupError(err instanceof Error ? err.message : 'Order not found.');
    } finally {
      setLookingUp(false);
    }
  }

  async function handleCancel(order: Order) {
    setCancellingId(order.id);
    try {
      const res = await api.cancelOrder(order.id, order.customerEmail);
      setMyOrders((prev) => prev.map((o) => (o.id === order.id ? res.order : o)));
      if (lookedUpOrder?.id === order.id) setLookedUpOrder(res.order);
      onOrderCancelled(res.order);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not cancel order.');
    } finally {
      setCancellingId(null);
    }
  }

  function renderOrderCard(order: Order) {
    const activeIdx = TIMELINE_STEPS.indexOf(order.status);
    const isCancelled = order.status === 'Cancelled';
    const canCancel = ['Placed', 'Confirmed'].includes(order.status);

    return (
      <article key={order.id} className="rounded-3xl border border-[#E6E2DA] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E6E2DA] pb-4">
          <div className="flex flex-wrap gap-6 text-[13px]">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#8B857B]">
                {t.orderId}
              </p>
              <p className="mt-0.5 font-semibold text-[#1A1918]">{order.id}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#8B857B]">
                {t.date}
              </p>
              <p className="mt-0.5 font-medium text-[#1A1918]">{formatDate(order.createdAt)}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#8B857B]">
                {t.total}
              </p>
              <p className="mt-0.5 font-semibold text-[#1A1918]">{formatCurrency(order.total)}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#8B857B]">
                {t.estDelivery}
              </p>
              <p className="mt-0.5 font-medium text-[#1A1918]">
                {isCancelled ? '—' : formatDate(order.estimatedDelivery)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`rounded-full px-3 py-1 text-[12px] font-semibold ${STATUS_BADGE[order.status]}`}
            >
              {localizeStatus(order.status)}
            </span>
            {canCancel && (
              <button
                type="button"
                disabled={cancellingId === order.id}
                onClick={() => handleCancel(order)}
                className="flex items-center gap-1 rounded-full border border-red-200 px-3 py-1 text-[12px] font-medium text-red-700 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
              >
                <XCircle className="h-3.5 w-3.5" />
                {cancellingId === order.id ? t.cancelling : t.cancel}
              </button>
            )}
          </div>
        </div>

        {!isCancelled && (
          <div className="mt-5">
            <div className="grid grid-cols-5 gap-1 sm:gap-2">
              {TIMELINE_STEPS.map((st, idx) => {
                const done = idx <= activeIdx;
                return (
                  <div key={st} className="flex flex-col items-center">
                    <div className="flex w-full items-center">
                      <div
                        className={`h-0.5 flex-1 ${
                          idx === 0 ? 'invisible' : idx <= activeIdx ? 'bg-[#1E3A2F]' : 'bg-[#E6E2DA]'
                        }`}
                      />
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] ${
                          done
                            ? 'bg-[#1E3A2F] text-white'
                            : 'border border-[#D8D3C9] bg-[#FAF9F6] text-[#8B857B]'
                        }`}
                      >
                        {done ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                      </span>
                      <div
                        className={`h-0.5 flex-1 ${
                          idx === TIMELINE_STEPS.length - 1
                            ? 'invisible'
                            : idx < activeIdx
                              ? 'bg-[#1E3A2F]'
                              : 'bg-[#E6E2DA]'
                        }`}
                      />
                    </div>
                    <span
                      className={`mt-1.5 text-center text-[10px] sm:text-[11px] font-medium ${
                        done ? 'text-[#1E3A2F]' : 'text-[#8B857B]'
                      }`}
                    >
                      {localizeStatus(st)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <ul className="mt-5 space-y-2.5">
          {order.items.map((item, idx) => (
            <li
              key={`${item.productId}-${idx}`}
              className="flex items-center gap-3 rounded-2xl bg-[#FAF9F6] p-2.5"
            >
              <img
                src={item.image}
                alt={item.name}
                className="h-14 w-14 rounded-xl bg-[#F3F1EC] object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-[#1A1918]">{item.name}</p>
                <p className="text-[12px] text-[#66615A]">
                  {t.qty} {item.quantity}
                  {item.variant ? ` · ${localizeVariant(item.variant)}` : ''}
                </p>
              </div>
              <span className="pr-2 text-[13px] font-semibold text-[#1A1918]">
                {formatCurrency(item.price * item.quantity)}
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#66615A]">
          <span>
            {t.shipTo}: {order.shippingAddress.city}, {order.shippingAddress.state},{' '}
            {order.shippingAddress.country}
          </span>
          <span>{order.paymentSummary}</span>
        </div>
      </article>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-[#E6E2DA] pb-6">
        <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#1A1918]">
          {t.ordersTitle}
        </h1>
        <p className="mt-1 text-[14px] text-[#66615A]">{t.ordersSub}</p>
      </div>

      <section className="mt-8 rounded-3xl border border-[#E6E2DA] bg-white p-6">
        <h2 className="flex items-center gap-2 text-[16px] font-semibold text-[#1A1918]">
          <Search className="h-4 w-4 text-[#1E3A2F]" />
          {t.trackAnOrder}
        </h2>
        <p className="mt-1 text-[12px] text-[#66615A]">
          {t.trySampleOrder} <strong>AG-2026-1001</strong> {t.withWord}{' '}
          <strong>demo@angadi.in</strong>
        </p>
        <form onSubmit={handleLookup} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            required
            value={lookupId}
            onChange={(e) => setLookupId(e.target.value.toUpperCase())}
            placeholder="Order ID (e.g. DF-2026-1001)"
            className="flex-1 rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[14px] focus:border-[#1E3A2F] focus:bg-white focus:outline-none"
          />
          <input
            type="email"
            required
            value={lookupEmail}
            onChange={(e) => setLookupEmail(e.target.value)}
            placeholder="Email used at checkout"
            className="flex-1 rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-2.5 text-[14px] focus:border-[#1E3A2F] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={lookingUp}
            className="rounded-xl bg-[#1E3A2F] px-6 py-2.5 text-[14px] font-semibold text-white hover:bg-[#152B22] disabled:opacity-50 cursor-pointer"
          >
            {lookingUp ? t.finding : t.track}
          </button>
        </form>
        {lookupError && <p className="mt-3 text-[13px] text-red-700">{lookupError}</p>}
      </section>

      {lookedUpOrder && (
        <div className="mt-6">
          <p className="mb-3 text-[12px] font-semibold uppercase tracking-wider text-[#8B857B]">
            {t.trackedOrder}
          </p>
          {renderOrderCard(lookedUpOrder)}
        </div>
      )}

      <section className="mt-10">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-editorial text-2xl font-medium text-[#1A1918]">
            {t.yourOrderHistory}
          </h2>
          {!user && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="rounded-full border border-[#1E3A2F] px-4 py-1.5 text-[13px] font-semibold text-[#1E3A2F] hover:bg-[#1E3A2F] hover:text-white cursor-pointer"
            >
              {t.signIn}
            </button>
          )}
        </div>

        {!user ? (
          <div className="rounded-3xl border border-dashed border-[#D6D1C7] bg-white/60 px-6 py-12 text-center">
            <Package className="mx-auto h-8 w-8 text-[#8B857B]" />
            <p className="mt-3 text-[15px] font-medium text-[#1A1918]">{t.signInOrdersPrompt}</p>
            <p className="mt-1 text-[13px] text-[#66615A]">{t.signInOrdersSub}</p>
          </div>
        ) : loadingMine ? (
          <p className="py-8 text-center text-[14px] text-[#66615A]">...</p>
        ) : myOrders.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#D6D1C7] bg-white/60 px-6 py-12 text-center text-[14px] text-[#66615A]">
            {t.noOrdersYet}
          </div>
        ) : (
          <div className="space-y-5">{myOrders.map((o) => renderOrderCard(o))}</div>
        )}
      </section>
    </div>
  );
}
