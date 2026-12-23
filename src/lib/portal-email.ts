/**
 * Client portal emails as HTML that mail apps render the same way (Gmail, Outlook, Apple Mail):
 * tables and inline styles only, no web fonts or CSS files. The look follows the client login page:
 * deep green header, lime button, a white card for the message.
 */

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const FONT = "'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const GREEN = '#12352a';
const LIME = '#b8ff4d';
const INK = '#0f1f1a';
const MUTED = '#5b6b65';

const host = (url: string) => {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
};

/** A lime "bulletproof" button: a table cell link, so Outlook draws it too. */
function button(href: string, label: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 4px">
  <tr><td style="border-radius:10px;background:${LIME}">
    <a href="${escapeHtml(href)}" target="_blank" style="display:inline-block;padding:14px 28px;font-family:${FONT};font-size:16px;font-weight:700;color:${INK};text-decoration:none;border-radius:10px">${escapeHtml(label)} &rarr;</a>
  </td></tr>
</table>`;
}

/** The frame every portal email shares: header with the owner's name, white card, footer. */
function layout({ preheader, ownerName, siteUrl, body }: { preheader: string; ownerName: string; siteUrl: string; body: string }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapeHtml(preheader)}</title>
</head>
<body style="margin:0;padding:0;background:#eef3f0">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#eef3f0">
  <tr><td align="center" style="padding:32px 12px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">
      <tr><td style="background:${GREEN};background-image:linear-gradient(160deg,#1c4a37 0%,${GREEN} 55%,#0c2631 100%);border-radius:16px 16px 0 0;padding:32px 32px 28px;text-align:center">
        <div style="font-family:${FONT};font-size:12px;font-weight:700;letter-spacing:2px;color:${LIME}">${escapeHtml(ownerName.toUpperCase())}</div>
        <div style="font-family:${FONT};font-size:28px;font-weight:800;color:#ffffff;margin-top:8px">Work together</div>
      </td></tr>
      <tr><td style="background:#ffffff;border-radius:0 0 16px 16px;padding:32px;font-family:${FONT};font-size:15px;line-height:1.6;color:${INK}">
        ${body}
      </td></tr>
      <tr><td style="padding:20px 8px;text-align:center;font-family:${FONT};font-size:12px;line-height:1.5;color:${MUTED}">
        ${escapeHtml(ownerName)} &middot; <a href="${escapeHtml(siteUrl)}" style="color:${MUTED}">${escapeHtml(host(siteUrl))}</a>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
}

/** The login email: the proposal is ready, here is how to sign in. `password` null: use the one you have. */
export function inviteEmail(input: {
  clientName: string;
  title: string;
  email: string;
  password: string | null;
  loginUrl: string;
  ownerName: string;
  siteUrl: string;
}) {
  const { clientName, title, email, password, loginUrl, ownerName, siteUrl } = input;
  const row = (label: string, value: string, mono = false) => `<tr>
    <td style="padding:10px 8px 10px 16px;font-family:${FONT};font-size:13px;color:${MUTED};width:64px;border-top:1px solid #e3ebe7">${label}</td>
    <td style="padding:10px 16px 10px 8px;font-family:${mono ? "'SFMono-Regular', Menlo, Consolas, monospace" : FONT};font-size:15px;font-weight:700;color:${INK};border-top:1px solid #e3ebe7;overflow-wrap:anywhere">${value}</td>
  </tr>`;
  const body = `
    <p style="margin:0 0 16px;font-size:18px;font-weight:700">Hi ${escapeHtml(clientName)},</p>
    <p style="margin:0 0 12px">Your proposal for <strong>${escapeHtml(title)}</strong> is ready.</p>
    <p style="margin:0 0 20px;color:${MUTED}">You can see it in your own dashboard. From now on, our conversation and the work will be organised there, all in one place.</p>
    ${button(loginUrl, 'Open your dashboard')}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 8px;background:#f4faf6;border:1px solid #d5e8dc;border-radius:12px;border-collapse:separate">
      <tr><td colspan="2" style="padding:14px 16px 6px;font-family:${FONT};font-size:12px;font-weight:700;letter-spacing:1px;color:#2f7a52">YOUR LOGIN</td></tr>
      ${row('Page', `<a href="${escapeHtml(loginUrl)}" style="color:#1f6f47;text-decoration:none">${escapeHtml(host(loginUrl))}/client/login</a>`)}
      ${row('Email', escapeHtml(email))}
      ${row('Password', password ? escapeHtml(password) : '<span style="font-weight:400;color:#5b6b65">the one you already use for this dashboard</span>', Boolean(password))}
    </table>
    ${password ? `<p style="margin:0 0 20px;font-size:13px;color:${MUTED}">You can change this password after you log in (Password, at the top of the dashboard).</p>` : ''}
    <p style="margin:20px 0 0;color:${MUTED}">Want a change to the proposal? Send an edit request from the dashboard and I will get back to you.</p>
    <p style="margin:24px 0 0">Best regards,<br><strong>${escapeHtml(ownerName)}</strong></p>`;
  const text = [
    `Hi ${clientName},`,
    '',
    `Your proposal for "${title}" is ready. You can see it in your own dashboard.`,
    'From now on, our conversation and the work will be organised there.',
    '',
    'Your login',
    `Page: ${loginUrl}`,
    `Email: ${email}`,
    `Password: ${password ?? 'the one you already use for this dashboard'}`,
    '',
    password ? 'You can change this password after you log in.' : '',
    'Want a change to the proposal? Send an edit request from the dashboard.',
    '',
    'Best regards,',
    ownerName,
  ].join('\n');
  return {
    subject: `Your proposal is ready: ${title}`,
    html: layout({ preheader: `Your proposal for ${title} is ready. Here is how to log in.`, ownerName, siteUrl, body }),
    text,
  };
}

/** To the owner: a client sent an edit for review, a review of the work, or answers to questions. */
export function ownerNoticeEmail(input: {
  kind?: 'edit' | 'review' | 'answer';
  clientName: string;
  title: string;
  message: string;
  link: string;
  ownerName: string;
  siteUrl: string;
}) {
  const { kind = 'edit', clientName, title, message, link, ownerName, siteUrl } = input;
  const body = `
    <p style="margin:0 0 12px;font-size:18px;font-weight:700">${escapeHtml(clientName)}</p>
    <p style="margin:0 0 16px;color:${MUTED}">Proposal: <strong style="color:${INK}">${escapeHtml(title)}</strong></p>
    <div style="margin:0 0 20px;padding:14px 16px;background:#f4faf6;border-left:4px solid ${LIME};border-radius:8px;white-space:pre-wrap">${escapeHtml(message)}</div>
    ${button(link, 'Open in admin')}`;
  return {
    subject: `${{ edit: 'Edit request', review: 'New review', answer: 'New answers' }[kind]}: ${title}`,
    html: layout({ preheader: `${clientName}: ${message}`.slice(0, 140), ownerName, siteUrl, body }),
    text: `${clientName} — ${title}\n\n${message}\n\nOpen in admin: ${link}`,
  };
}
