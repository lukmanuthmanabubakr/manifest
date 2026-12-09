import { createHmac } from 'node:crypto';
import { logger } from './logger.js';

export type WebhookEvent = 'shipment.needs_review' | 'shipment.approved';

// Never throws. A broken receiver must not break the review flow.
export async function sendWebhook(event: WebhookEvent, data: Record<string, unknown>) {
  const url = process.env.WEBHOOK_URL;
  if (!url) return false;

  const body = JSON.stringify({ event, sentAt: new Date().toISOString(), data });
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Manifest-Event': event,
  };
  const secret = process.env.WEBHOOK_SECRET;
  if (secret) {
    headers['X-Manifest-Signature'] = createHmac('sha256', secret).update(body).digest('hex');
  }

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body,
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      logger.warn({ event, status: res.status }, 'webhook rejected by receiver');
      return false;
    }
    return true;
  } catch (err) {
    logger.warn({ err, event }, 'webhook failed');
    return false;
  }
}