import 'server-only';
import { db } from './db';

export type ContactConfig = {
  serviceId: string;
  templateId: string;
  publicKey: string;
};

export async function savedContactSettings() {
  return db.contactSettings.findUnique({ where: { id: 'default' } });
}

/** Admin-saved EmailJS keys, falling back to the NEXT_PUBLIC_EMAILJS_* env vars. */
export async function contactConfig(): Promise<ContactConfig | null> {
  const saved = await savedContactSettings();
  if (saved)
    return {
      serviceId: saved.serviceId,
      templateId: saved.templateId,
      publicKey: saved.publicKey,
    };
  const serviceId = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID;
  const templateId = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID;
  const publicKey = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;
  return serviceId && templateId && publicKey
    ? { serviceId, templateId, publicKey }
    : null;
}
