import { z } from 'zod';

/** Social media leads: businesses found for cold outreach. Shared by the server, the page and the import script. */

/** Where a lead was found. "Other" also covers any older value outside this list. */
export const PLATFORMS = ['Facebook', 'Instagram', 'TikTok', 'LinkedIn', 'Twitter', 'Other'] as const;
export type Platform = (typeof PLATFORMS)[number];

export const POTENTIALS = ['high', 'medium', 'low'] as const;
export type Potential = (typeof POTENTIALS)[number];
export const POTENTIAL_INFO: Record<Potential, { label: string; badge: string }> = {
  high: { label: 'উচ্চ', badge: 'bg-emerald-400/15 text-emerald-300' },
  medium: { label: 'মাঝারি', badge: 'bg-amber-400/15 text-amber-300' },
  low: { label: 'কম', badge: 'bg-slate-400/15 text-slate-300' },
};

export const OUTREACH_STATUSES = ['new', 'messaged', 'replied', 'not_interested'] as const;
export type OutreachStatus = (typeof OUTREACH_STATUSES)[number];
export const OUTREACH_LABEL: Record<OutreachStatus, string> = {
  new: 'নতুন',
  messaged: 'মেসেজ দিয়েছি',
  replied: 'উত্তর দিয়েছে',
  not_interested: 'আগ্রহী না',
};

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => value || null);

export const socialLeadSchema = z.object({
  name: z.string().trim().min(1, 'নাম দাও।').max(120),
  niche: z.string().trim().min(1, 'Niche দাও।').max(60),
  platform: z.enum(PLATFORMS).default('Facebook'),
  profileUrl: z.url({ protocol: /^https?$/, error: 'পেজের লিংক ঠিক নেই।' }).max(500),
  phone: optionalText(40),
  whatsapp: optionalText(40),
  email: z
    .string()
    .trim()
    .max(254)
    .optional()
    .refine((value) => !value || z.email().safeParse(value).success, 'ইমেইল ঠিক নেই।')
    .transform((value) => value || null),
  followers: optionalText(20),
  area: optionalText(120),
  lastPost: optionalText(80),
  note: optionalText(2000),
  potential: z.enum(POTENTIALS).default('medium'),
});
export type SocialLeadInput = z.input<typeof socialLeadSchema>;

export const outreachStatusSchema = z.object({ status: z.enum(OUTREACH_STATUSES) });

/** wa.me link for a number, or null when the text holds no number. Local 01… numbers are Bangladeshi. */
export function whatsappLink(value: string | null) {
  const digits = value?.replace(/\D/g, '') ?? '';
  if (digits.length < 10) return null;
  return `https://wa.me/${digits.startsWith('01') ? `88${digits}` : digits}`;
}
