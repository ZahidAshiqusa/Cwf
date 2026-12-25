'use client';

import { useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { formatCouponScopeLabel, formatPKR, PRODUCT_CATEGORIES } from '@/lib/commerce';
import type { Coupon, CouponScope, Product, ProductCategory } from '@/lib/types';

interface CouponsPanelProps {
  coupons: Coupon[];
  products: Product[];
  token: string;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

interface DraftCoupon {
  id?: string;
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: string;
  minOrderPKR: string;
  maxUses: string;
  expiresAt: string;
  active: boolean;
  scope: CouponScope;
  applicableCategories: ProductCategory[];
  applicableProductIds: string[];
}

const EMPTY_COUPON: DraftCoupon = {
  code: '',
  description: '',
  discountType: 'percentage',
  discountValue: '15',
  minOrderPKR: '0',
  maxUses: '100',
  expiresAt: '2027-03-31',
  active: true,
  scope: 'all',
  applicableCategories: [],
  applicableProductIds: [],
};

export function CouponsPanel({
  coupons,
  products,
  token,
  onRefresh,
  onNotify,
}: CouponsPanelProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DraftCoupon>(EMPTY_COUPON);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const openCreate = () => {
    setDraft(EMPTY_COUPON);
    setError('');
    setOpen(true);
  };

  const openEdit = (c: Coupon) => {
    setDraft({
      id: c.id,
      code: c.code,
      description: c.description,
      discountType: c.discountType,
      discountValue: String(c.discountValue),
      minOrderPKR: String(c.minOrderPKR),
      maxUses: String(c.maxUses),
      expiresAt: c.expiresAt,
      active: c.active,
      scope: c.scope ?? 'all',
      applicableCategories: c.applicableCategories ?? [],
      applicableProductIds: c.applicableProductIds ?? [],
    });
    setError('');
    setOpen(true);
  };

  const toggleCategory = (cat: ProductCategory) => {
    setDraft((prev) => ({
      ...prev,
      applicableCategories: prev.applicableCategories.includes(cat)
        ? prev.applicableCategories.filter((c) => c !== cat)
        : [...prev.applicableCategories, cat],
    }));
  };

  const toggleProduct = (productId: string) => {
    setDraft((prev) => ({
      ...prev,
      applicableProductIds: prev.applicableProductIds.includes(productId)
        ? prev.applicableProductIds.filter((id) => id !== productId)
        : [...prev.applicableProductIds, productId],
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (draft.scope === 'categories' && draft.applicableCategories.length === 0) {
      setError('Select at least one category for this coupon.');
      return;
    }
    if (draft.scope === 'products' && draft.applicableProductIds.length === 0) {
      setError('Select at least one product item for this coupon.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/admin/coupons', {
        method: draft.id ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: draft.id,
          code: draft.code,
          description: draft.description,
          discountType: draft.discountType,
          discountValue: Number(draft.discountValue) || 10,
          minOrderPKR: Number(draft.minOrderPKR) || 0,
          maxUses: Number(draft.maxUses) || 100,
          expiresAt: draft.expiresAt,
          active: draft.active,
          scope: draft.scope,
          applicableCategories: draft.scope === 'categories' ? draft.applicableCategories : [],
          applicableProductIds: draft.scope === 'products' ? draft.applicableProductIds : [],
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not save coupon.');
        return;
      }
      setOpen(false);
      await onRefresh();
      onNotify(draft.id ? 'Coupon updated.' : `Coupon ${draft.code.toUpperCase()} created.`);
    } catch {
      setError('Network error saving coupon.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (c: Coupon) => {
    const res = await fetch('/api/admin/coupons', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ id: c.id, active: !c.active }),
    });
    if (res.ok) await onRefresh();
  };

  const handleDelete = async (c: Coupon) => {
    const res = await fetch(`/api/admin/coupons?id=${encodeURIComponent(c.id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await onRefresh();
      onNotify(`Deleted coupon ${c.code}.`);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-[#6B655E]">
          Create percentage or fixed PKR coupons for the whole order, specific categories, or selected items.
        </p>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#141414] px-4 py-2.5 text-sm font-medium text-[#F6F1EA] whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>Add Coupon</span>
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#141414]/10 bg-white">
        <table className="w-full min-w-[740px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#141414]/10 text-xs font-medium text-[#6B655E]">
              <th className="px-4 py-3.5">Code</th>
              <th className="px-4 py-3.5">Discount</th>
              <th className="px-4 py-3.5">Applies To</th>
              <th className="px-4 py-3.5 text-right">Min Order</th>
              <th className="px-4 py-3.5 text-right">Usage</th>
              <th className="px-4 py-3.5">Expiry</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#141414]/8">
            {coupons.map((c) => (
              <tr key={c.id} className="hover:bg-[#F9F8F5]">
                <td className="px-4 py-3">
                  <p className="font-mono font-semibold text-[#141414]">{c.code}</p>
                  <p className="text-xs text-[#6B655E]">{c.description}</p>
                </td>
                <td className="px-4 py-3 font-medium tabular-nums text-[#141414]">
                  {c.discountType === 'percentage'
                    ? `${c.discountValue}% off`
                    : `${formatPKR(c.discountValue)} off`}
                </td>
                <td className="px-4 py-3 text-xs text-[#6B655E]">
                  <span className="inline-block rounded-md border border-[#141414]/12 bg-[#F4F3EF] px-2 py-0.5 font-medium text-[#141414]">
                    {formatCouponScopeLabel(c)}
                  </span>
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-[#6B655E]">
                  {formatPKR(c.minOrderPKR)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-[#141414]">
                  {c.usedCount} / {c.maxUses}
                </td>
                <td className="px-4 py-3 text-xs tabular-nums text-[#6B655E]">
                  {c.expiresAt || 'No expiry'}
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => void handleToggle(c)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium ${
                      c.active
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-neutral-200 bg-neutral-100 text-neutral-600'
                    }`}
                  >
                    {c.active ? 'Active' : 'Paused'}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Edit ${c.code}`}
                      onClick={() => openEdit(c)}
                      className="cursor-pointer rounded-lg p-2 text-[#6B655E] hover:bg-[#EAE0D5]/60 hover:text-[#141414]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${c.code}`}
                      onClick={() => void handleDelete(c)}
                      className="cursor-pointer rounded-lg p-2 text-[#6B655E] hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {open && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setOpen(false)} className="fixed inset-0 bg-[#141414]/45 backdrop-blur-xs" />
          <form
            onSubmit={handleSave}
            className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#141414]/10 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#141414]/10 pb-4">
              <h3 className="font-display text-xl font-bold text-[#141414] uppercase">
                {draft.id ? 'Edit Coupon' : 'Create Offer Coupon'}
              </h3>
              <button
                type="button"
                aria-label="Close coupon modal"
                onClick={() => setOpen(false)}
                className="cursor-pointer rounded-lg p-1.5 hover:bg-[#F4F3EF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#141414]">Code</label>
                <input
                  required
                  value={draft.code}
                  onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })}
                  placeholder="WINTER15"
                  className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 font-mono text-sm uppercase outline-none focus:border-[#141414]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#141414]">Discount Type</label>
                <select
                  value={draft.discountType}
                  onChange={(e) =>
                    setDraft({ ...draft, discountType: e.target.value as 'percentage' | 'fixed' })
                  }
                  className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed Amount (PKR)</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#141414]">
                  {draft.discountType === 'percentage' ? 'Discount %' : 'Discount PKR'}
                </label>
                <input
                  type="number"
                  min={1}
                  max={draft.discountType === 'percentage' ? 90 : undefined}
                  required
                  value={draft.discountValue}
                  onChange={(e) => setDraft({ ...draft, discountValue: e.target.value })}
                  className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm tabular-nums outline-none focus:border-[#141414]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#141414]">
                  Min {draft.scope === 'all' ? 'Order' : 'Eligible'} (PKR)
                </label>
                <input
                  type="number"
                  min={0}
                  value={draft.minOrderPKR}
                  onChange={(e) => setDraft({ ...draft, minOrderPKR: e.target.value })}
                  className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm tabular-nums outline-none focus:border-[#141414]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#141414]">Max Uses</label>
                <input
                  type="number"
                  min={0}
                  value={draft.maxUses}
                  onChange={(e) => setDraft({ ...draft, maxUses: e.target.value })}
                  className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm tabular-nums outline-none focus:border-[#141414]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#141414]">Expiry Date</label>
                <input
                  type="date"
                  value={draft.expiresAt}
                  onChange={(e) => setDraft({ ...draft, expiresAt: e.target.value })}
                  className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#141414]">Applies To</label>
                <select
                  value={draft.scope}
                  onChange={(e) =>
                    setDraft({ ...draft, scope: e.target.value as CouponScope })
                  }
                  className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
                >
                  <option value="all">Whole Order (All Items)</option>
                  <option value="categories">Specific Categories</option>
                  <option value="products">Specific Product Items</option>
                </select>
              </div>

              {draft.scope === 'categories' && (
                <div className="sm:col-span-2">
                  <p className="mb-2 text-xs font-semibold text-[#141414]">Choose Categories</p>
                  <div className="flex flex-wrap gap-2">
                    {PRODUCT_CATEGORIES.map((cat) => {
                      const active = draft.applicableCategories.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => toggleCategory(cat)}
                          className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                            active
                              ? 'border-[#141414] bg-[#141414] text-white'
                              : 'border-[#141414]/15 bg-[#F4F3EF] text-[#141414] hover:border-[#141414]'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {draft.scope === 'products' && (
                <div className="sm:col-span-2">
                  <p className="mb-2 text-xs font-semibold text-[#141414]">
                    Choose Items ({draft.applicableProductIds.length} selected)
                  </p>
                  <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-xl border border-[#141414]/15 p-2">
                    {products.map((p) => {
                      const checked = draft.applicableProductIds.includes(p.id);
                      return (
                        <label
                          key={p.id}
                          className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs ${
                            checked ? 'bg-[#141414]/8 font-medium' : 'hover:bg-[#F4F3EF]'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleProduct(p.id)}
                              className="h-3.5 w-3.5 accent-[#141414]"
                            />
                            <span className="truncate text-[#141414]">{p.name}</span>
                          </span>
                          <span className="shrink-0 font-mono tabular-nums text-[#6B655E]">
                            {formatPKR(p.price)}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#141414]">Description</label>
                <input
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  placeholder="Short summary shown to shoppers & admin"
                  className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
                />
              </div>
            </div>

            {error && <p className="mt-4 text-xs font-medium text-red-700">{error}</p>}

            <div className="mt-6 flex justify-end gap-2 border-t border-[#141414]/10 pt-4">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="cursor-pointer rounded-xl border border-[#141414]/15 px-4 py-2 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="cursor-pointer rounded-xl bg-[#141414] px-5 py-2 text-sm font-medium text-[#F6F1EA] disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Coupon'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
