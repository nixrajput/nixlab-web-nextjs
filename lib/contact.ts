import { readConfig } from "./config";
import { contactMail } from "./contact-mail";
import { mailbox, needs, trapField } from "./content";

export const LIMITS = { name: 100, email: 254, message: 5_000 };

export type Field = "need" | "name" | "email" | "message";
export type Contact = Record<Field, string>;
export type ContactState = {
  status: "idle" | "invalid" | "failed" | "sent";
  values?: Contact;
  errors?: Partial<Contact>;
};

const text = (data: FormData, name: string) => {
  const value = data.get(name);
  return typeof value === "string" ? value.trim() : "";
};

// The name goes into the subject, so a line break in it could add a mail header.
const oneLine = (value: string) => value.replace(/[\p{Cc}\u2028\u2029]+/gu, " ").trim();

/** Some scripts need the two joiners (U+200C and U+200D). Every other invisible character goes. */
const withoutHidden = (value: string) =>
  value.replace(/\p{Cf}/gu, (sign) => (/[\u200c\u200d]/.test(sign) ? sign : ""));
/** Signs that turn the direction of the text can make a mail read differently. Line breaks and tabs stay. */
const withoutControls = (value: string) =>
  value.replace(/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]|(?![\t\n\r])\p{Cc}/gu, "");
/** These signs count as letters or symbols, but they look empty. */
const isVisible = (value: string) =>
  /[\p{L}\p{N}\p{P}\p{S}]/u.test(value.replace(/[\u115f\u1160\u2800\u3164\uffa0]/g, ""));

const NOT_IN_EMAIL = /\p{C}|\.\./u;
const EMAIL = /^[^\s@,;:<>()"]+@[^\s@,;:<>()"]+\.[^\s@,;:<>()"]+$/;

export function readContact(data: FormData) {
  const values: Contact = {
    need: text(data, "need"),
    name: oneLine(withoutHidden(text(data, "name"))),
    // A copied address often holds invisible characters. A joiner can be a real part of a domain, so the check refuses it.
    email: withoutHidden(text(data, "email")).trim(),
    message: withoutControls(text(data, "message")),
  };
  const errors: Partial<Contact> = {};
  if (!needs.includes(values.need)) errors.need = "Choose what you need";
  if (!isVisible(values.name)) errors.name = "Enter your name";
  else if (values.name.length > LIMITS.name)
    errors.name = `Use a name of ${LIMITS.name} characters or fewer`;
  if (
    !EMAIL.test(values.email) ||
    NOT_IN_EMAIL.test(values.email) ||
    values.email.length > LIMITS.email
  )
    errors.email = "Enter an email address like name@example.com";
  if (!isVisible(values.message)) errors.message = "Tell us a little about the project";
  else if (values.message.length > LIMITS.message)
    errors.message = `Keep this to ${LIMITS.message.toLocaleString("en")} characters or fewer`;
  return { values, errors };
}

/** Returns false if the mail was not sent. The log never holds the visitor's details or the key. */
export async function sendMail(contact: Contact) {
  let config;
  try {
    config = readConfig();
  } catch (error) {
    // The message holds only the names of the missing variables.
    console.error("Contact mail not sent:", (error as Error).message);
    return false;
  }
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: config.contactFrom,
        to: mailbox,
        cc: config.contactCc,
        reply_to: contact.email,
        ...contactMail(contact, new Date()),
      }),
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    if (!response.ok) console.error(`Contact mail not sent: Resend answered ${response.status}`);
    return response.ok;
  } catch (error) {
    // Only the name: the message of a header error can hold the key.
    console.error("Contact mail not sent:", error instanceof Error ? error.name : "unknown");
    return false;
  }
}

export async function handleContact(data: FormData): Promise<ContactState> {
  if (text(data, trapField)) return { status: "sent" };
  const { values, errors } = readContact(data);
  if (Object.keys(errors).length) return { status: "invalid", values, errors };
  return (await sendMail(values)) ? { status: "sent" } : { status: "failed", values };
}
