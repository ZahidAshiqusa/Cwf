'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Download,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Package,
  Settings,
  ShoppingCart,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { formatPKR } from '@/lib/commerce';
import type { Banner, Coupon, Order, Product, SiteSettings, Subscriber } from '@/lib/types';
import { AdminAuthGate } from './AdminAuthGate';
import { BannersAndHeroPanel } from './BannersAndHeroPanel';
import { CouponsPanel } from './CouponsPanel';
import { OrdersAndReceiptsPanel } from './OrdersAndReceiptsPanel';
import { ProductsPanel } from './ProductsPanel';

type AdminTab =
  | 'overview'
  | 'products'
  | 'coupons'
  | 'banners'
  | 'orders'
  | 'subscribers'
  | 'settings';

interface AdminPayload {
  products: Product[];
  banners: Banner[];
  coupons: Coupon[];
  orders: Order[];
  subscribers: Subscriber[];
  settings: SiteSettings;
  whatsappRelayConfigured: boolean;
}

const NAV_ITEMS: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'coupons', label: 'Offers & Coupons', icon: Tag },
  { id: 'banners', label: 'Banners & Hero', icon: ImageIcon },
  { id: 'orders', label: 'Orders & Receipts', icon: ShoppingCart },
  { id: 'subscribers', label: 'Subscribers', icon: Mail },
  { id: 'settings', label: 'Store Settings', icon: Settings },
];

export function AdminDashboardClient() {
  const [authMode, setAuthMode] = useState<'loading' | 'env' | 'claimed' | 'needs-setup'>('loading');
  const [token, setToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<string>('');
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [data, setData] = useState<AdminPayload | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [toast, setToast] = useState('');

  // Store Settings form state
  const [settingsForm, setSettingsForm] = useState<SiteSettings | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  }, []);

  useEffect(() => {
    const check = async () => {
      try {
        const res = await fetch('/api/admin/auth');
        const json = (await res.json()) as { mode?: 'env' | 'claimed' | 'needs-setup' };
        setAuthMode(json.mode ?? 'env');
      } catch {
        setAuthMode('env');
      }
    };
    void check();
  }, []);

  const fetchAdminData = useCallback(async (authToken: string) => {
    setLoadingData(true);
    try {
      const res = await fetch('/api/admin/data', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        setToken(null);
        return;
      }
      const json = (await res.json()) as AdminPayload;
      setData(json);
      setSettingsForm(json.settings);
    } finally {
      setLoadingData(false);
    }
  }, []);

  const handleRefresh = useCallback(async () => {
    if (token) await fetchAdminData(token);
  }, [token, fetchAdminData]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !settingsForm) return;
    setSavingSettings(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(settingsForm),
      });
      if (res.ok) {
        await handleRefresh();
        notify('Store settings saved.');
      } else {
        notify('Could not save settings.');
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const handleDeleteSubscriber = async (id: string) => {
    if (!token) return;
    const res = await fetch(`/api/admin/subscribers?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await handleRefresh();
      notify('Subscriber removed.');
    }
  };

  const handleExportSubscribers = () => {
    if (!data) return;
    const csv = [
      'email,createdAt',
      ...data.subscribers.map((s) => `"${s.email}","${s.createdAt}"`),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sboutfit-hasilpur-subscribers.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (authMode === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F3EF] text-sm text-[#6B655E]">
        Loading admin console...
      </div>
    );
  }

  if (!token) {
    return (
      <AdminAuthGate
        mode={authMode}
        onAuthenticated={(newToken, username) => {
          setToken(newToken);
          setAdminUser(username);
          setAuthMode('claimed');
          void fetchAdminData(newToken);
        }}
      />
    );
  }

  const totalRevenue = data
    ? data.orders
        .filter((o) => o.status !== 'Cancelled')
        .reduce((sum, o) => sum + o.total, 0)
    : 0;
  const lowStockCount = data ? data.products.filter((p) => p.stock <= 5).length : 0;
  const activeCouponsCount = data ? data.coupons.filter((c) => c.active).length : 0;

  return (
    <div className="flex min-h-screen bg-[#F4F3EF] text-[#141414]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-[#141414]/40 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[#141414]/10 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#141414]/10 px-5">
          <div>
            <p className="font-serif text-lg font-semibold text-[#141414]">SBOutfit</p>
            <p className="text-[11px] tracking-[0.14em] text-[#6B655E] uppercase">
              Studio Admin
            </p>
          </div>
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Admin navigation" className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#141414] text-[#F6F1EA]'
                    : 'text-[#6B655E] hover:bg-[#F4F3EF] hover:text-[#141414]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.7} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-[#141414]/10 p-3">
          <Link
            href="/"
            className="flex w-full items-center justify-between rounded-xl border border-[#141414]/12 px-3.5 py-2.5 text-xs font-medium text-[#141414] hover:bg-[#F4F3EF]"
          >
            <span>Open Storefront</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => {
              setToken(null);
              setData(null);
            }}
            className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium text-[#6B655E] hover:bg-red-50 hover:text-red-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out ({adminUser})</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-[#141414]/10 bg-white px-4 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation sidebar"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 hover:bg-[#F4F3EF] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-serif text-xl text-[#141414]">
              {NAV_ITEMS.find((i) => i.id === activeTab)?.label}
            </h1>
          </div>
          {toast && (
            <span className="rounded-lg border border-[#B87333]/30 bg-[#F6F1EA] px-3 py-1.5 text-xs font-medium text-[#141414]">
              {toast}
            </span>
          )}
        </header>

        <main className="flex-1 p-4 sm:p-8">
          {loadingData && !data ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-28 animate-pulse rounded-2xl border border-[#141414]/10 bg-white" />
              ))}
            </div>
          ) : data ? (
            <>
              {activeTab === 'overview' && (
                <div className="space-y-8">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-2xl border border-[#141414]/10 bg-white p-5">
                      <p className="text-xs font-medium text-[#6B655E]">Total Revenue</p>
                      <p className="mt-2 font-serif text-2xl font-semibold tabular-nums text-[#141414]">
                        {formatPKR(totalRevenue)}
                      </p>
                      <p className="mt-1 text-xs text-[#6B655E]">
                        Across {data.orders.length} orders
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#141414]/10 bg-white p-5">
                      <p className="text-xs font-medium text-[#6B655E]">Catalog Products</p>
                      <p className="mt-2 font-serif text-2xl font-semibold tabular-nums text-[#141414]">
                        {data.products.length}
                      </p>
                      <p className="mt-1 text-xs text-[#B87333]">
                        {lowStockCount} low stock items
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#141414]/10 bg-white p-5">
                      <p className="text-xs font-medium text-[#6B655E]">Active Coupons</p>
                      <p className="mt-2 font-serif text-2xl font-semibold tabular-nums text-[#141414]">
                        {activeCouponsCount}
                      </p>
                      <p className="mt-1 text-xs text-[#6B655E]">
                        {data.banners.filter((b) => b.active).length} live banners
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#141414]/10 bg-white p-5">
                      <p className="text-xs font-medium text-[#6B655E]">Newsletter List</p>
                      <p className="mt-2 font-serif text-2xl font-semibold tabular-nums text-[#141414]">
                        {data.subscribers.length}
                      </p>
                      <p className="mt-1 text-xs text-[#6B655E]">Private drop subscribers</p>
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveTab('products')}
                      className="cursor-pointer rounded-xl bg-[#141414] px-4 py-2.5 text-xs font-semibold text-[#F6F1EA]"
                    >
                      Manage Products
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('coupons')}
                      className="cursor-pointer rounded-xl border border-[#141414]/15 bg-white px-4 py-2.5 text-xs font-semibold text-[#141414]"
                    >
                      Create Offer Coupon
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('banners')}
                      className="cursor-pointer rounded-xl border border-[#141414]/15 bg-white px-4 py-2.5 text-xs font-semibold text-[#141414]"
                    >
                      Update Hero &amp; Banners
                    </button>
                  </div>

                  {/* Recent Orders */}
                  <div className="overflow-x-auto rounded-2xl border border-[#141414]/10 bg-white">
                    <div className="border-b border-[#141414]/10 px-5 py-4">
                      <h2 className="font-serif text-lg text-[#141414]">Recent Orders</h2>
                    </div>
                    <table className="w-full min-w-[600px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#141414]/8 text-xs font-medium text-[#6B655E]">
                          <th className="px-5 py-3">Order #</th>
                          <th className="px-5 py-3">Customer</th>
                          <th className="px-5 py-3">City</th>
                          <th className="px-5 py-3 text-right">Amount</th>
                          <th className="px-5 py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#141414]/8">
                        {data.orders.slice(0, 6).map((o) => (
                          <tr key={o.id}>
                            <td className="px-5 py-3 font-mono font-medium">{o.orderNumber}</td>
                            <td className="px-5 py-3">{o.customerName}</td>
                            <td className="px-5 py-3 text-xs text-[#6B655E]">{o.city}</td>
                            <td className="px-5 py-3 text-right font-medium tabular-nums">
                              {formatPKR(o.total)}
                            </td>
                            <td className="px-5 py-3 text-xs font-medium text-[#141414]">
                              {o.status}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeTab === 'products' && (
                <ProductsPanel
                  products={data.products}
                  token={token}
                  onRefresh={handleRefresh}
                  onNotify={notify}
                />
              )}

              {activeTab === 'coupons' && (
                <CouponsPanel
                  coupons={data.coupons}
                  products={data.products}
                  token={token}
                  onRefresh={handleRefresh}
                  onNotify={notify}
                />
              )}

              {activeTab === 'banners' && (
                <BannersAndHeroPanel
                  banners={data.banners}
                  products={data.products}
                  settings={data.settings}
                  token={token}
                  onRefresh={handleRefresh}
                  onNotify={notify}
                />
              )}

              {activeTab === 'orders' && (
                <OrdersAndReceiptsPanel
                  orders={data.orders}
                  token={token}
                  whatsappRelayConfigured={data.whatsappRelayConfigured}
                  onRefresh={handleRefresh}
                  onNotify={notify}
                />
              )}

              {activeTab === 'subscribers' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-[#6B655E]">
                      {data.subscribers.length} newsletter subscribers
                    </p>
                    <button
                      type="button"
                      onClick={handleExportSubscribers}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#141414]/15 bg-white px-4 py-2 text-xs font-semibold text-[#141414]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Export CSV</span>
                    </button>
                  </div>
                  <div className="overflow-x-auto rounded-2xl border border-[#141414]/10 bg-white">
                    <table className="w-full min-w-[420px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#141414]/10 text-xs font-medium text-[#6B655E]">
                          <th className="px-5 py-3.5">Email</th>
                          <th className="px-5 py-3.5">Subscribed</th>
                          <th className="px-5 py-3.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#141414]/8">
                        {data.subscribers.map((s) => (
                          <tr key={s.id}>
                            <td className="px-5 py-3 font-medium text-[#141414]">{s.email}</td>
                            <td className="px-5 py-3 text-xs tabular-nums text-[#6B655E]">
                              {new Date(s.createdAt).toLocaleDateString('en-PK')}
                            </td>
                            <td className="px-5 py-3 text-right">
                              <button
                                type="button"
                                aria-label={`Remove ${s.email}`}
                                onClick={() => void handleDeleteSubscriber(s.id)}
                                className="cursor-pointer rounded-lg p-1.5 text-[#6B655E] hover:bg-red-50 hover:text-red-700"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeTab === 'settings' && settingsForm && (
                <form
                  onSubmit={handleSaveSettings}
                  className="max-w-3xl space-y-5 rounded-2xl border border-[#141414]/10 bg-white p-6"
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#141414]">Brand Name</label>
                      <input
                        value={settingsForm.brandName}
                        onChange={(e) => setSettingsForm({ ...settingsForm, brandName: e.target.value })}
                        className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#141414]">Subtitle</label>
                      <input
                        value={settingsForm.brandSubtitle}
                        onChange={(e) => setSettingsForm({ ...settingsForm, brandSubtitle: e.target.value })}
                        className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-[#141414]">Tagline</label>
                      <input
                        value={settingsForm.tagline}
                        onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })}
                        className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#141414]">
                        WhatsApp Business Number
                      </label>
                      <input
                        value={settingsForm.whatsappNumber}
                        onChange={(e) => setSettingsForm({ ...settingsForm, whatsappNumber: e.target.value })}
                        placeholder="03XX-XXXXXXX"
                        className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 font-mono text-sm outline-none focus:border-[#141414]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#141414]">Instagram Handle</label>
                      <input
                        value={settingsForm.instagramHandle}
                        onChange={(e) => setSettingsForm({ ...settingsForm, instagramHandle: e.target.value })}
                        className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#141414]">
                        Free Delivery Threshold (PKR)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={settingsForm.freeDeliveryThresholdPKR}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            freeDeliveryThresholdPKR: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm tabular-nums outline-none focus:border-[#141414]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#141414]">
                        Standard Delivery Fee (PKR)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={settingsForm.standardDeliveryFeePKR}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            standardDeliveryFeePKR: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm tabular-nums outline-none focus:border-[#141414]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-[#141414]">Studio Address</label>
                      <input
                        value={settingsForm.storeAddress}
                        onChange={(e) => setSettingsForm({ ...settingsForm, storeAddress: e.target.value })}
                        className="w-full rounded-xl border border-[#141414]/15 px-3 py-2 text-sm outline-none focus:border-[#141414]"
                      />
                    </div>
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#141414] sm:col-span-2">
                      <input
                        type="checkbox"
                        checked={settingsForm.enablePreloader}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, enablePreloader: e.target.checked })
                        }
                        className="accent-[#141414]"
                      />
                      Enable 2.2s SB OUTFITS preloader on initial storefront load
                    </label>
                  </div>

                  <div className="flex justify-end border-t border-[#141414]/10 pt-4">
                    <button
                      type="submit"
                      disabled={savingSettings}
                      className="cursor-pointer rounded-xl bg-[#141414] px-6 py-2.5 text-sm font-semibold text-[#F6F1EA] disabled:opacity-60"
                    >
                      {savingSettings ? 'Saving...' : 'Save Settings'}
                    </button>
                  </div>
                </form>
              )}
            </>
          ) : null}
        </main>
      </div>
    </div>
  );
}
