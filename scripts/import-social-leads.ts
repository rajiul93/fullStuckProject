import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { db } from '../src/lib/server/db';
import { socialLeadSchema, type Platform, type Potential } from '../src/lib/social-leads';

// pnpm leads:import <file.csv> <niche>. Leads whose page link is already saved are skipped, never changed.
const [file, niche] = process.argv.slice(2);
if (!file || !niche) throw new Error('Usage: pnpm leads:import <file.csv> <niche>');

/** Quoted CSV to rows (commas, quotes and line breaks inside quotes included). */
function parseCsv(text: string) {
  const rows: string[][] = [[]];
  for (const [, quoted, plain, end] of text.matchAll(/(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r?\n|$)/g)) {
    rows.at(-1)!.push(quoted === undefined ? plain : quoted.replaceAll('""', '"'));
    if (end === '') break;
    if (end !== ',') rows.push([]);
  }
  return rows.filter((row) => row.some(Boolean));
}

const POTENTIAL: Record<string, Potential> = { উচ্চ: 'high', মাঝারি: 'medium', কম: 'low' };
const [header, ...rows] = parseCsv(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const data = rows.map((row) => {
  const cell = (name: string) => row[header.indexOf(name)] ?? '';
  return socialLeadSchema.parse({
    name: cell('পেজের নাম'),
    niche,
    platform: (cell('Platform') || undefined) as Platform | undefined,
    profileUrl: cell('লিংক') || cell('Facebook লিংক'),
    phone: cell('ফোন'),
    whatsapp: cell('WhatsApp'),
    email: cell('ইমেইল'),
    followers: cell('ফলোয়ার'),
    area: cell('এলাকা'),
    lastPost: cell('সর্বশেষ দেখা পোস্ট'),
    note: cell('নোট'),
    potential: POTENTIAL[cell('সম্ভাবনা')],
  });
});

db.socialLead
  .createMany({ data, skipDuplicates: true })
  .then(({ count }) => console.log(`${count} added, ${data.length - count} already there.`))
  .catch((error: unknown) => {
    console.error('Lead import failed:', error instanceof Error ? error.name : 'UnknownError');
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
