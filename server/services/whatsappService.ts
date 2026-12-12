import { buildWhatsAppUrl } from '../../shared/validation.js';

export interface WhatsAppSendResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export function isWhatsAppCloudConfigured(): boolean {
  return Boolean(
    process.env.WHATSAPP_API_TOKEN?.trim() &&
      process.env.WHATSAPP_PHONE_NUMBER_ID?.trim(),
  );
}

/**
 * Sends a WhatsApp message via Meta WhatsApp Business Cloud API when credentials exist.
 * Never fakes delivery if credentials are absent.
 */
export async function sendWhatsAppCloudMessage(params: {
  recipientPhone10: string;
  textMessage: string;
  templateName?: string;
}): Promise<WhatsAppSendResult> {
  const token = process.env.WHATSAPP_API_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const version = process.env.WHATSAPP_API_VERSION?.trim() || 'v21.0';

  if (!token || !phoneNumberId) {
    return {
      success: false,
      error: 'WhatsApp Business Cloud API credentials are not configured.',
    };
  }

  const to = `91${params.recipientPhone10.replace(/\D/g, '').slice(-10)}`;
  const endpoint = `https://graph.facebook.com/${version}/${phoneNumberId}/messages`;

  const body = params.templateName
    ? {
        messaging_product: 'whatsapp',
        to,
        type: 'template',
        template: {
          name: params.templateName,
          language: { code: 'en' },
        },
      }
    : {
        messaging_product: 'whatsapp',
        to,
        type: 'text',
        text: { body: params.textMessage },
      };

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const data = (await response.json()) as {
      messages?: Array<{ id: string }>;
      error?: { message?: string };
    };

    if (!response.ok || !data.messages?.[0]?.id) {
      return {
        success: false,
        error: data.error?.message || `Cloud API HTTP ${response.status}`,
      };
    }

    return {
      success: true,
      messageId: data.messages[0].id,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Network error calling WhatsApp Cloud API',
    };
  }
}

export function generateClickToWhatsAppLinks(
  recipients: Array<{ id: number; name: string; phone: string }>,
  greetingMessage: string,
  promoOffer: string,
) {
  const fullText = promoOffer
    ? `${greetingMessage}\n\nSpecial Offer: ${promoOffer}`
    : greetingMessage;

  return recipients.map((r) => ({
    id: r.id,
    name: r.name,
    phone: r.phone,
    personalizedMessage: `Namaste ${r.name}! ${fullText}`,
    whatsappUrl: buildWhatsAppUrl(r.phone, `Namaste ${r.name}! ${fullText}`),
  }));
}
