import { formatPKR, normalizePakistanPhone } from '../commerce';
import type { Order } from '../types';

export interface WhatsAppRelayResult {
  sent: boolean;
  configured: boolean;
  detail: string;
}

function getRelayConfig(): { baseUrl: string; apiSecret: string } | null {
  const baseUrl = process.env.RAILWAY_WHATSAPP_URL?.trim();
  const apiSecret = process.env.WHATSAPP_API_SECRET?.trim();
  if (!baseUrl || !apiSecret) return null;
  return { baseUrl, apiSecret };
}

function resolveRelayEndpoint(baseUrl: string, pathname: string): URL | null {
  try {
    const base = new URL(baseUrl);
    if (base.protocol !== 'https:' && base.protocol !== 'http:') {
      return null;
    }
    const hostname = base.hostname.toLowerCase();
    // Block link-local cloud metadata endpoints from relay env misconfiguration
    if (hostname === '169.254.169.254' || hostname === 'metadata.google.internal') {
      return null;
    }
    return new URL(pathname, base);
  } catch {
    return null;
  }
}

async function postToRelay(
  pathname: string,
  payload: Record<string, unknown>,
  rawPhone: string
): Promise<WhatsAppRelayResult> {
  const config = getRelayConfig();
  if (!config) {
    return {
      configured: false,
      sent: false,
      detail: 'Railway WhatsApp relay environment variables are not configured.',
    };
  }

  const endpoint = resolveRelayEndpoint(config.baseUrl, pathname);
  if (!endpoint) {
    return {
      configured: false,
      sent: false,
      detail: 'Invalid RAILWAY_WHATSAPP_URL format or scheme.',
    };
  }

  const normalizedPhone = normalizePakistanPhone(rawPhone);
  if (!/^923\d{9}$/.test(normalizedPhone)) {
    return {
      configured: true,
      sent: false,
      detail: 'Invalid Pakistani phone number for WhatsApp delivery.',
    };
  }

  try {
    const res = await fetch(endpoint.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiSecret}`,
        'x-api-secret': config.apiSecret,
      },
      body: JSON.stringify({
        ...payload,
        phone: normalizedPhone,
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      return {
        configured: true,
        sent: false,
        detail: `Relay returned HTTP ${res.status}.`,
      };
    }

    return {
      configured: true,
      sent: true,
      detail: `Sent to ${normalizedPhone}.`,
    };
  } catch {
    return {
      configured: true,
      sent: false,
      detail: 'Could not reach Railway WhatsApp relay.',
    };
  }
}

/**
 * Send a generic WhatsApp text message via the standalone Railway relay.
 * Reads RAILWAY_WHATSAPP_URL and WHATSAPP_API_SECRET strictly from server-side process.env.
 */
export async function sendRailwayWhatsAppMessage(
  rawPhone: string,
  message: string
): Promise<WhatsAppRelayResult> {
  return postToRelay('/send-message', { message }, rawPhone);
}

/**
 * Send a WhatsApp OTP verification code via the Railway relay (/send-otp with /send-message fallback).
 */
export async function sendWhatsAppOtpMessage(
  rawPhone: string,
  code: string,
  expiresMinutes = 5
): Promise<WhatsAppRelayResult> {
  const result = await postToRelay('/send-otp', { code, expiresMinutes }, rawPhone);
  if (result.sent || !result.configured) return result;

  // Fallback for older relay deployments exposing only /send-message
  const fallbackText = [
    '*SBOutfit Hasilpur — Verification Code*',
    '',
    `Your WhatsApp OTP is: *${code}*`,
    `Valid for ${expiresMinutes} minutes. Do not share this code.`,
  ].join('\n');
  return postToRelay('/send-message', { message: fallbackText }, rawPhone);
}

/**
 * Send a rich itemized WhatsApp order confirmation receipt via the Railway relay.
 */
export async function sendWhatsAppOrderConfirmation(
  order: Order
): Promise<WhatsAppRelayResult> {
  const result = await postToRelay(
    '/send-order-confirmation',
    {
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      city: order.city,
      address: order.address,
      items: order.items.map((item) => ({
        name: item.name,
        size: item.size,
        quantity: item.quantity,
        price: item.price,
      })),
      subtotal: order.subtotal,
      discount: order.discount,
      couponCode: order.couponCode,
      shippingFee: order.shippingFee,
      total: order.total,
      paymentMethod: order.paymentMethod,
    },
    order.normalizedPhone
  );

  if (result.sent || !result.configured) return result;

  const summary = [
    `SBOutfit Hasilpur — Order ${order.orderNumber} Confirmed`,
    `Customer: ${order.customerName}`,
    ...order.items.map(
      (i) => `• ${i.name} (${i.size}) x${i.quantity} — ${formatPKR(i.price * i.quantity)}`
    ),
    order.discount > 0
      ? `Discount (${order.couponCode ?? 'COUPON'}): -${formatPKR(order.discount)}`
      : null,
    `Total: ${formatPKR(order.total)} (${order.paymentMethod})`,
    `Delivery City: ${order.city}`,
  ]
    .filter((line): line is string => line !== null)
    .join('\n');

  return postToRelay('/send-message', { message: summary }, order.normalizedPhone);
}
