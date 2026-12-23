import { z } from 'zod';
import { CURRENCIES, type DealStatus } from './deals';
import { richText } from './rich-text';

/**
 * Client portal (owner, 2026-12-20): a client signs in at /client and sees their own proposals.
 * Shared by the server and the pages.
 */

/** Steps a client can see. Lead and "কথা হয়েছে" stay private to the owner; so does cancelled. */
export const CLIENT_VISIBLE_STATUSES: DealStatus[] = ['proposal', 'confirmed', 'in_progress', 'delivered'];

/** What the client sees for each step (in English: clients may not read Bengali). */
export const CLIENT_STATUS_LABEL: Partial<Record<DealStatus, string>> = {
  proposal: 'Proposal ready',
  confirmed: 'Confirmed',
  in_progress: 'In progress',
  delivered: 'Delivered',
};

export const EDIT_REQUEST_LABEL = {
  pending: 'অপেক্ষায়',
  approved: 'Approve করা, ক্লায়েন্ট এডিট করতে পারবে',
  declined: 'না করা হয়েছে',
  submitted: 'Review বাকি',
  done: 'Review করে apply করা হয়েছে',
  rejected: 'Review করে বাতিল করা হয়েছে',
} as const;

export const CLIENT_EDIT_REQUEST_LABEL = {
  pending: 'Waiting',
  approved: 'Approved',
  declined: 'Not approved',
  submitted: 'Waiting for review',
  done: 'Accepted',
  rejected: 'Not accepted',
} as const;

/** Background colours of the owner's review marks (dark theme): added, removed, formatting changed. */
export const CHANGE_COLORS = { added: '#14532d', removed: '#7f1d1d', restyled: '#713f12' };

export const clientLoginSchema = z.object({
  email: z
    .email()
    .max(254)
    .transform((value) => value.trim().toLowerCase()),
  password: z.string().min(1).max(200),
});

export const decideEditRequestSchema = z.object({
  action: z.enum(['approve', 'decline', 'apply', 'reject']),
});

export const changePasswordSchema = z.object({
  current: z.string().min(1).max(200),
  next: z.string().min(8, 'The new password needs at least 8 characters.').max(200),
});

/** The whole proposal a client may edit and send for review (not the owner's own status). */
export const clientProposalSchema = z.object({
  price: z.number().min(0).max(1e10).nullable(),
  currency: z.enum(CURRENCIES),
  advancePercent: z.number().int().min(0).max(100).nullable(),
  deadline: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'The deadline date is not valid.')
    .nullable(),
  content: z.string().max(1_000_000),
  /** What they changed, in their words (optional). */
  note: z
    .string()
    .trim()
    .max(2000)
    .optional()
    .transform((value) => value || null),
});
export type ClientProposalInput = z.input<typeof clientProposalSchema>;

/** The client's review: 1–5 stars, their words, and optionally a picture they uploaded for it. */
export const reviewSchema = z.object({
  rating: z.number().int().min(1, 'Please choose a star rating.').max(5),
  text: z.string().trim().min(1, 'Please write a few words.').max(2000),
  imageUrl: z.url().max(2000).nullable(),
});
export type ReviewInput = z.input<typeof reviewSchema>;

/** The client's answers, sent together: only the ones they filled in or changed. */
export const answersSchema = z.object({
  answers: z
    .array(z.object({ id: z.string().min(1).max(60), answer: richText(8000, 'Please write an answer.') }))
    .min(1, 'Please answer at least one question.')
    .max(100),
});
