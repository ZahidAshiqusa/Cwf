# SBOutfit Hasilpur — Railway WhatsApp Relay

Standalone WhatsApp Web relay service for automated order confirmations, OTP verification codes, and admin dispatch messages.

## Deploy on Railway

1. Create a new Railway service connected to this repository.
2. In **Service Settings -> Source**, set **Root Directory** to `railway`.
3. Add a **Persistent Volume** mounted at `/data` (so your WhatsApp login stays connected across redeploys).
4. In **Variables**, set:
   - `WHATSAPP_API_SECRET`: a long random secret string.
   - `WHATSAPP_AUTH_DIR`: `/data/auth`
5. Deploy the service and copy its generated HTTPS URL.
6. Set the same `WHATSAPP_API_SECRET` and `RAILWAY_WHATSAPP_URL` in your Next.js storefront environment variables.

## Pair WhatsApp Web

Call `GET /qr` with header `x-api-secret: <WHATSAPP_API_SECRET>` to retrieve the pairing QR data URL, scan it from WhatsApp **Linked Devices**, and verify `GET /health` returns `"connected": true`.

## Endpoints

- `GET /health` — Public Railway healthcheck (`{ ok, connected, hasPendingQr }`)
- `GET /status` — Protected connection status
- `GET /qr` — Protected pairing QR code (`qrDataUrl`)
- `POST /send-message` — Protected generic text message (`{ phone, message }`)
- `POST /send-otp` — Protected OTP delivery (`{ phone, code, expiresMinutes }`)
- `POST /send-order-confirmation` — Protected itemized receipt delivery
- `POST /disconnect` — Protected session reset to pair a new phone
