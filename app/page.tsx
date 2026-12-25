import { getPublicActiveCoupons } from '@/lib/commerce';
import { readStore } from '@/lib/server/store';
import { StorefrontClient } from '@/components/storefront/StorefrontClient';

export const dynamic = 'force-dynamic';

export default async function HomePage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const store = await readStore();
  const params = searchParams ? await searchParams : {};
  const autostart = params?.autostart === '1';

  const activeProducts = store.products.filter((p) => p.active);
  const activeBanners = store.banners
    .filter((b) => b.active)
    .sort((a, b) => a.order - b.order);
  const activeCoupons = getPublicActiveCoupons(store.coupons);

  return (
    <StorefrontClient
      initialProducts={activeProducts}
      initialBanners={activeBanners}
      initialSettings={store.settings}
      initialCoupons={activeCoupons}
      autostart={autostart}
    />
  );
}
