import type { Contact } from "./contact";
import { site } from "./content";

/** The need of a visitor who has not decided yet. It says nothing in a subject. */
const OPEN = "Not sure yet";
const FONT = "font-family:Archivo,'Helvetica Neue',Helvetica,Arial,sans-serif";
const TABLE = 'role="presentation" cellpadding="0" cellspacing="0"';

const escape = (value: string) => value.replace(/[&<>"']/g, (sign) => `&#${sign.charCodeAt(0)};`);

/** In India, wherever the server is: "2026-12-28, 11:20 AM IST". */
function inIndia(date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "numeric",
    minute: "2-digit",
    hourCycle: "h12",
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)!.value;
  const day = `${part("year")}-${part("month")}-${part("day")}`;
  return `${day}, ${part("hour")}:${part("minute")} ${part("dayPeriod")} IST`;
}

/** A row of the list at the end. The value is HTML. */
const row = (name: string, value: string) => {
  const cell = `${FONT};padding:12px 0;border-top:1px solid #dfe4e1;`;
  return `<tr>
<td style="${cell}font-size:14px;line-height:20px;color:#5e6561;width:96px;vertical-align:top">${name}</td>
<td style="${cell}font-size:16px;line-height:22px;color:#232825;font-weight:600;word-break:break-word">${value}</td>
</tr>`;
};

/**
 * The mail that tells us about a message from the contact form. Mail apps know only tables and inline styles.
 * The HTML says that it is light, so that fewer apps change its colours.
 */
export function contactMail({ need, name, email, message }: Contact, date: Date) {
  const about = need === OPEN ? "" : `: ${need}`;
  const subject = `New enquiry from ${name}${about}`;
  const sent = inIndia(date);

  const address = `mailto:${encodeURIComponent(email).replace("%40", "@")}`;
  const answer = encodeURIComponent(`Your enquiry to ${site.name}${about}`);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<title>${escape(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#f4f6f5">
<table ${TABLE} width="100%" style="background:#f4f6f5"><tr><td align="center" style="padding:24px 12px">
<table ${TABLE} width="100%" style="max-width:600px;background:#ffffff;border-radius:20px;overflow:hidden">
<tr><td style="background:#c10570;padding:20px 32px">
<img src="${site.url}/email-logo.png" width="112" height="56" alt="NixLab" style="${FONT};display:block;border:0;font-size:24px;line-height:56px;font-weight:800;color:#ffffff">
</td></tr>
<tr><td style="padding:32px 32px 8px">
<p style="${FONT};margin:0 0 6px;font-size:16px;line-height:22px;color:#5e6561">New enquiry from the website</p>
<h1 style="${FONT};margin:0 0 22px;font-size:30px;line-height:36px;font-weight:800;color:#232825;letter-spacing:-0.4px;word-break:break-word">${escape(name)}</h1>
<p style="${FONT};margin:0 0 28px;font-size:18px;line-height:28px;color:#232825;word-break:break-word">${escape(message).replace(/\r\n|\r|\n/g, "<br>")}</p>
<table ${TABLE}><tr><td style="border-radius:26px;background:#c10570">
<a href="${escape(`${address}?subject=${answer}`)}" style="${FONT};display:inline-block;padding:15px 28px;font-size:17px;line-height:22px;font-weight:700;color:#ffffff;text-decoration:none;word-break:break-word">Reply to ${escape(name)}</a>
</td></tr></table>
<p style="${FONT};margin:14px 0 28px;font-size:14px;line-height:20px;color:#5e6561">Or press Reply in your mail app. Your answer goes to the visitor.</p>
<table ${TABLE} width="100%">
${row("Needs", escape(need))}
${row("Email", `<a href="${escape(address)}" style="color:#af1567">${escape(email)}</a>`)}
${row("Sent", sent)}
</table>
</td></tr>
<tr><td style="padding:16px 32px 28px">
<p style="${FONT};margin:0;font-size:13px;line-height:19px;color:#5e6561">Sent by the contact form on <a href="${site.url}" style="color:#5e6561">${new URL(site.url).host}</a></p>
</td></tr>
</table>
</td></tr></table>
</body>
</html>`;

  // The facts come first and every line of the message is indented, so a message cannot imitate them.
  const text = `New enquiry from the website

Name: ${name}
Needs: ${need}
Email: ${email}
Sent: ${sent}

Message:
${message.replace(/^|\r\n|[\r\n\u2028\u2029]/g, (line) => (line ? "\n  " : "  "))}
`;

  return { subject, html, text };
}
