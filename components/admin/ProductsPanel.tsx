'use client';

import { useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { formatPKR } from '@/lib/commerce';
import type { Product, ProductBadge, ProductCategory, ProductSize } from '@/lib/types';

interface ProductsPanelProps {
  products: Product[];
  token: string;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

const CATEGORIES: ProductCategory[] = [
  'Puffer Jackets',
  'Hoodies',
  'Denim',
  'Knitwear',
  'Accessories',
];
const ALL_SIZES: ProductSize[] = ['S', 'M', 'L', 'XL', 'One Size'];
const BADGES: Array<{ value: ProductBadge; label: string }> = [
  { value: '', label: 'None' },
  { value: 'Bestseller', label: 'Bestseller' },
  { value: 'New', label: 'New' },
  { value: 'Sale', label: 'Sale' },
  { value: 'Limited', label: 'Limited' },
];
const BUNDLED_IMAGES = [
  { label: 'Cloud Puffer', value: '/images/product-cloud-puffer.jpg' },
  { label: 'Sand Hoodie', value: '/images/product-cream-hoodie.jpg' },
  { label: 'Caramel Crop Puffer', value: '/images/product-crop-puffer.jpg' },
  { label: 'Vintage Denim', value: '/images/product-vintage-denim.jpg' },
  { label: 'Winter Lookbook Model', value: '/images/hero-winter-model.jpg' },
  { label: 'Puffer Edit Campaign', value: '/images/banner-puffer-edit.jpg' },
];

interface DraftProduct {
  id?: string;
  name: string;
  category: ProductCategory;
  price: string;
  compareAtPrice: string;
  stock: string;
  badge: ProductBadge;
  colorName: string;
  colorHex: string;
  sizes: ProductSize[];
  fabric: string;
  warmthRating: string;
  description: string;
  image: string;
  visualType: Product['visualType'];
  featured: boolean;
  trending: boolean;
  active: boolean;
}

const EMPTY_DRAFT: DraftProduct = {
  name: '',
  category: 'Puffer Jackets',
  price: '7500',
  compareAtPrice: '',
  stock: '12',
  badge: 'New',
  colorName: 'Obsidian Black',
  colorHex: '#181818',
  sizes: ['S', 'M', 'L', 'XL'],
  fabric: 'Matte windproof shell with thermal insulation',
  warmthRating: '-10°C',
  description: '',
  image: '/images/product-cloud-puffer.jpg',
  visualType: 'photo',
  featured: true,
  trending: false,
  active: true,
};

export function ProductsPanel({ products, token, onRefresh, onNotify }: ProductsPanelProps) {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<DraftProduct>(EMPTY_DRAFT);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const filtered = products.filter((p) =>
    `${p.name} ${p.category} ${p.colorName}`.toLowerCase().includes(search.toLowerCase())
  );

  const openCreate = () => {
    setDraft(EMPTY_DRAFT);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setDraft({
      id: p.id,
      name: p.name,
      category: p.category,
      price: String(p.price),
      compareAtPrice: p.compareAtPrice ? String(p.compareAtPrice) : '',
      stock: String(p.stock),
      badge: p.badge,
      colorName: p.colorName,
      colorHex: p.colorHex,
      sizes: p.sizes,
      fabric: p.fabric,
      warmthRating: p.warmthRating,
      description: p.description,
      image: p.image,
      visualType: p.visualType,
      featured: p.featured,
      trending: p.trending,
      active: p.active,
    });
    setError('');
    setModalOpen(true);
  };

  const handleToggleSize = (size: ProductSize) => {
    setDraft((prev) => ({
      ...prev,
      sizes: prev.sizes.includes(size)
        ? prev.sizes.filter((s) => s !== size)
        : [...prev.sizes, size],
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (draft.name.trim().length < 2) {
      setError('Product name is required.');
      return;
    }
    if (draft.sizes.length === 0) {
      setError('Select at least one size.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        id: draft.id,
        name: draft.name,
        category: draft.category,
        price: Number(draft.price) || 0,
        compareAtPrice: draft.compareAtPrice ? Number(draft.compareAtPrice) : null,
        stock: Number(draft.stock) || 0,
        badge: draft.badge,
        colorName: draft.colorName,
        colorHex: draft.colorHex,
        sizes: draft.sizes,
        fabric: draft.fabric,
        warmthRating: draft.warmthRating,
        description: draft.description,
        image: draft.image,
        visualType: draft.visualType,
        featured: draft.featured,
        trending: draft.trending,
        active: draft.active,
      };
      const res = await fetch('/api/admin/products', {
        method: draft.id ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not save product.');
        return;
      }
      setModalOpen(false);
      await onRefresh();
      onNotify(draft.id ? 'Product updated.' : 'New product added to storefront.');
    } catch {
      setError('Network error while saving product.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product: Product) => {
    try {
      const res = await fetch(`/api/admin/products?id=${encodeURIComponent(product.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        onNotify('Could not delete product.');
        return;
      }
      await onRefresh();
      onNotify(`Deleted "${product.name}".`);
    } catch {
      onNotify('Network error deleting product.');
    }
  };

  const handleQuickToggle = async (product: Product, field: 'active' | 'featured') => {
    try {
      const res = await fetch('/api/admin/products', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ id: product.id, [field]: !product[field] }),
      });
      if (res.ok) {
        await onRefresh();
      }
    } catch {
      onNotify('Update failed.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B655E]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="w-full rounded-xl border border-[#141414]/15 bg-white py-2.5 pr-3 pl-9 text-sm outline-none focus:border-[#141414]"
          />
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#141414] px-4 py-2.5 text-sm font-medium text-[#F6F1EA] hover:bg-[#2a2725] whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>Add Product</span>
        </button>
      </div>

      {/* Responsive table */}
      <div className="overflow-x-auto rounded-2xl border border-[#141414]/10 bg-white">
        <table className="w-full min-w-[700px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#141414]/10 text-xs font-medium text-[#6B655E]">
              <th className="px-4 py-3.5">Product</th>
              <th className="px-4 py-3.5">Category</th>
              <th className="px-4 py-3.5 text-right">Price (PKR)</th>
              <th className="px-4 py-3.5 text-right">Stock</th>
              <th className="px-4 py-3.5">Featured</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#141414]/8">
            {filtered.map((p) => (
              <tr key={p.id} className="hover:bg-[#F9F8F5]">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {p.image ? (
                      <img
                        src={p.image}
                        alt={p.name}
                        referrerPolicy="no-referrer"
                        className="h-11 w-9 rounded-lg bg-[#EAE0D5] object-cover"
                      />
                    ) : (
                      <div className="flex h-11 w-9 items-center justify-center rounded-lg bg-[#EAE0D5] text-[10px] font-semibold text-[#141414]">
                        {p.category.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <p className="font-medium text-[#141414]">{p.name}</p>
                      <p className="text-xs text-[#6B655E]">
                        {p.colorName} {p.badge ? `· ${p.badge}` : ''}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-[#6B655E]">{p.category}</td>
                <td className="px-4 py-3 text-right font-medium tabular-nums text-[#141414]">
                  {formatPKR(p.price)}
                  {p.compareAtPrice && (
                    <span className="block text-[11px] font-normal text-[#6B655E] line-through">
                      {formatPKR(p.compareAtPrice)}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  <span className={p.stock <= 5 ? 'font-semibold text-[#B87333]' : 'text-[#141414]'}>
                    {p.stock}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => void handleQuickToggle(p, 'featured')}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium ${
                      p.featured
                        ? 'border-[#141414] bg-[#141414] text-[#F6F1EA]'
                        : 'border-[#141414]/15 text-[#6B655E]'
                    }`}
                  >
                    {p.featured ? 'Featured' : 'Standard'}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => void handleQuickToggle(p, 'active')}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium ${
                      p.active
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-neutral-200 bg-neutral-100 text-neutral-600'
                    }`}
                  >
                    {p.active ? 'Live' : 'Hidden'}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Edit ${p.name}`}
                      onClick={() => openEdit(p)}
                      className="cursor-pointer rounded-lg p-2 text-[#6B655E] hover:bg-[#EAE0D5]/60 hover:text-[#141414]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${p.name}`}
                      onClick={() => void handleDelete(p)}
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

      {/* Add/Edit Product Modal */}
      {modalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 bg-[#141414]/45 backdrop-blur-xs"
          />
          <form
            onSubmit={handleSave}
            className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#141414]/10 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#141414]/10 pb-4">
              <h3 className="font-serif text-xl text-[#141414]">
                {draft.id ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button
                type="button"
                aria-label="Close product form"
                onClick={() => setModalOpen(false)}
                className="cursor-pointer rounded-lg p-1.5 hover:bg-[#F4F3EF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#141414]">Product Name</label>
                <input
                  required
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#141414]">Category</label>
                <select
                  value={draft.category}
                  onChange={(e) => setDraft({ ...draft, category: e.target.value as ProductCategory })}
                  className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#141414]">Badge</label>
                <select
                  value={draft.badge}
                  onChange={(e) => setDraft({ ...draft, badge: e.target.value as ProductBadge })}
                  className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
                >
                  {BADGES.map((b) => (
                    <option key={b.label} value={b.value}>{b.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#141414]">Price (PKR)</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={draft.price}
                  onChange={(e) => setDraft({ ...draft, price: e.target.value })}
                  className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm tabular-nums outline-none focus:border-[#141414]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#141414]">Compare-At Price (Optional)</label>
                <input
                  type="number"
                  min={0}
                  value={draft.compareAtPrice}
                  onChange={(e) => setDraft({ ...draft, compareAtPrice: e.target.value })}
                  className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm tabular-nums outline-none focus:border-[#141414]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#141414]">Stock Quantity</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={draft.stock}
                  onChange={(e) => setDraft({ ...draft, stock: e.target.value })}
                  className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm tabular-nums outline-none focus:border-[#141414]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#141414]">Warmth Rating</label>
                <input
                  value={draft.warmthRating}
                  onChange={(e) => setDraft({ ...draft, warmthRating: e.target.value })}
                  className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#141414]">Color Name</label>
                <input
                  value={draft.colorName}
                  onChange={(e) => setDraft({ ...draft, colorName: e.target.value })}
                  className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#141414]">Color Hex</label>
                <input
                  value={draft.colorHex}
                  onChange={(e) => setDraft({ ...draft, colorHex: e.target.value })}
                  className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 font-mono text-sm outline-none focus:border-[#141414]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#141414]">Sizes</label>
                <div className="flex flex-wrap gap-2">
                  {ALL_SIZES.map((sz) => {
                    const active = draft.sizes.includes(sz);
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => handleToggleSize(sz)}
                        className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium ${
                          active
                            ? 'border-[#141414] bg-[#141414] text-[#F6F1EA]'
                            : 'border-[#141414]/15 text-[#6B655E]'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#141414]">Image URL or Studio Preset</label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <select
                    value={BUNDLED_IMAGES.some((i) => i.value === draft.image) ? draft.image : ''}
                    onChange={(e) => {
                      if (e.target.value) setDraft({ ...draft, image: e.target.value, visualType: 'photo' });
                    }}
                    className="rounded-xl border border-[#141414]/15 px-3 py-2 text-xs outline-none focus:border-[#141414]"
                  >
                    <option value="">Choose preset...</option>
                    {BUNDLED_IMAGES.map((img) => (
                      <option key={img.value} value={img.value}>{img.label}</option>
                    ))}
                  </select>
                  <input
                    value={draft.image}
                    onChange={(e) => setDraft({ ...draft, image: e.target.value, visualType: 'photo' })}
                    placeholder="/images/product-cloud-puffer.jpg or https://..."
                    className="flex-1 rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#141414]">Fabric Details</label>
                <input
                  value={draft.fabric}
                  onChange={(e) => setDraft({ ...draft, fabric: e.target.value })}
                  className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#141414]">Description</label>
                <textarea
                  rows={3}
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
                />
              </div>

              <div className="flex flex-wrap gap-5 sm:col-span-2">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#141414]">
                  <input
                    type="checkbox"
                    checked={draft.active}
                    onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
                    className="accent-[#141414]"
                  />
                  Visible on storefront
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#141414]">
                  <input
                    type="checkbox"
                    checked={draft.featured}
                    onChange={(e) => setDraft({ ...draft, featured: e.target.checked })}
                    className="accent-[#141414]"
                  />
                  Featured
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#141414]">
                  <input
                    type="checkbox"
                    checked={draft.trending}
                    onChange={(e) => setDraft({ ...draft, trending: e.target.checked })}
                    className="accent-[#141414]"
                  />
                  Trending
                </label>
              </div>
            </div>

            {error && <p className="mt-4 text-xs font-medium text-red-700">{error}</p>}

            <div className="mt-6 flex justify-end gap-2 border-t border-[#141414]/10 pt-4">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="cursor-pointer rounded-xl border border-[#141414]/15 px-4 py-2 text-sm font-medium text-[#141414]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="cursor-pointer rounded-xl bg-[#141414] px-5 py-2 text-sm font-medium text-[#F6F1EA] disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
