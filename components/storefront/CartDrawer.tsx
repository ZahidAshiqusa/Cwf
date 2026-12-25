'use client';

import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CheckCircle2,
  Copy,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  buildCartWhatsAppUrl,
  calculateCartTotals,
  calculatePublicCouponDiscount,
  formatCouponScopeLabel,
  formatPKR,
  isValidPakistanPhone,
} from '@/lib/commerce';
import type { CartItem, Order, PublicCoupon, SiteSettings } from '@/lib/types';
import { ProductVisual } from './ProductVisual';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  settings: SiteSettings;
  availableCoupons?: PublicCoupon[];
  checkoutMode: boolean;
  onCheckoutModeChange: (value: boolean) => void;
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
}

function formatCouponShortLabel(coupon: PublicCoupon): string {
  const value =
    coupon.discountType === 'percentage'
      ? `${coupon.discountValue}% OFF`
      : `${formatPKR(coupon.discountValue)} OFF`;
  if (coupon.scope === 'categories' && coupon.applicableCategories?.length) {
    return `${value} · ${coupon.applicableCategories[0].toUpperCase()}`;
  }
  if (coupon.scope === 'products') {
    return `${value} · SELECT ITEMS`;
  }
  return value;
}

export function CartDrawer({
  open,
  items,
  settings,
  availableCoupons = [],
  checkoutMode,
  onCheckoutModeChange,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<PublicCoupon | null>(null);
  const [couponError, setCouponError] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Hasilpur');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // WhatsApp OTP verification state
  const [otpSending, setOtpSending] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCodeInput, setOtpCodeInput] = useState('');
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpVerifiedToken, setOtpVerifiedToken] = useState('');
  const [otpVerifiedPhone, setOtpVerifiedPhone] = useState('');
  const [otpMessage, setOtpMessage] = useState('');
  const [otpError, setOtpError] = useState('');

  const [confirmedOrder, setConfirmedOrder] = useState<{
    order: Order;
    whatsappUrl: string;
  } | null>(null);
  const [copiedReceipt, setCopiedReceipt] = useState(false);

  const couponEval = useMemo(() => {
    if (!appliedCoupon) return null;
    return calculatePublicCouponDiscount(appliedCoupon, items);
  }, [appliedCoupon, items]);

  const effectiveDiscount = couponEval?.valid ? couponEval.discountAmount : 0;
  const activeCouponCode = couponEval?.valid && appliedCoupon ? appliedCoupon.code : undefined;

  const totals = calculateCartTotals({
    items,
    discountAmount: effectiveDiscount,
    freeDeliveryThresholdPKR: settings.freeDeliveryThresholdPKR,
    standardDeliveryFeePKR: settings.standardDeliveryFeePKR,
    city,
  });

  const isPhoneOtpVerified = Boolean(otpVerifiedToken && otpVerifiedPhone === phone.replace(/\D/g, ''));

  const handleSendOtp = async () => {
    setOtpError('');
    setOtpMessage('');
    if (!isValidPakistanPhone(phone)) {
      setOtpError('Enter a valid Pakistani mobile number (03XX-XXXXXXX) first.');
      return;
    }
    setOtpSending(true);
    try {
      const res = await fetch('/api/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      const data = (await res.json()) as {
        sent?: boolean;
        configured?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setOtpError(data.error || 'Could not send OTP right now.');
        return;
      }
      if (data.sent) {
        setOtpSent(true);
        setOtpMessage(data.message || 'Verification code sent to your WhatsApp.');
      } else {
        setOtpSent(false);
        setOtpMessage(
          data.message || 'WhatsApp relay is offline. You can still place your COD order.'
        );
      }
    } catch {
      setOtpError('Network error while requesting WhatsApp OTP.');
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyOtp = async () => {
    setOtpError('');
    setOtpMessage('');
    if (otpCodeInput.replace(/\D/g, '').length !== 6) {
      setOtpError('Enter the 6-digit code received on WhatsApp.');
      return;
    }
    setOtpVerifying(true);
    try {
      const res = await fetch('/api/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code: otpCodeInput }),
      });
      const data = (await res.json()) as {
        verified?: boolean;
        otpToken?: string;
        error?: string;
        message?: string;
      };
      if (!res.ok || !data.verified || !data.otpToken) {
        setOtpError(data.error || 'Invalid verification code.');
        return;
      }
      setOtpVerifiedToken(data.otpToken);
      setOtpVerifiedPhone(phone.replace(/\D/g, ''));
      setOtpMessage(data.message || 'WhatsApp number verified.');
    } catch {
      setOtpError('Network error while verifying OTP.');
    } finally {
      setOtpVerifying(false);
    }
  };

  const applyCouponCode = async (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) {
      setCouponError('Please enter a coupon code.');
      return;
    }
    setCouponInput(code);
    setCouponLoading(true);
    setCouponError('');
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        }),
      });
      const data = (await res.json()) as {
        valid: boolean;
        reason?: string;
        discountAmount: number;
        coupon?: PublicCoupon;
      };
      if (res.ok && data.valid && data.coupon) {
        setAppliedCoupon(data.coupon);
        setCouponError('');
      } else {
        setAppliedCoupon(null);
        setCouponError(data.reason || 'Invalid coupon code.');
      }
    } catch {
      setCouponError('Could not verify coupon right now.');
    } finally {
      setCouponLoading(false);
    }
  };

  const handleApplyCouponSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await applyCouponCode(couponInput);
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponError('');
  };

  const handleSubmitOrder = async (paymentMethod: 'COD' | 'WhatsApp') => {
    setFormError('');
    if (customerName.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!isValidPakistanPhone(phone)) {
      setFormError('Enter a valid Pakistani mobile number (03XX-XXXXXXX).');
      return;
    }
    if (address.trim().length < 5) {
      setFormError('Please enter your complete delivery address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          phone,
          city,
          address,
          notes,
          couponCode: activeCouponCode,
          paymentMethod,
          otpToken: isPhoneOtpVerified ? otpVerifiedToken : undefined,
          items: items.map((i) => ({
            productId: i.productId,
            size: i.size,
            quantity: i.quantity,
          })),
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        order?: Order;
        whatsappUrl?: string;
      };
      if (!res.ok || !data.order || !data.whatsappUrl) {
        setFormError(data.error || 'Could not place your order.');
        return;
      }
      setConfirmedOrder({ order: data.order, whatsappUrl: data.whatsappUrl });
      onClearCart();
      setAppliedCoupon(null);
      setCouponInput('');
      setCouponError('');
      setOtpSent(false);
      setOtpCodeInput('');
      setOtpVerifiedToken('');
      setOtpVerifiedPhone('');
      setOtpMessage('');
      setOtpError('');
      onCheckoutModeChange(false);
    } catch {
      setFormError('Network error while placing order.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyReceipt = async () => {
    if (!confirmedOrder) return;
    const o = confirmedOrder.order;
    const text = [
      `SBOutfit Hasilpur — Receipt ${o.orderNumber}`,
      `Customer: ${o.customerName} (${o.normalizedPhone})`,
      `City: ${o.city}`,
      `Address: ${o.address}`,
      ...o.items.map((i) => `- ${i.name} (${i.size}) x${i.quantity}: ${formatPKR(i.price * i.quantity)}`),
      o.discount > 0 ? `Discount (${o.couponCode ?? 'COUPON'}): -${formatPKR(o.discount)}` : null,
      `Total: ${formatPKR(o.total)} (${o.paymentMethod})`,
    ]
      .filter((line): line is string => line !== null)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedReceipt(true);
      setTimeout(() => setCopiedReceipt(false), 1800);
    } catch {
      setCopiedReceipt(false);
    }
  };

  const directBagWhatsAppUrl = buildCartWhatsAppUrl({
    businessPhone: settings.whatsappNumber,
    items: items.map((i) => ({
      name: i.name,
      size: i.size,
      color: i.colorName,
      quantity: i.quantity,
      price: i.price,
    })),
    subtotal: totals.subtotal,
    discount: totals.discount,
    couponCode: activeCouponCode,
    shippingFee: totals.shippingFee,
    total: totals.total,
  });

  const renderCouponBox = (inputId: string) => (
    <div className="space-y-2.5 rounded-2xl border border-[#D6E1DB] bg-[#F4F8F6] p-3.5">
      <form onSubmit={handleApplyCouponSubmit} className="space-y-2">
        <label
          htmlFor={inputId}
          className="flex items-center justify-between gap-2 text-[10px] font-semibold tracking-[0.16em] text-[#0B3D2E] uppercase"
        >
          <span className="inline-flex items-center gap-1.5">
            <Tag className="h-3.5 w-3.5 text-[#9E1B28]" strokeWidth={1.9} />
            <span>Coupon / Promo Code</span>
          </span>
          {appliedCoupon && (
            <button
              type="button"
              onClick={handleRemoveCoupon}
              className="cursor-pointer text-[10px] font-semibold text-[#9E1B28] underline underline-offset-2 hover:text-[#0B3D2E]"
            >
              Remove
            </button>
          )}
        </label>

        {appliedCoupon && couponEval?.valid ? (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#0B3D2E]/30 bg-white px-3 py-2.5">
            <div className="min-w-0">
              <p className="font-mono text-xs font-semibold tracking-wider text-[#0B3D2E]">
                {appliedCoupon.code} · {formatCouponShortLabel(appliedCoupon)}
              </p>
              <p className="truncate text-[10px] text-[#4B5D55]">
                Saving <strong className="text-[#9E1B28]">{formatPKR(couponEval.discountAmount)}</strong> on {formatCouponScopeLabel(appliedCoupon).toLowerCase()}
              </p>
            </div>
            <button
              type="button"
              aria-label={`Remove coupon ${appliedCoupon.code}`}
              onClick={handleRemoveCoupon}
              className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#D6E1DB] text-[#0B3D2E] hover:border-[#9E1B28] hover:bg-[#9E1B28] hover:text-white"
            >
              <X className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <input
              id={inputId}
              type="text"
              value={couponInput}
              onChange={(e) => {
                setCouponInput(e.target.value.toUpperCase());
                if (couponError) setCouponError('');
              }}
              placeholder="ENTER CODE"
              className="min-w-0 flex-1 rounded-full border border-[#D6E1DB] bg-white px-4 py-2 font-mono text-xs uppercase tracking-wider text-[#0D1F18] placeholder:text-[#4B5D55]/55 outline-none focus:border-[#0B3D2E]"
            />
            <button
              type="submit"
              disabled={couponLoading}
              className="shrink-0 cursor-pointer rounded-full bg-[#0B3D2E] px-5 py-2 text-[11px] font-semibold tracking-[0.1em] text-white uppercase transition-colors hover:bg-[#9E1B28] disabled:opacity-50"
            >
              {couponLoading ? '...' : 'Apply'}
            </button>
          </div>
        )}
      </form>

      {appliedCoupon && couponEval && !couponEval.valid && (
        <p className="rounded-xl border border-[#9E1B28]/25 bg-[#FBF0F1] px-3 py-1.5 text-[10px] font-medium text-[#9E1B28]">
          {appliedCoupon.code} paused: {couponEval.reason}
        </p>
      )}

      {couponError && (
        <p className="text-[10px] font-semibold text-[#9E1B28]">{couponError}</p>
      )}

      {availableCoupons.length > 0 && !activeCouponCode && (
        <div className="space-y-1.5 pt-0.5">
          <p className="text-[9px] font-semibold tracking-[0.18em] text-[#4B5D55] uppercase">
            Available Offers — Tap to Apply
          </p>
          <div className="flex flex-wrap gap-1.5">
            {availableCoupons.map((c) => (
              <button
                key={c.code}
                type="button"
                disabled={couponLoading}
                onClick={() => void applyCouponCode(c.code)}
                className="cursor-pointer rounded-full border border-dashed border-[#0B3D2E]/35 bg-white px-2.5 py-1 text-left font-mono text-[10px] text-[#0D1F18] transition-colors hover:border-[#9E1B28] hover:bg-[#FBF0F1] disabled:opacity-50"
              >
                <span className="font-semibold text-[#9E1B28]">{c.code}</span>
                <span className="mx-1 text-[#D6E1DB]">·</span>
                <span className="text-[#4B5D55]">{formatCouponShortLabel(c)}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Shopping Bag"
          className="fixed inset-0 z-50 flex justify-end"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              setConfirmedOrder(null);
              onClose();
            }}
            className="fixed inset-0 bg-[#0B3D2E]/55 backdrop-blur-md"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: '0%' }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#D6E1DB] bg-white text-[#0D1F18] shadow-[-28px_0_70px_-20px_rgba(11,61,46,0.38)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#D6E1DB] bg-[#FAFBF9] px-6 py-4">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-4 w-4 text-[#0B3D2E]" strokeWidth={1.9} />
                <h2 className="font-display text-2xl font-medium text-[#0B3D2E]">
                  Your Bag
                </h2>
                <span className="font-mono text-xs font-semibold tabular-nums text-[#9E1B28]">
                  ({totals.itemCount})
                </span>
              </div>
              <button
                type="button"
                aria-label="Close shopping bag"
                onClick={() => {
                  setConfirmedOrder(null);
                  onClose();
                }}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#D6E1DB] bg-white text-[#0B3D2E] transition-colors hover:border-[#9E1B28] hover:bg-[#9E1B28] hover:text-white"
              >
                <X className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {confirmedOrder ? (
                <div className="flex flex-col items-center py-8 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#EEF4F1]">
                    <CheckCircle2 className="h-9 w-9 text-[#0B3D2E]" strokeWidth={1.8} />
                  </div>
                  <h3 className="mt-4 font-display text-3xl font-medium text-[#0B3D2E]">
                    Order <span className="italic text-[#9E1B28]">{confirmedOrder.order.orderNumber}</span> Confirmed
                  </h3>
                  <p className="mt-2 max-w-xs text-sm text-[#4B5D55]">
                    Thank you, {confirmedOrder.order.customerName}. Your Cash on Delivery order is
                    confirmed for {confirmedOrder.order.city}.
                  </p>

                  <div className="mt-6 w-full rounded-2xl border border-[#D6E1DB] bg-[#F4F8F6] p-4 text-left text-xs">
                    <div className="flex justify-between pb-2 text-[#4B5D55]">
                      <span>WhatsApp</span>
                      <span className="inline-flex items-center gap-1 font-mono font-semibold tabular-nums text-[#0B3D2E]">
                        {confirmedOrder.order.normalizedPhone}
                        {confirmedOrder.order.otpVerified && (
                          <ShieldCheck className="h-3.5 w-3.5 text-[#0B3D2E]" />
                        )}
                      </span>
                    </div>
                    {confirmedOrder.order.discount > 0 && (
                      <div className="flex justify-between border-t border-[#D6E1DB] py-2 font-mono text-xs font-semibold text-[#9E1B28]">
                        <span>
                          Discount{confirmedOrder.order.couponCode ? ` (${confirmedOrder.order.couponCode})` : ''}
                        </span>
                        <span className="tabular-nums">-{formatPKR(confirmedOrder.order.discount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-[#D6E1DB] pt-2 font-mono text-sm font-semibold text-[#0B3D2E]">
                      <span>Grand Total</span>
                      <span className="tabular-nums">{formatPKR(confirmedOrder.order.total)}</span>
                    </div>
                  </div>

                  <div className="mt-6 flex w-full flex-col gap-2.5">
                    <a
                      href={confirmedOrder.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-shimmer inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#0B3D2E] px-5 text-xs font-semibold tracking-[0.12em] text-white uppercase hover:bg-[#135A44]"
                    >
                      <MessageCircle className="h-4 w-4" strokeWidth={1.8} />
                      <span>Send Order on WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyReceipt}
                      className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#D6E1DB] bg-white px-5 text-xs font-semibold tracking-[0.1em] text-[#0B3D2E] uppercase hover:border-[#9E1B28] hover:text-[#9E1B28]"
                    >
                      <Copy className="h-4 w-4" strokeWidth={1.8} />
                      <span>{copiedReceipt ? 'Receipt Copied' : 'Copy Order Receipt'}</span>
                    </button>
                  </div>
                </div>
              ) : items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-16 text-center">
                  <ShoppingBag className="h-10 w-10 text-[#0B3D2E]/35" strokeWidth={1.3} />
                  <p className="mt-4 font-display text-2xl font-medium text-[#0B3D2E]">
                    Your bag is empty
                  </p>
                  <p className="mt-1 text-sm text-[#4B5D55]">
                    Add Winter &apos;26 puffers, hoodies, or denim to begin.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="btn-shimmer mt-6 cursor-pointer rounded-full bg-[#0B3D2E] px-7 py-2.5 text-xs font-semibold tracking-[0.12em] text-white uppercase hover:bg-[#9E1B28]"
                  >
                    Explore Collection
                  </button>
                </div>
              ) : checkoutMode ? (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => onCheckoutModeChange(false)}
                    className="cursor-pointer text-[11px] font-semibold tracking-[0.1em] text-[#4B5D55] uppercase hover:text-[#9E1B28]"
                  >
                    ← Back to bag
                  </button>
                  <div className="flex items-baseline justify-between border-b border-[#D6E1DB] pb-2.5">
                    <h3 className="font-display text-3xl font-medium text-[#0B3D2E]">
                      Checkout
                    </h3>
                    <span className="font-mono text-xs font-semibold tabular-nums text-[#9E1B28]">
                      {totals.itemCount} {totals.itemCount === 1 ? 'ITEM' : 'ITEMS'} · {formatPKR(totals.total)}
                    </span>
                  </div>

                  {/* Itemized order preview */}
                  <div className="max-h-32 space-y-2 overflow-y-auto rounded-2xl border border-[#D6E1DB] bg-[#FAFBF9] p-3">
                    {items.map((item) => (
                      <div key={item.key} className="flex items-center gap-3 text-xs">
                        <div className="h-11 w-9 shrink-0 overflow-hidden rounded-lg border border-[#D6E1DB] bg-[#EEF4F1]">
                          <ProductVisual product={item} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-[#0B3D2E]">{item.name}</p>
                          <p className="font-mono text-[10px] text-[#4B5D55]">
                            SIZE {item.size} × {item.quantity}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono font-semibold tabular-nums text-[#0B3D2E]">
                          {formatPKR(item.price * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Coupon / Promo Code inside Checkout */}
                  {renderCouponBox('checkout-coupon')}

                  <div className="space-y-3">
                    <div>
                      <label htmlFor="cod-name" className="mb-1 block text-[10px] font-semibold tracking-[0.14em] text-[#4B5D55] uppercase">
                        Full Name
                      </label>
                      <input
                        id="cod-name"
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="e.g. Ali Raza"
                        className="w-full rounded-xl border border-[#D6E1DB] bg-[#FAFBF9] px-3.5 py-2.5 text-sm text-[#0D1F18] placeholder:text-[#4B5D55]/55 outline-none focus:border-[#0B3D2E]"
                      />
                    </div>

                    <div>
                      <label htmlFor="cod-phone" className="mb-1 flex items-center justify-between text-[10px] font-semibold tracking-[0.14em] text-[#4B5D55] uppercase">
                        <span>Mobile / WhatsApp Number</span>
                        {isPhoneOtpVerified && (
                          <span className="inline-flex items-center gap-1 text-[#0B3D2E]">
                            <ShieldCheck className="h-3 w-3" /> Verified
                          </span>
                        )}
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="cod-phone"
                          type="tel"
                          value={phone}
                          onChange={(e) => {
                            setPhone(e.target.value);
                            setOtpError('');
                            setOtpMessage('');
                          }}
                          placeholder="0300-1234567"
                          className="min-w-0 flex-1 rounded-xl border border-[#D6E1DB] bg-[#FAFBF9] px-3.5 py-2.5 font-mono text-sm tabular-nums text-[#0D1F18] placeholder:text-[#4B5D55]/55 outline-none focus:border-[#0B3D2E]"
                        />
                        <button
                          type="button"
                          disabled={otpSending || isPhoneOtpVerified}
                          onClick={() => void handleSendOtp()}
                          className="shrink-0 cursor-pointer rounded-xl border border-[#0B3D2E] bg-[#0B3D2E] px-3.5 py-2 text-[10px] font-semibold tracking-[0.08em] text-white uppercase transition-colors hover:bg-[#9E1B28] hover:border-[#9E1B28] disabled:opacity-50"
                        >
                          {isPhoneOtpVerified ? 'Verified' : otpSending ? 'Sending...' : 'Send OTP'}
                        </button>
                      </div>
                      <p className="mt-1 text-[10px] text-[#4B5D55]">
                        Auto-formatted to WhatsApp (923XX) for OTP &amp; order confirmation.
                      </p>

                      {otpSent && !isPhoneOtpVerified && (
                        <div className="mt-2 flex gap-2">
                          <input
                            id="cod-otp"
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={otpCodeInput}
                            onChange={(e) => setOtpCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            placeholder="6-digit OTP"
                            className="min-w-0 flex-1 rounded-xl border border-[#0B3D2E]/35 bg-white px-3.5 py-2 font-mono text-xs tracking-[0.25em] text-[#0B3D2E] placeholder:tracking-normal outline-none focus:border-[#9E1B28]"
                          />
                          <button
                            type="button"
                            disabled={otpVerifying}
                            onClick={() => void handleVerifyOtp()}
                            className="shrink-0 cursor-pointer rounded-xl bg-[#9E1B28] px-4 py-2 text-[10px] font-semibold tracking-[0.1em] text-white uppercase hover:bg-[#C22635] disabled:opacity-50"
                          >
                            {otpVerifying ? '...' : 'Verify'}
                          </button>
                        </div>
                      )}

                      {otpMessage && (
                        <p className="mt-1.5 rounded-lg bg-[#EEF4F1] px-2.5 py-1.5 text-[10px] font-medium text-[#0B3D2E]">
                          {otpMessage}
                        </p>
                      )}
                      {otpError && (
                        <p className="mt-1.5 rounded-lg bg-[#FBF0F1] px-2.5 py-1.5 text-[10px] font-medium text-[#9E1B28]">
                          {otpError}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="cod-city" className="mb-1 block text-[10px] font-semibold tracking-[0.14em] text-[#4B5D55] uppercase">
                        City
                      </label>
                      <input
                        id="cod-city"
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Hasilpur"
                        className="w-full rounded-xl border border-[#D6E1DB] bg-[#FAFBF9] px-3.5 py-2.5 text-sm text-[#0D1F18] placeholder:text-[#4B5D55]/55 outline-none focus:border-[#0B3D2E]"
                      />
                    </div>
                    <div>
                      <label htmlFor="cod-address" className="mb-1 block text-[10px] font-semibold tracking-[0.14em] text-[#4B5D55] uppercase">
                        Street Address
                      </label>
                      <textarea
                        id="cod-address"
                        rows={2}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="House #, Street, Area / Chowk"
                        className="w-full rounded-xl border border-[#D6E1DB] bg-[#FAFBF9] px-3.5 py-2.5 text-sm text-[#0D1F18] placeholder:text-[#4B5D55]/55 outline-none focus:border-[#0B3D2E]"
                      />
                    </div>
                    <div>
                      <label htmlFor="cod-notes" className="mb-1 block text-[10px] font-semibold tracking-[0.14em] text-[#4B5D55] uppercase">
                        Order Notes (Optional)
                      </label>
                      <input
                        id="cod-notes"
                        type="text"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Preferred delivery timing"
                        className="w-full rounded-xl border border-[#D6E1DB] bg-[#FAFBF9] px-3.5 py-2.5 text-sm text-[#0D1F18] placeholder:text-[#4B5D55]/55 outline-none focus:border-[#0B3D2E]"
                      />
                    </div>
                  </div>

                  {formError && (
                    <p className="rounded-xl border border-[#9E1B28]/30 bg-[#FBF0F1] px-3 py-2 text-xs font-medium text-[#9E1B28]">
                      {formError}
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {items.map((item) => (
                    <div
                      key={item.key}
                      className="flex gap-3.5 border-b border-dashed border-[#D6E1DB] pb-4"
                    >
                      <div className="h-24 w-20 shrink-0 overflow-hidden rounded-xl border border-[#D6E1DB] bg-[#EEF4F1]">
                        <ProductVisual product={item} />
                      </div>
                      <div className="flex flex-1 flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-display text-lg font-semibold leading-tight text-[#0B3D2E]">
                              {item.name}
                            </p>
                            <button
                              type="button"
                              aria-label={`Remove ${item.name}`}
                              onClick={() => onRemoveItem(item.key)}
                              className="cursor-pointer p-1 text-[#4B5D55] hover:text-[#9E1B28]"
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                            </button>
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#4B5D55]">
                            {item.colorName} · Size {item.size}
                          </p>
                        </div>

                        <div className="mt-2 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-full border border-[#D6E1DB] bg-[#FAFBF9]">
                            <button
                              type="button"
                              aria-label={`Decrease quantity of ${item.name}`}
                              onClick={() => onUpdateQty(item.key, -1)}
                              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#0B3D2E] hover:bg-[#0B3D2E] hover:text-white"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-[26px] text-center font-mono text-xs font-semibold tabular-nums text-[#0B3D2E]">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase quantity of ${item.name}`}
                              onClick={() => onUpdateQty(item.key, 1)}
                              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#0B3D2E] hover:bg-[#0B3D2E] hover:text-white"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <span className="font-mono text-sm font-semibold tabular-nums text-[#0B3D2E]">
                            {formatPKR(item.price * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}

                  {renderCouponBox('cart-coupon')}
                </div>
              )}
            </div>

            {/* Footer totals & CTA */}
            {!confirmedOrder && items.length > 0 && (
              <div className="border-t border-[#D6E1DB] bg-[#FAFBF9] px-6 py-5">
                <div className="space-y-1.5 font-mono text-xs">
                  <div className="flex justify-between text-[#4B5D55]">
                    <span>SUBTOTAL</span>
                    <span className="tabular-nums font-medium text-[#0B3D2E]">{formatPKR(totals.subtotal)}</span>
                  </div>
                  {totals.discount > 0 && activeCouponCode && (
                    <div className="flex justify-between font-semibold text-[#9E1B28]">
                      <span>DISCOUNT ({activeCouponCode})</span>
                      <span className="tabular-nums">-{formatPKR(totals.discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#4B5D55]">
                    <span>DELIVERY ({(city || 'Hasilpur').toUpperCase()})</span>
                    <span className="tabular-nums font-medium text-[#0B3D2E]">
                      {totals.shippingFee === 0 ? 'FREE' : formatPKR(totals.shippingFee)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#D6E1DB] pt-2.5 text-sm font-semibold text-[#0B3D2E]">
                    <span>TOTAL</span>
                    <span className="tabular-nums">{formatPKR(totals.total)}</span>
                  </div>
                </div>

                {checkoutMode ? (
                  <div className="mt-4 flex flex-col gap-2">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleSubmitOrder('COD')}
                      className="btn-shimmer inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center rounded-full bg-[#0B3D2E] px-5 text-xs font-semibold tracking-[0.12em] text-white uppercase shadow-[0_12px_26px_-12px_rgba(11,61,46,0.55)] transition-colors hover:bg-[#135A44] disabled:opacity-50"
                    >
                      {submitting ? 'Placing Order...' : 'Confirm Cash on Delivery'}
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleSubmitOrder('WhatsApp')}
                      className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#9E1B28] bg-white px-5 text-xs font-semibold tracking-[0.08em] text-[#9E1B28] uppercase transition-colors hover:bg-[#9E1B28] hover:text-white"
                    >
                      <MessageCircle className="h-4 w-4" strokeWidth={1.8} />
                      <span>Save &amp; Confirm on WhatsApp</span>
                    </button>
                  </div>
                ) : (
                  <div className="mt-4 flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => onCheckoutModeChange(true)}
                      className="btn-shimmer inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center rounded-full bg-[#0B3D2E] px-5 text-xs font-semibold tracking-[0.12em] text-white uppercase hover:bg-[#135A44]"
                    >
                      Proceed to Checkout
                    </button>
                    <a
                      href={directBagWhatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#9E1B28] bg-white px-5 text-xs font-semibold tracking-[0.08em] text-[#9E1B28] uppercase hover:bg-[#9E1B28] hover:text-white"
                    >
                      <MessageCircle className="h-4 w-4" strokeWidth={1.8} />
                      <span>Checkout via WhatsApp</span>
                    </a>
                  </div>
                )}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
