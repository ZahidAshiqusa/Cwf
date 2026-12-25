'use client';

import { useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import type { Banner, Product, SiteSettings } from '@/lib/types';

interface BannersAndHeroPanelProps {
  banners: Banner[];
  products: Product[];
  settings: SiteSettings;
  token: string;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

interface DraftBanner {
  id?: string;
  eyebrow: string;
  title: string;
  highlight: string;
  subtitle: string;
  offerText: string;
  ctaLabel: string;
  ctaHref: string;
  image: string;
  featuredProductId: string;
  active: boolean;
}

const EMPTY_BANNER: DraftBanner = {
  eyebrow: "Winter '26 Drop",
  title: 'New Winter Offer',
  highlight: 'Flat 25% Off',
  subtitle: 'Exclusive limited-run puffer jackets and brushed hoodies for Hasilpur.',
  offerText: 'Free delivery across Hasilpur.',
  ctaLabel: 'Shop Offer',
  ctaHref: '#collection',
  image: '/images/banner-puffer-edit.jpg',
  featuredProductId: 'prod-cloud-puffer',
  active: true,
};

export function BannersAndHeroPanel({
  banners,
  products,
  settings,
  token,
  onRefresh,
  onNotify,
}: BannersAndHeroPanelProps) {
  const [heroForm, setHeroForm] = useState({
    announcementText: settings.announcementText,
    heroTitleItalic: settings.heroTitleItalic,
    heroTitleMain: settings.heroTitleMain,
    heroYear: settings.heroYear,
    heroDescription: settings.heroDescription,
    heroSaleBadge: settings.heroSaleBadge,
    heroSaleLabel: settings.heroSaleLabel,
    heroWarmthLabel: settings.heroWarmthLabel,
    heroWarmthTitle: settings.heroWarmthTitle,
    heroTrendingLabel: settings.heroTrendingLabel,
    heroTrendingTitle: settings.heroTrendingTitle,
    heroImage: settings.heroImage,
  });
  const [savingHero, setSavingHero] = useState(false);

  const [bannerModal, setBannerModal] = useState(false);
  const [draft, setDraft] = useState<DraftBanner>(EMPTY_BANNER);
  const [savingBanner, setSavingBanner] = useState(false);

  const handleSaveHero = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingHero(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(heroForm),
      });
      if (res.ok) {
        await onRefresh();
        onNotify('Announcement bar & hero content updated.');
      } else {
        onNotify('Could not save hero changes.');
      }
    } finally {
      setSavingHero(false);
    }
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBanner(true);
    try {
      const res = await fetch('/api/admin/banners', {
        method: draft.id ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(draft),
      });
      if (res.ok) {
        setBannerModal(false);
        await onRefresh();
        onNotify(draft.id ? 'Banner updated.' : 'New campaign banner added.');
      }
    } finally {
      setSavingBanner(false);
    }
  };

  const handleDeleteBanner = async (b: Banner) => {
    const res = await fetch(`/api/admin/banners?id=${encodeURIComponent(b.id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await onRefresh();
      onNotify(`Deleted banner "${b.title}".`);
    }
  };

  const openEditBanner = (b: Banner) => {
    setDraft({
      id: b.id,
      eyebrow: b.eyebrow,
      title: b.title,
      highlight: b.highlight,
      subtitle: b.subtitle,
      offerText: b.offerText,
      ctaLabel: b.ctaLabel,
      ctaHref: b.ctaHref,
      image: b.image,
      featuredProductId: b.featuredProductId ?? '',
      active: b.active,
    });
    setBannerModal(true);
  };

  return (
    <div className="space-y-8">
      {/* Announcement & Hero Editor */}
      <form
        onSubmit={handleSaveHero}
        className="rounded-2xl border border-[#141414]/10 bg-white p-6"
      >
        <div className="flex items-center justify-between border-b border-[#141414]/10 pb-4">
          <div>
            <h3 className="font-serif text-xl text-[#141414]">Announcement Bar &amp; Hero</h3>
            <p className="text-xs text-[#6B655E]">
              Updates the live top marquee, editorial headline, and floating callout cards.
            </p>
          </div>
          <button
            type="submit"
            disabled={savingHero}
            className="cursor-pointer rounded-xl bg-[#141414] px-4 py-2 text-xs font-semibold text-[#F6F1EA] disabled:opacity-60 whitespace-nowrap"
          >
            {savingHero ? 'Saving...' : 'Save Hero'}
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="mb-1 block text-xs font-semibold text-[#141414]">
              Top Announcement Strip
            </label>
            <input
              value={heroForm.announcementText}
              onChange={(e) => setHeroForm({ ...heroForm, announcementText: e.target.value })}
              className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#141414]">Hero Italic Word</label>
            <input
              value={heroForm.heroTitleItalic}
              onChange={(e) => setHeroForm({ ...heroForm, heroTitleItalic: e.target.value })}
              className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#141414]">Hero Headline</label>
            <input
              value={heroForm.heroTitleMain}
              onChange={(e) => setHeroForm({ ...heroForm, heroTitleMain: e.target.value })}
              className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#141414]">Underlined Year</label>
            <input
              value={heroForm.heroYear}
              onChange={(e) => setHeroForm({ ...heroForm, heroYear: e.target.value })}
              className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#141414]">Sale Card Value</label>
            <input
              value={heroForm.heroSaleBadge}
              onChange={(e) => setHeroForm({ ...heroForm, heroSaleBadge: e.target.value })}
              className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#141414]">Sale Card Label</label>
            <input
              value={heroForm.heroSaleLabel}
              onChange={(e) => setHeroForm({ ...heroForm, heroSaleLabel: e.target.value })}
              className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#141414]">Warmth Card Title</label>
            <input
              value={heroForm.heroWarmthTitle}
              onChange={(e) => setHeroForm({ ...heroForm, heroWarmthTitle: e.target.value })}
              className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="mb-1 block text-xs font-semibold text-[#141414]">Hero Description</label>
            <textarea
              rows={2}
              value={heroForm.heroDescription}
              onChange={(e) => setHeroForm({ ...heroForm, heroDescription: e.target.value })}
              className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
            />
          </div>
        </div>
      </form>

      {/* Campaign Carousel Banners */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-serif text-xl text-[#141414]">Campaign Banners</h3>
            <p className="text-xs text-[#6B655E]">
              Powers the dark &ldquo;The Puffer Edit&rdquo; parallax carousel on the storefront.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setDraft(EMPTY_BANNER);
              setBannerModal(true);
            }}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#141414] px-4 py-2 text-xs font-semibold text-[#F6F1EA] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Add Banner</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {banners.map((b) => (
            <div
              key={b.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-[#141414]/10 bg-white sm:flex-row"
            >
              <img
                src={b.image}
                alt={b.title}
                referrerPolicy="no-referrer"
                className="h-40 w-full object-cover sm:h-auto sm:w-40"
              />
              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <p className="text-[11px] font-medium text-[#B87333] uppercase">{b.eyebrow}</p>
                  <h4 className="mt-0.5 font-serif text-lg text-[#141414]">{b.title}</h4>
                  <p className="text-xs font-semibold text-[#6B655E]">{b.highlight}</p>
                  <p className="mt-1.5 line-clamp-2 text-xs text-[#6B655E]">{b.subtitle}</p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-[#141414]/8 pt-3">
                  <span className="text-xs text-[#6B655E]">
                    {b.active ? 'Live slide' : 'Hidden'}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Edit ${b.title}`}
                      onClick={() => openEditBanner(b)}
                      className="cursor-pointer rounded-lg p-1.5 text-[#6B655E] hover:bg-[#EAE0D5]/60 hover:text-[#141414]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${b.title}`}
                      onClick={() => void handleDeleteBanner(b)}
                      className="cursor-pointer rounded-lg p-1.5 text-[#6B655E] hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {bannerModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setBannerModal(false)} className="fixed inset-0 bg-[#141414]/45 backdrop-blur-xs" />
          <form
            onSubmit={handleSaveBanner}
            className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#141414]/10 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#141414]/10 pb-4">
              <h3 className="font-serif text-xl text-[#141414]">
                {draft.id ? 'Edit Banner' : 'Add Campaign Banner'}
              </h3>
              <button
                type="button"
                onClick={() => setBannerModal(false)}
                className="cursor-pointer rounded-lg p-1.5 hover:bg-[#F4F3EF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#141414]">Eyebrow</label>
                <input
                  value={draft.eyebrow}
                  onChange={(e) => setDraft({ ...draft, eyebrow: e.target.value })}
                  className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#141414]">Title</label>
                <input
                  required
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#141414]">Offer Highlight</label>
                <input
                  value={draft.highlight}
                  onChange={(e) => setDraft({ ...draft, highlight: e.target.value })}
                  className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#141414]">Subtitle</label>
                <textarea
                  rows={2}
                  value={draft.subtitle}
                  onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
                  className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#141414]">Featured Look Product</label>
                <select
                  value={draft.featuredProductId}
                  onChange={(e) => setDraft({ ...draft, featuredProductId: e.target.value })}
                  className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#141414]">Banner Image URL</label>
                <input
                  value={draft.image}
                  onChange={(e) => setDraft({ ...draft, image: e.target.value })}
                  className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
                />
              </div>
              <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs font-medium text-[#141414]">
                <input
                  type="checkbox"
                  checked={draft.active}
                  onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
                  className="accent-[#141414]"
                />
                Visible on storefront
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-2 border-t border-[#141414]/10 pt-4">
              <button
                type="button"
                onClick={() => setBannerModal(false)}
                className="cursor-pointer rounded-xl border border-[#141414]/15 px-4 py-2 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingBanner}
                className="cursor-pointer rounded-xl bg-[#141414] px-5 py-2 text-sm font-medium text-[#F6F1EA] disabled:opacity-60"
              >
                {savingBanner ? 'Saving...' : 'Save Banner'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
