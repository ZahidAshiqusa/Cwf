'use client';

import { useState } from 'react';
import { Copy, MessageCircle, Printer, Receipt, Send, Trash2, X } from 'lucide-react';
import { formatPKR } from '@/lib/commerce';
import type { Order, OrderStatus } from '@/lib/types';

interface OrdersAndReceiptsPanelProps {
  orders: Order[];
  token: string;
  whatsappRelayConfigured: boolean;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

const STATUSES: OrderStatus[] = ['Pending', 'Confirmed', 'Dispatched', 'Delivered', 'Cancelled'];

export function OrdersAndReceiptsPanel({
  orders,
  token,
  whatsappRelayConfigured,
  onRefresh,
  onNotify,
}: OrdersAndReceiptsPanelProps) {
  const [filterStatus, setFilterStatus] = useState<'All' | OrderStatus>('All');
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [sendingRelay, setSendingRelay] = useState(false);

  const visible = orders.filter((o) => filterStatus === 'All' || o.status === filterStatus);

  const handleStatusChange = async (orderId: string, status: OrderStatus) => {
    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ id: orderId, status }),
    });
    if (res.ok) {
      await onRefresh();
      onNotify(`Order status updated to ${status}.`);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    const res = await fetch(`/api/admin/orders?id=${encodeURIComponent(orderId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await onRefresh();
      onNotify('Order removed.');
    }
  };

  const handleCopyReceipt = async (order: Order) => {
    const lines = [
      `SBOutfit Hasilpur — HD Receipt`,
      `Order #: ${order.orderNumber}`,
      `Customer: ${order.customerName}`,
      `Phone: ${order.normalizedPhone}`,
      `Delivery: ${order.city}, ${order.address}`,
      ``,
      ...order.items.map(
        (i) => `${i.name} (${i.color}, ${i.size}) x${i.quantity} — ${formatPKR(i.price * i.quantity)}`
      ),
      ``,
      `Subtotal: ${formatPKR(order.subtotal)}`,
      order.discount > 0 ? `Discount: -${formatPKR(order.discount)}` : null,
      `Shipping: ${order.shippingFee === 0 ? 'Free' : formatPKR(order.shippingFee)}`,
      `Grand Total: ${formatPKR(order.total)} (${order.paymentMethod})`,
    ]
      .filter((x): x is string => x !== null)
      .join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      onNotify('Receipt copied to clipboard.');
    } catch {
      onNotify('Could not copy receipt.');
    }
  };

  const handleSendRelay = async (order: Order) => {
    setSendingRelay(true);
    try {
      const res = await fetch('/api/admin/whatsapp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ orderId: order.id }),
      });
      const data = (await res.json()) as { detail?: string; sent?: boolean };
      if (res.ok && data.sent) {
        onNotify(`WhatsApp update sent to ${order.normalizedPhone}.`);
        await onRefresh();
      } else {
        onNotify(data.detail || 'WhatsApp relay unavailable.');
      }
    } finally {
      setSendingRelay(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {(['All', ...STATUSES] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilterStatus(st)}
            className={`cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-medium ${
              filterStatus === st
                ? 'border-[#141414] bg-[#141414] text-[#F6F1EA]'
                : 'border-[#141414]/15 bg-white text-[#6B655E] hover:text-[#141414]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#141414]/10 bg-white">
        <table className="w-full min-w-[780px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#141414]/10 text-xs font-medium text-[#6B655E]">
              <th className="px-4 py-3.5">Order</th>
              <th className="px-4 py-3.5">Customer &amp; WhatsApp</th>
              <th className="px-4 py-3.5">City</th>
              <th className="px-4 py-3.5 text-right">Total (PKR)</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5 text-right">Receipt &amp; Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#141414]/8">
            {visible.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-sm text-[#6B655E]">
                  No orders in this status.
                </td>
              </tr>
            ) : (
              visible.map((o) => (
                <tr key={o.id} className="hover:bg-[#F9F8F5]">
                  <td className="px-4 py-3">
                    <p className="font-mono font-semibold text-[#141414]">{o.orderNumber}</p>
                    <p className="text-xs text-[#6B655E]">
                      {o.items.length} {o.items.length === 1 ? 'item' : 'items'} · {o.paymentMethod}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#141414]">{o.customerName}</p>
                    <p className="font-mono text-xs text-[#6B655E]">{o.normalizedPhone}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#6B655E]">{o.city}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums text-[#141414]">
                    {formatPKR(o.total)}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={`Order status for ${o.orderNumber}`}
                      value={o.status}
                      onChange={(e) => void handleStatusChange(o.id, e.target.value as OrderStatus)}
                      className="cursor-pointer rounded-lg border border-[#141414]/15 bg-[#FAFAFA] px-2.5 py-1.5 text-xs font-medium text-[#141414] outline-none"
                    >
                      {STATUSES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setReceiptOrder(o)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#141414]/15 px-2.5 py-1.5 text-xs font-medium text-[#141414] hover:bg-[#EAE0D5]/60"
                      >
                        <Receipt className="h-3.5 w-3.5" />
                        <span>Receipt</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete order ${o.orderNumber}`}
                        onClick={() => void handleDeleteOrder(o.id)}
                        className="cursor-pointer rounded-lg p-1.5 text-[#6B655E] hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* HD Printable / Copyable Receipt Modal */}
      {receiptOrder && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setReceiptOrder(null)} className="fixed inset-0 bg-[#141414]/45 backdrop-blur-xs" />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-[#141414]/10 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#141414]/10 pb-4">
              <div>
                <p className="font-serif text-xl font-semibold text-[#141414]">SBOutfit Hasilpur</p>
                <p className="text-xs text-[#6B655E]">
                  Receipt {receiptOrder.orderNumber} · {new Date(receiptOrder.createdAt).toLocaleDateString('en-PK')}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close receipt"
                onClick={() => setReceiptOrder(null)}
                className="cursor-pointer rounded-lg p-1.5 hover:bg-[#F4F3EF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-1 text-xs text-[#6B655E]">
              <p className="font-semibold text-[#141414]">{receiptOrder.customerName}</p>
              <p className="font-mono">{receiptOrder.normalizedPhone}</p>
              <p>
                {receiptOrder.address}, {receiptOrder.city}
              </p>
            </div>

            <div className="mt-4 divide-y divide-[#141414]/8 border-y border-[#141414]/10 py-2 text-xs">
              {receiptOrder.items.map((item, idx) => (
                <div key={`${item.productId}-${idx}`} className="flex justify-between py-2">
                  <div>
                    <p className="font-medium text-[#141414]">{item.name}</p>
                    <p className="text-[#6B655E]">
                      {item.color} · {item.size} × {item.quantity}
                    </p>
                  </div>
                  <span className="font-semibold tabular-nums text-[#141414]">
                    {formatPKR(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-1.5 text-xs">
              <div className="flex justify-between text-[#6B655E]">
                <span>Subtotal</span>
                <span className="tabular-nums text-[#141414]">{formatPKR(receiptOrder.subtotal)}</span>
              </div>
              {receiptOrder.discount > 0 && (
                <div className="flex justify-between text-[#B87333]">
                  <span>Discount {receiptOrder.couponCode ? `(${receiptOrder.couponCode})` : ''}</span>
                  <span className="tabular-nums">-{formatPKR(receiptOrder.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#6B655E]">
                <span>Delivery</span>
                <span className="tabular-nums text-[#141414]">
                  {receiptOrder.shippingFee === 0 ? 'Free' : formatPKR(receiptOrder.shippingFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#141414]/10 pt-2 text-sm font-semibold text-[#141414]">
                <span>Grand Total</span>
                <span className="tabular-nums">{formatPKR(receiptOrder.total)}</span>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void handleCopyReceipt(receiptOrder)}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#141414]/15 px-3 py-2.5 text-xs font-medium text-[#141414]"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#141414]/15 px-3 py-2.5 text-xs font-medium text-[#141414]"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print</span>
              </button>
              <a
                href={`https://wa.me/${receiptOrder.normalizedPhone}?text=${encodeURIComponent(
                  `Assalam-o-Alaikum ${receiptOrder.customerName}, your SBOutfit Hasilpur order ${receiptOrder.orderNumber} (${formatPKR(receiptOrder.total)}) status is now: ${receiptOrder.status}.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-[#141414] px-4 py-2.5 text-xs font-semibold text-[#F6F1EA]"
              >
                <MessageCircle className="h-4 w-4 text-[#D99B62]" />
                <span>Send Update via WhatsApp</span>
              </a>
              {whatsappRelayConfigured && (
                <button
                  type="button"
                  disabled={sendingRelay}
                  onClick={() => void handleSendRelay(receiptOrder)}
                  className="col-span-2 inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#B87333]/40 bg-[#F6F1EA] px-4 py-2.5 text-xs font-semibold text-[#141414] disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5 text-[#B87333]" />
                  <span>{sendingRelay ? 'Sending...' : 'Push via Railway Relay'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
