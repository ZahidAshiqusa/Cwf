import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatPKR,
  normalizePakistanPhone,
  isValidPakistanPhone,
  sanitizeUrl,
  buildWhatsAppOrderUrl,
  validateCouponForSubtotal,
  calculatePublicCouponDiscount,
  getPublicActiveCoupons,
  calculateCartTotals,
  filterAndSortProducts,
} from './commerce';
import type { Coupon, Product } from './types';

test('formatPKR formats integer prices with rupee sign and commas', () => {
  assert.equal(formatPKR(6500), '₨ 6,500');
  assert.equal(formatPKR(140000), '₨ 140,000');
  assert.equal(formatPKR(0), '₨ 0');
  assert.equal(formatPKR(-500), '₨ 0');
});

test('normalizePakistanPhone normalizes Pakistani mobile formats to 923XX', () => {
  assert.equal(normalizePakistanPhone('0300-1234567'), '923001234567');
  assert.equal(normalizePakistanPhone('0312 9876543'), '923129876543');
  assert.equal(normalizePakistanPhone('+92 321 4455667'), '923214455667');
  assert.equal(normalizePakistanPhone('3001234567'), '923001234567');
  assert.equal(isValidPakistanPhone('0300-1234567'), true);
  assert.equal(isValidPakistanPhone('12345'), false);
});

test('sanitizeUrl allows safe web and relative URLs and blocks script schemes', () => {
  assert.equal(sanitizeUrl('https://sboutfit.pk/look'), 'https://sboutfit.pk/look');
  assert.equal(sanitizeUrl('/images/product-cloud-puffer.jpg'), '/images/product-cloud-puffer.jpg');
  assert.equal(sanitizeUrl('#collection'), '#collection');
  assert.equal(sanitizeUrl('javascript:alert(1)', '#'), '#');
  assert.equal(sanitizeUrl('data:text/html,<script>', '#'), '#');
});

test('buildWhatsAppOrderUrl embeds normalized phone and PKR price', () => {
  const url = buildWhatsAppOrderUrl({
    businessPhone: '0300-5551234',
    productName: 'Cloud Puffer Jacket',
    size: 'L',
    color: 'Obsidian Black',
    price: 8900,
  });
  assert.ok(url.startsWith('https://wa.me/923005551234?text='));
  assert.ok(decodeURIComponent(url).includes('Cloud Puffer Jacket'));
  assert.ok(decodeURIComponent(url).includes('₨ 8,900'));
});

test('validateCouponForSubtotal handles percentage, fixed, expiry, min order, and cap', () => {
  const pctCoupon: Coupon = {
    id: 'c1',
    code: 'WINTER10',
    description: '10% off winter',
    discountType: 'percentage',
    discountValue: 10,
    minOrderPKR: 5000,
    maxUses: 100,
    usedCount: 5,
    expiresAt: '2030-01-01',
    active: true,
  };
  assert.equal(validateCouponForSubtotal(pctCoupon, 4000).valid, false);
  assert.equal(validateCouponForSubtotal(pctCoupon, 10000).discountAmount, 1000);

  const expiredCoupon: Coupon = { ...pctCoupon, expiresAt: '2020-01-01' };
  assert.equal(validateCouponForSubtotal(expiredCoupon, 10000).valid, false);

  const fixedCoupon: Coupon = {
    ...pctCoupon,
    discountType: 'fixed',
    discountValue: 1500,
  };
  assert.equal(validateCouponForSubtotal(fixedCoupon, 6000).discountAmount, 1500);
});

test('scoped coupons discount only matching category or product items and cap fixed amounts', () => {
  const pufferPct: Coupon = {
    id: 'c-puffer',
    code: 'PUFFER15',
    description: '15% off puffers',
    discountType: 'percentage',
    discountValue: 15,
    minOrderPKR: 0,
    maxUses: 50,
    usedCount: 0,
    expiresAt: '2027-03-31',
    active: true,
    scope: 'categories',
    applicableCategories: ['Puffer Jackets'],
  };

  const mixedItems = [
    { productId: 'p1', category: 'Puffer Jackets' as const, price: 8900, quantity: 1 },
    { productId: 'h1', category: 'Hoodies' as const, price: 4200, quantity: 1 },
  ];
  const pufferResult = validateCouponForSubtotal(
    pufferPct,
    13100,
    Date.parse('2027-03-31T18:00:00Z'),
    mixedItems
  );
  assert.equal(pufferResult.valid, true);
  assert.equal(pufferResult.eligibleSubtotal, 8900);
  assert.equal(pufferResult.discountAmount, 1335); // 15% of 8900 only

  // After end-of-day UTC expiry, coupon expires cleanly
  const afterExpiry = validateCouponForSubtotal(
    pufferPct,
    8900,
    Date.parse('2027-04-01T00:01:00Z'),
    mixedItems
  );
  assert.equal(afterExpiry.valid, false);

  // Only hoodie in bag -> rejected cleanly
  const hoodieOnly = validateCouponForSubtotal(
    pufferPct,
    4200,
    Date.parse('2027-01-10T00:00:00Z'),
    [{ productId: 'h1', category: 'Hoodies', price: 4200, quantity: 1 }]
  );
  assert.equal(hoodieOnly.valid, false);

  // Product-scoped fixed PKR coupon capped at matching item subtotal
  const itemFixed: Coupon = {
    id: 'c-item',
    code: 'BEANIE2000',
    description: 'Flat off beanie',
    discountType: 'fixed',
    discountValue: 2000,
    minOrderPKR: 0,
    maxUses: 10,
    usedCount: 0,
    expiresAt: '',
    active: true,
    scope: 'products',
    applicableProductIds: ['b1'],
  };
  const fixedRes = validateCouponForSubtotal(itemFixed, 10550, Date.now(), [
    { productId: 'p1', category: 'Puffer Jackets', price: 8900, quantity: 1 },
    { productId: 'b1', category: 'Accessories', price: 1650, quantity: 1 },
  ]);
  assert.equal(fixedRes.valid, true);
  assert.equal(fixedRes.discountAmount, 1650); // capped at beanie price

  // Public coupon projection hides internal fields and filters inactive/maxed/expired
  const pub = getPublicActiveCoupons(
    [
      pufferPct,
      { ...itemFixed, active: false },
      { ...pufferPct, id: 'c-max', code: 'FULL', usedCount: 50, maxUses: 50 },
    ],
    Date.parse('2027-01-10T00:00:00Z')
  );
  assert.equal(pub.length, 1);
  assert.equal(pub[0].code, 'PUFFER15');
  assert.equal('usedCount' in pub[0], false);

  // Live recalculation scales percentage discount with quantity changes
  const qtyTwo = calculatePublicCouponDiscount(
    pub[0],
    [{ productId: 'p1', category: 'Puffer Jackets', price: 8900, quantity: 2 }],
    Date.parse('2027-01-10T00:00:00Z')
  );
  assert.equal(qtyTwo.discountAmount, 2670);
});

test('calculateCartTotals grants free delivery in Hasilpur or above threshold', () => {
  const hasilpur = calculateCartTotals({
    items: [{ price: 4200, quantity: 1 }],
    freeDeliveryThresholdPKR: 8000,
    standardDeliveryFeePKR: 350,
    city: 'Hasilpur',
  });
  assert.equal(hasilpur.shippingFee, 0);
  assert.equal(hasilpur.total, 4200);

  const outsideLow = calculateCartTotals({
    items: [{ price: 4200, quantity: 1 }],
    freeDeliveryThresholdPKR: 8000,
    standardDeliveryFeePKR: 350,
    city: 'Lahore',
  });
  assert.equal(outsideLow.shippingFee, 350);
  assert.equal(outsideLow.total, 4550);
});

test('filterAndSortProducts filters by category, sale status, search, and sorts by price', () => {
  const sample: Product[] = [
    {
      id: '1',
      slug: 'a',
      name: 'Cloud Puffer',
      category: 'Puffer Jackets',
      price: 8900,
      compareAtPrice: 12000,
      rating: 4.9,
      reviewsCount: 40,
      badge: 'Sale',
      colorName: 'Black',
      colorHex: '#141414',
      sizes: ['M', 'L'],
      stock: 5,
      fabric: 'Matte Nylon',
      warmthRating: '-10°C',
      description: 'Warm puffer',
      image: '/images/product-cloud-puffer.jpg',
      visualType: 'photo',
      featured: true,
      trending: true,
      active: true,
      createdAt: '2026-01-01',
    },
    {
      id: '2',
      slug: 'b',
      name: 'Fleece Hoodie',
      category: 'Hoodies',
      price: 4200,
      rating: 4.6,
      reviewsCount: 15,
      badge: 'New',
      colorName: 'Sand',
      colorHex: '#D8C7B2',
      sizes: ['S', 'M'],
      stock: 10,
      fabric: 'Brushed Fleece',
      warmthRating: '0°C',
      description: 'Cozy hoodie',
      image: '/images/product-cream-hoodie.jpg',
      visualType: 'photo',
      featured: false,
      trending: false,
      active: true,
      createdAt: '2026-01-02',
    },
  ];

  const puffers = filterAndSortProducts(sample, {
    category: 'Puffer Jackets',
    sort: 'featured',
  });
  assert.equal(puffers.length, 1);
  assert.equal(puffers[0].name, 'Cloud Puffer');

  const asc = filterAndSortProducts(sample, {
    category: 'All',
    sort: 'price-asc',
  });
  assert.equal(asc[0].name, 'Fleece Hoodie');
  assert.equal(asc[1].name, 'Cloud Puffer');

  const onSale = filterAndSortProducts(sample, {
    category: 'All',
    sort: 'featured',
    saleOnly: true,
  });
  assert.equal(onSale.length, 1);
});
