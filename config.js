// Settings for the in-world pages.
// WEBHOOK_URL: Trey's own email service (Cloudflare Worker "ittrey-email", which sends through Resend). While it's empty, the cart page
// shows "Sending isn't connected yet" instead of sending.
// Old GoHighLevel address, replaced 2026-12-31, for rollback only (it also needs the old cart.html): https://services.leadconnectorhq.com/hooks/KxdTTAqYQSs6gguiisI5/webhook-trigger/5b0c5e41-4b8d-496a-9009-365aacf4e0dc
export const WEBHOOK_URL = "https://ittrey-email.t-trey80.workers.dev/";
export const STORE_NAME = "Amazon VR Store (fan-made)";
