'use client';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { ArrowUpRight, Pencil, Plus, Search, Send, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  OUTREACH_LABEL,
  OUTREACH_STATUSES,
  PLATFORMS,
  POTENTIAL_INFO,
  POTENTIALS,
  whatsappLink,
  type OutreachStatus,
  type Platform,
  type Potential,
} from '@/lib/social-leads';
import { adminApi } from './api';
import { fieldClass } from './deal-form';

type Lead = {
  id: string;
  name: string;
  niche: string;
  platform: Platform;
  profileUrl: string;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  followers: string | null;
  area: string | null;
  lastPost: string | null;
  note: string | null;
  potential: Potential;
  status: OutreachStatus;
  dealId: string | null;
};

const TEXT_FIELDS = [
  { key: 'name', label: 'পেজের নাম *', max: 120 },
  { key: 'niche', label: 'Niche *', max: 60, placeholder: 'যেমন: Cosmetics' },
  { key: 'profileUrl', label: 'পেজের লিংক *', max: 500, type: 'url' },
  { key: 'phone', label: 'ফোন', max: 40 },
  { key: 'whatsapp', label: 'WhatsApp', max: 40 },
  { key: 'email', label: 'ইমেইল', max: 254, type: 'email' },
  { key: 'followers', label: 'ফলোয়ার', max: 20 },
  { key: 'area', label: 'এলাকা', max: 120 },
  { key: 'lastPost', label: 'সর্বশেষ পোস্ট', max: 80 },
] as const;
type Fields = Record<(typeof TEXT_FIELDS)[number]['key'] | 'note', string> & { platform: Platform; potential: Potential };

const toFields = (lead?: Lead): Fields => ({
  name: lead?.name ?? '',
  niche: lead?.niche ?? '',
  platform: lead?.platform ?? 'Facebook',
  profileUrl: lead?.profileUrl ?? '',
  phone: lead?.phone ?? '',
  whatsapp: lead?.whatsapp ?? '',
  email: lead?.email ?? '',
  followers: lead?.followers ?? '',
  area: lead?.area ?? '',
  lastPost: lead?.lastPost ?? '',
  note: lead?.note ?? '',
  potential: lead?.potential ?? 'medium',
});

function LeadForm({ lead, busy, onSubmit, onCancel }: { lead?: Lead; busy: boolean; onSubmit: (fields: Fields) => void; onCancel: () => void }) {
  const [fields, setFields] = useState(() => toFields(lead));
  const set = (key: keyof Fields) => (event: { target: { value: string } }) =>
    setFields((current) => ({ ...current, [key]: event.target.value }));
  return (
    <form
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        onSubmit(fields);
      }}
      className="space-y-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {TEXT_FIELDS.map((field) => (
          <label key={field.key} className="block space-y-1.5">
            <span className="text-sm font-medium">{field.label}</span>
            <input
              type={'type' in field ? field.type : 'text'}
              value={fields[field.key]}
              onChange={set(field.key)}
              required={field.label.endsWith('*')}
              maxLength={field.max}
              placeholder={'placeholder' in field ? field.placeholder : undefined}
              className={fieldClass}
            />
          </label>
        ))}
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">Platform</span>
          <select value={fields.platform} onChange={set('platform')} className={fieldClass}>
            {PLATFORMS.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">সম্ভাবনা</span>
          <select value={fields.potential} onChange={set('potential')} className={fieldClass}>
            {POTENTIALS.map((value) => (
              <option key={value} value={value}>{POTENTIAL_INFO[value].label}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">নোট</span>
        <textarea value={fields.note} onChange={set('note')} maxLength={2000} rows={3} className={fieldClass} />
      </label>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="rounded-lg border border-border px-4 py-2 text-sm">বাদ দাও</button>
        <button disabled={busy} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50">সেভ করো</button>
      </div>
    </form>
  );
}

/** Social media leads: businesses found for cold outreach, sent on to Clients once a talk starts. */
export default function SocialLeads() {
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [platform, setPlatform] = useState<Platform | ''>('');
  const [niche, setNiche] = useState('');
  const [status, setStatus] = useState('');
  const [editing, setEditing] = useState<Lead | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Lead | null>(null);
  const [busy, setBusy] = useState('');

  const load = useCallback(() => {
    adminApi<{ leads: Lead[] }>('/api/admin/social-leads')
      .then((data) => {
        setLeads(data.leads);
        setError('');
      })
      .catch((e: Error) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const niches = useMemo(() => [...new Set((leads ?? []).map((lead) => lead.niche))].sort(), [leads]);
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (leads ?? []).filter(
      (lead) =>
        (!platform || lead.platform === platform) &&
        (!niche || lead.niche === niche) &&
        (!status || lead.status === status) &&
        (!q || [lead.name, lead.phone, lead.whatsapp, lead.email, lead.area].some((value) => value?.toLowerCase().includes(q))),
    );
  }, [leads, query, platform, niche, status]);

  /** Runs one change, with its message, and reloads the list. */
  async function run(key: string, action: () => Promise<unknown>, message: string) {
    setBusy(key);
    try {
      await action();
      toast.success(message);
      load();
      return true;
    } catch (e) {
      toast.error((e as Error).message);
      return false;
    } finally {
      setBusy('');
    }
  }

  async function save(fields: Fields) {
    const id = editing !== 'new' && editing?.id;
    const saved = await run(
      'form',
      () => adminApi(`/api/admin/social-leads${id ? `/${id}` : ''}`, { method: id ? 'PUT' : 'POST', body: JSON.stringify(fields) }),
      id ? 'সেভ হলো' : 'Lead যোগ হলো',
    );
    if (saved) setEditing(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Social Media Leads</h1>
          <p className="text-sm text-muted-foreground">Cold outreach-এর তালিকা। কথা শুরু হলে Clients-এ পাঠাও।</p>
        </div>
        <button type="button" onClick={() => setEditing('new')} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
          <Plus size={16} /> নতুন lead
        </button>
      </div>

      {error && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}

      <div role="group" aria-label="Platform" className="flex flex-wrap gap-2">
        {(['', ...PLATFORMS] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={platform === value}
            onClick={() => setPlatform(value)}
            className={`rounded-full border px-3 py-1.5 text-sm ${platform === value ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground hover:text-foreground'}`}
          >
            {value || 'সব'} <span className="text-xs opacity-70">{(leads ?? []).filter((lead) => !value || lead.platform === value).length}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="relative w-full max-w-xs">
          <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="নাম, ফোন, ইমেইল বা এলাকা খোঁজো" aria-label="Lead খোঁজো" className={`${fieldClass} pl-8`} />
        </label>
        <select value={niche} onChange={(e) => setNiche(e.target.value)} aria-label="Niche" className={`${fieldClass} !w-auto`}>
          <option value="">সব niche</option>
          {niches.map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="অবস্থা" className={`${fieldClass} !w-auto`}>
          <option value="">সব অবস্থা</option>
          {OUTREACH_STATUSES.map((value) => (
            <option key={value} value={value}>{OUTREACH_LABEL[value]}</option>
          ))}
        </select>
        {leads && <span className="text-sm text-muted-foreground">{visible.length}টা lead</span>}
      </div>

      {!leads && !error && <p role="status" className="text-sm text-muted-foreground">লোড হচ্ছে…</p>}
      {leads && (
        <div className="relative overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full min-w-[60rem] text-left text-sm">
            <thead className="border-b border-border text-xs text-muted-foreground">
              <tr>
                {['পেজ', 'যোগাযোগ', 'ফলোয়ার', 'সম্ভাবনা', 'নোট', 'অবস্থা', ''].map((heading, index) => (
                  <th key={index} scope="col" className="px-3 py-3 font-medium">{heading || <span className="sr-only">কাজ</span>}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((lead) => {
                const wa = whatsappLink(lead.whatsapp);
                return (
                  <tr key={lead.id} className="border-b border-border align-top last:border-0">
                    <td className="max-w-56 px-3 py-3">
                      <a href={lead.profileUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-1 font-medium hover:underline">
                        {lead.name} <ArrowUpRight size={14} className="mt-0.5 shrink-0" />
                      </a>
                      <p className="text-xs text-muted-foreground">{[lead.niche, lead.platform, lead.area].filter(Boolean).join(' · ')}</p>
                    </td>
                    <td className="space-y-0.5 px-3 py-3">
                      {lead.phone && <a href={`tel:${lead.phone.replace(/[^\d+]/g, '')}`} className="block whitespace-nowrap hover:underline">{lead.phone}</a>}
                      {lead.whatsapp &&
                        (wa ? (
                          <a href={wa} target="_blank" rel="noopener noreferrer" className="block whitespace-nowrap text-emerald-300 hover:underline">
                            WhatsApp{lead.whatsapp === lead.phone ? '' : ` ${lead.whatsapp}`}
                          </a>
                        ) : (
                          <span className="block text-xs text-muted-foreground">{lead.whatsapp}</span>
                        ))}
                      {lead.email && <a href={`mailto:${lead.email}`} className="block text-xs text-muted-foreground hover:underline">{lead.email}</a>}
                      {!lead.phone && !lead.whatsapp && !lead.email && <span className="text-muted-foreground">—</span>}
                    </td>
                    <td className="px-3 py-3">{lead.followers ?? '—'}</td>
                    <td className="px-3 py-3">
                      <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs ${POTENTIAL_INFO[lead.potential].badge}`}>{POTENTIAL_INFO[lead.potential].label}</span>
                    </td>
                    <td className="max-w-60 break-words px-3 py-3 text-xs text-muted-foreground">
                      {lead.note}
                      {lead.lastPost && <span className="block">পোস্ট: {lead.lastPost}</span>}
                    </td>
                    <td className="px-3 py-3">
                      <select
                        value={lead.status}
                        disabled={busy === lead.id}
                        aria-label={`${lead.name}: অবস্থা`}
                        onChange={(e) => {
                          const next = e.target.value as OutreachStatus;
                          void run(lead.id, () => adminApi(`/api/admin/social-leads/${lead.id}`, { method: 'PATCH', body: JSON.stringify({ status: next }) }), `${OUTREACH_LABEL[next]} করা হলো`);
                        }}
                        className="rounded-lg border border-input bg-background p-1.5 text-xs"
                      >
                        {OUTREACH_STATUSES.map((value) => (
                          <option key={value} value={value}>{OUTREACH_LABEL[value]}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-end gap-1">
                        {lead.dealId ? (
                          <Link href={`/admin/clients/${lead.dealId}`} className="whitespace-nowrap rounded-lg border border-border px-2.5 py-1.5 text-xs text-emerald-300 hover:underline">Clients-এ আছে</Link>
                        ) : (
                          <button
                            type="button"
                            disabled={busy === lead.id}
                            onClick={() => void run(lead.id, () => adminApi(`/api/admin/social-leads/${lead.id}/send`, { method: 'POST' }), 'Clients-এ পাঠানো হলো')}
                            className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-border px-2.5 py-1.5 text-xs hover:bg-accent disabled:opacity-50"
                          >
                            <Send size={12} /> Clients-এ পাঠাও
                          </button>
                        )}
                        <button type="button" onClick={() => setEditing(lead)} aria-label={`${lead.name}: বদলাও`} className="rounded-lg p-1.5 text-muted-foreground hover:text-foreground"><Pencil size={14} /></button>
                        <button type="button" onClick={() => setDeleting(lead)} aria-label={`${lead.name}: মুছো`} className="rounded-lg p-1.5 text-muted-foreground hover:text-rose-400"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!visible.length && (
                <tr>
                  <td colSpan={7} className="px-3 py-10 text-center text-muted-foreground">কোনো lead নেই</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="admin-root dark max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing === 'new' ? 'নতুন lead' : 'Lead বদলাও'}</DialogTitle>
            <DialogDescription>পেজের তথ্য আর যোগাযোগের উপায়।</DialogDescription>
          </DialogHeader>
          {editing && <LeadForm lead={editing === 'new' ? undefined : editing} busy={busy === 'form'} onSubmit={(fields) => void save(fields)} onCancel={() => setEditing(null)} />}
        </DialogContent>
      </Dialog>

      <Dialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <DialogContent className="admin-root dark sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Lead মুছবে?</DialogTitle>
            <DialogDescription>{deleting?.name} এই তালিকা থেকে মুছে যাবে। Clients-এ পাঠানো থাকলে সেখানে থেকে যাবে।</DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDeleting(null)} className="rounded-lg border border-border px-4 py-2 text-sm">না</button>
            <button
              type="button"
              onClick={() => {
                const lead = deleting;
                setDeleting(null);
                if (lead) void run(lead.id, () => adminApi(`/api/admin/social-leads/${lead.id}`, { method: 'DELETE' }), 'মুছে ফেলা হলো');
              }}
              className="rounded-lg bg-rose-500 px-4 py-2 text-sm font-medium text-white"
            >
              মুছো
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
