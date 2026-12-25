import { NextRequest, NextResponse } from 'next/server';
import { requireAdminRequest } from '@/lib/server/auth';
import { mutateStore } from '@/lib/server/store';
import { normalizePakistanPhone, sanitizeUrl } from '@/lib/commerce';
import type { SiteSettings } from '@/lib/types';

export async function PATCH(req: NextRequest) {
  if (!requireAdminRequest(req)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  try {
    const body = (await req.json()) as Partial<Record<keyof SiteSettings, unknown>>;

    const updated = await mutateStore((draft) => {
      const s = draft.settings;
      const setStr = (key: keyof SiteSettings, maxLen = 220) => {
        if (typeof body[key] === 'string') {
          (s as unknown as Record<string, unknown>)[key] = (body[key] as string).trim().slice(0, maxLen);
        }
      };

      setStr('brandName', 60);
      setStr('brandSubtitle', 40);
      setStr('tagline', 120);
      setStr('announcementText', 320);
      setStr('heroTitleItalic', 40);
      setStr('heroTitleMain', 40);
      setStr('heroYear', 12);
      setStr('heroDescription', 360);
      setStr('heroPrimaryCta', 40);
      setStr('heroSecondaryCta', 40);
      setStr('heroSaleBadge', 20);
      setStr('heroSaleLabel', 40);
      setStr('heroWarmthLabel', 40);
      setStr('heroWarmthTitle', 60);
      setStr('heroTrendingLabel', 40);
      setStr('heroTrendingTitle', 60);
      setStr('instagramHandle', 60);
      setStr('storeCity', 60);
      setStr('storeAddress', 180);
      setStr('ratingScore', 10);
      setStr('customerCountLabel', 60);

      if (typeof body.heroImage === 'string') {
        s.heroImage = sanitizeUrl(body.heroImage, '/images/hero-winter-model.jpg');
      }
      if (typeof body.whatsappNumber === 'string') {
        const normalized = normalizePakistanPhone(body.whatsappNumber);
        if (normalized) s.whatsappNumber = normalized;
      }
      if (
        typeof body.freeDeliveryThresholdPKR === 'number' &&
        Number.isFinite(body.freeDeliveryThresholdPKR)
      ) {
        s.freeDeliveryThresholdPKR = Math.max(0, Math.round(body.freeDeliveryThresholdPKR));
      }
      if (
        typeof body.standardDeliveryFeePKR === 'number' &&
        Number.isFinite(body.standardDeliveryFeePKR)
      ) {
        s.standardDeliveryFeePKR = Math.max(0, Math.round(body.standardDeliveryFeePKR));
      }
      if (typeof body.enablePreloader === 'boolean') {
        s.enablePreloader = body.enablePreloader;
      }

      return s;
    });

    return NextResponse.json({ settings: updated });
  } catch (err) {
    console.error('PATCH /api/admin/settings failed:', err);
    return NextResponse.json({ error: 'Unable to save settings.' }, { status: 500 });
  }
}
