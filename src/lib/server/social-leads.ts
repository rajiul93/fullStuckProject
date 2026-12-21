import 'server-only';
import { Prisma } from '@prisma/client';
import { db } from './db';
import { HttpError } from './http';
import { outreachStatusSchema, socialLeadSchema } from '../social-leads';

/** Social media leads. Admin-only callers (the API routes). */

export function listSocialLeads() {
  return db.socialLead.findMany({ orderBy: [{ potential: 'asc' }, { createdAt: 'asc' }, { name: 'asc' }] });
}

async function uniqueUrl<T>(write: Promise<T>) {
  try {
    return await write;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')
      throw new HttpError(409, 'এই পেজের লিংক আগে থেকেই তালিকায় আছে।');
    throw error;
  }
}

export async function createSocialLead(body: unknown) {
  return uniqueUrl(db.socialLead.create({ data: socialLeadSchema.parse(body) }));
}

export async function updateSocialLead(id: string, body: unknown) {
  return uniqueUrl(db.socialLead.update({ where: { id }, data: socialLeadSchema.parse(body) }));
}

export async function setOutreachStatus(id: string, body: unknown) {
  return db.socialLead.update({ where: { id }, data: outreachStatusSchema.parse(body) });
}

export async function deleteSocialLead(id: string) {
  await db.socialLead.delete({ where: { id } });
}

/** Puts the lead on the clients board, in the Lead step, once. It stays in this list, linked to the deal. */
export async function sendToClients(id: string) {
  return db.$transaction(async (tx) => {
    // Lock the row, so two quick clicks cannot make two deals.
    await tx.$queryRaw`SELECT "id" FROM "SocialLead" WHERE "id" = ${id} FOR UPDATE`;
    const lead = await tx.socialLead.findUnique({ where: { id } });
    if (!lead) throw new HttpError(404, 'এই lead-টা পাওয়া যায়নি।');
    if (lead.dealId) throw new HttpError(409, 'এই lead আগেই Clients-এ পাঠানো হয়েছে।');
    const summary = [
      `Niche: ${lead.niche}`,
      `পেজ: ${lead.profileUrl}`,
      lead.whatsapp && `WhatsApp: ${lead.whatsapp}`,
      lead.followers && `ফলোয়ার: ${lead.followers}`,
      lead.area && `এলাকা: ${lead.area}`,
      lead.note && `নোট: ${lead.note}`,
    ];
    const deal = await tx.deal.create({
      data: {
        title: `${lead.name} - ওয়েবসাইট`,
        clientName: lead.name,
        clientEmail: lead.email,
        clientPhone: lead.phone ?? lead.whatsapp,
        source: lead.platform,
        summary: summary.filter(Boolean).join('\n'),
        notes: { create: { text: 'Social Media Leads থেকে পাঠানো হলো।' } },
      },
      select: { id: true },
    });
    await tx.socialLead.update({ where: { id }, data: { dealId: deal.id } });
    return deal;
  });
}
