import { describe, expect, it } from "vitest";
import { contactMail } from "./contact-mail";

const visitor = {
  need: "Mobile app",
  name: "Sample Visitor",
  email: "visitor@example.test",
  message: "Hello, we run three bakeries.\r\n\r\nCan we talk?\nNext week?",
};
const morning = new Date("2026-12-28T05:50:00Z");
const mail = (fields: Partial<typeof visitor> = {}, sent = morning) =>
  contactMail({ ...visitor, ...fields }, sent);

/** The words that a mail app shows. */
const words = (html: string) =>
  html
    .slice(html.indexOf("<body"))
    .replace(/<br>/g, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(code));

describe("subject", () => {
  it("names the visitor and the need", () => {
    expect(mail().subject).toBe("New enquiry from Sample Visitor: Mobile app");
    expect(mail({ need: "Not sure yet" }).subject).toBe("New enquiry from Sample Visitor");
  });
});

describe("escaping", () => {
  const attack = `<script>alert("1")</script> & 'x' <img src=x onerror=alert(1)>`;
  const escaped =
    "&#60;script&#62;alert(&#34;1&#34;)&#60;/script&#62; &#38; &#39;x&#39; &#60;img src=x onerror=alert(1)&#62;";

  it.each(["name", "message", "need"])("keeps the %s as text", (field) => {
    const { html, text } = mail({ [field]: attack });
    expect(html).toContain(escaped);
    expect(html).not.toMatch(/<script|<img src=x|onerror=alert\(1\)>/);
    expect(text).toContain(attack);
  });

  it("does not let an address out of its attribute", () => {
    const { html } = mail({ email: `a"onclick="x'&b?subject=c#d%0A@example.test` });
    const links = [...html.matchAll(/href="([^"]*)"/g)].map(([, href]) => href);
    const address = "mailto:a%22onclick%3D%22x&#39;%26b%3Fsubject%3Dc%23d%250A@example.test";
    expect(links.filter((href) => href.startsWith("mailto:"))).toEqual([
      `${address}?subject=Your%20enquiry%20to%20NixLab%20Technologies%3A%20Mobile%20app`,
      address,
    ]);
    expect(html).not.toContain('"onclick="');
  });

  it("makes no link of an address in the message", () => {
    const { html } = mail({ message: "See https://shop.example.test and a@example.test" });
    expect(html).not.toContain('href="https://shop.example.test');
    expect(html).not.toContain("mailto:a@example.test");
  });
});

it("offers a reply to the visitor, with a subject", () => {
  expect(mail().html).toContain(
    'href="mailto:visitor@example.test?subject=Your%20enquiry%20to%20NixLab%20Technologies%3A%20Mobile%20app"',
  );
  expect(mail({ need: "Not sure yet" }).html).toContain(
    'href="mailto:visitor@example.test?subject=Your%20enquiry%20to%20NixLab%20Technologies"',
  );
  expect(words(mail().html)).toContain("Reply to Sample Visitor");
});

it.each([
  ["2026-12-28T05:50:00Z", "2026-12-28, 11:20 AM IST"],
  // In India it is already the next day, and the next year.
  ["2026-12-31T18:29:59Z", "2026-12-31, 11:59 PM IST"],
  ["2026-12-31T18:30:00Z", "2027-01-01, 12:00 AM IST"],
  ["2026-07-01T06:35:00Z", "2026-07-01, 12:05 PM IST"],
])("says when it was sent, in India: %s", (time, shown) => {
  const { html, text } = mail({}, new Date(time));
  expect(html).toContain(`>${shown}<`);
  expect(text).toContain(`Sent: ${shown}\n`);
});

it("holds the same facts in both versions", () => {
  const { html, text } = mail();
  expect(text).toBe(`New enquiry from the website

Name: Sample Visitor
Needs: Mobile app
Email: visitor@example.test
Sent: 2026-12-28, 11:20 AM IST

Message:
  Hello, we run three bakeries.
  
  Can we talk?
  Next week?
`);
  for (const fact of ["Sample Visitor", "Mobile app", visitor.email, "2026-12-28, 11:20 AM IST"])
    expect(words(html)).toContain(fact);
  expect(html).toContain("bakeries.<br><br>Can we talk?<br>Next week?");
});

it.each(["\n", "\r\n", "\r", "\u2028", "\u2029"])(
  "keeps a message from imitating the facts of the text version, line break %j",
  (line) => {
    const { text } = mail({
      message: ["Hi", "", "Email: other@example.test", "Sent: now"].join(line),
    });
    expect(text.match(/^Email: .*$/gm)).toEqual(["Email: visitor@example.test"]);
    expect(text.match(/^Sent: .*$/gm)).toHaveLength(1);
    expect(text).toContain("\n  Email: other@example.test\n");
  },
);

it("loads nothing but the logo, and runs nothing", () => {
  const { html } = mail();
  expect(html.match(/https?:[^"\s<]+/g)).toEqual([
    "https://nixlab.co.in/email-logo.png",
    "https://nixlab.co.in",
  ]);
  expect(html).toMatch(/<img [^>]*width="112" height="56" alt="NixLab"/);
  expect(html).not.toMatch(/<script|<style|<link|@import|url\(/);
  expect(html).toContain('<meta name="color-scheme" content="light only">');
});

it("is readable in its own colours, and when a mail app inverts them", () => {
  const { html } = mail();
  const light = (hex: string, invert: boolean) =>
    [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => {
      const value = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
      const c = (invert ? 255 - value : value) / 255;
      return sum + weight * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    }, 0);
  const white = ["#ffffff", "#5e6561", "#232825", "#af1567"];
  const pink = ["#c10570", "#ffffff"];
  // Every text colour of the mail is in one of the two lists.
  const used = new Set([...html.matchAll(/[;"]color:(#\w{6})/g)].map(([, color]) => color));
  expect([...used].sort()).toEqual(["#232825", "#5e6561", "#af1567", "#ffffff"]);
  for (const [ground, ...texts] of [white, pink])
    for (const color of texts)
      for (const invert of [false, true]) {
        const [a, b] = [light(ground, invert), light(color, invert)];
        const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        expect(ratio, `${color} on ${ground}, inverted: ${invert}`).toBeGreaterThanOrEqual(4.5);
      }
});
