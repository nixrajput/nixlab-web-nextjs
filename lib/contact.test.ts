import { beforeEach, describe, expect, it, vi } from "vitest";
import { handleContact, LIMITS } from "./contact";
import { contactMail } from "./contact-mail";
import { trapField } from "./content";

const good = {
  need: "Backend",
  name: "Visitor",
  email: "visitor@example.test",
  message: "An app\nfor my shop",
};
const form = (fields: Record<string, string>) => {
  const data = new FormData();
  Object.entries({ ...good, ...fields }).forEach(([name, value]) => data.set(name, value));
  return data;
};
const send = vi.fn<typeof fetch>();
const log = vi.spyOn(console, "error");

beforeEach(() => {
  vi.stubEnv("RESEND_API_KEY", "secret-key");
  vi.stubEnv("CONTACT_FROM", "Website <site@example.test>");
  vi.stubEnv("CONTACT_CC", "copy@example.test");
  vi.stubGlobal("fetch", send);
  send.mockReset().mockResolvedValue(Response.json({ id: "1" }));
  log.mockReset().mockReturnValue();
});

const mail = () => JSON.parse(send.mock.calls[0][1]!.body as string);

describe("validation", () => {
  it.each([
    ["name", "  ", "Enter your name"],
    ["name", "a".repeat(LIMITS.name + 1), "Use a name of 100 characters or fewer"],
    ["email", "", "Enter an email address like name@example.com"],
    ["email", "visitor@example", "Enter an email address like name@example.com"],
    ["email", "a@example.test,b@example.test", "Enter an email address like name@example.com"],
    [
      "email",
      "a@example.test\nBcc: b@example.test",
      "Enter an email address like name@example.com",
    ],
    [
      "email",
      `${"a".repeat(LIMITS.email)}@example.test`,
      "Enter an email address like name@example.com",
    ],
    ["email", "a\u0007@example.test", "Enter an email address like name@example.com"],
    ["email", "a@b\u200cc.example.test", "Enter an email address like name@example.com"],
    ["email", "a@b\u200dc.example.test", "Enter an email address like name@example.com"],
    ["email", "a..b@example.test", "Enter an email address like name@example.com"],
    ["email", "a@example..test", "Enter an email address like name@example.com"],
    ["name", "\u200b\u202e\ufeff", "Enter your name"],
    ["name", "\u200c\u200d", "Enter your name"],
    ["name", "\u3164\u115f\u1160\u2800\uffa0", "Enter your name"],
    ["message", " \n ", "Tell us a little about the project"],
    ["message", "\u200b\u2060", "Tell us a little about the project"],
    ["message", "\uffa0 \u3164\u115f\u1160\n\u2800", "Tell us a little about the project"],
    ["message", "a".repeat(LIMITS.message + 1), "Keep this to 5,000 characters or fewer"],
    ["need", "Free money", "Choose what you need"],
  ])("refuses %s %j", async (field, value, message) => {
    const state = await handleContact(form({ [field]: value }));
    expect(state).toMatchObject({ status: "invalid", errors: { [field]: message } });
    expect(Object.keys(state.errors!)).toEqual([field]);
    expect(send).not.toHaveBeenCalled();
  });

  it("reports every wrong field and keeps what the person typed", async () => {
    const state = await handleContact(form({ name: "", email: "visitor" }));
    expect(Object.keys(state.errors!)).toEqual(["name", "email"]);
    expect(state.values).toEqual({ ...good, name: "", email: "visitor" });
  });

  it("refuses a file in place of text", async () => {
    const data = form({});
    data.set("name", new File(["x"], "x.txt"));
    expect((await handleContact(data)).errors).toEqual({ name: "Enter your name" });
  });
});

describe("mail", () => {
  it("sends one mail in two versions, with a copy, that the owner can reply to", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-28T05:50:00Z"), toFake: ["Date"] });
    expect(await handleContact(form({ name: "  Visitor " }))).toEqual({ status: "sent" });
    expect(send).toHaveBeenCalledOnce();
    const [url, request] = send.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(request).toMatchObject({
      method: "POST",
      headers: { Authorization: "Bearer secret-key", "Content-Type": "application/json" },
    });
    expect(request!.signal).toBeInstanceOf(AbortSignal);
    expect(mail()).toEqual({
      from: "Website <site@example.test>",
      to: "nixlab.in@gmail.com",
      cc: "copy@example.test",
      reply_to: "visitor@example.test",
      ...contactMail(good, new Date("2026-12-28T05:50:00Z")),
    });
    expect(mail().subject).toBe("New enquiry from Visitor: Backend");
    expect(mail().html).toContain("An app<br>for my shop");
    expect(mail().text).toContain("  An app\n  for my shop\n");
    vi.useRealTimers();
  });

  it("removes line breaks from the name and the subject", async () => {
    await handleContact(form({ name: "Visitor\r\nBcc: all@example.test\u2028x" }));
    expect(mail().subject).toBe("New enquiry from Visitor Bcc: all@example.test x: Backend");
    expect(mail().subject).not.toMatch(/[\p{Cc}\u2028\u2029]/u);
    expect(mail().text).toContain("Name: Visitor Bcc: all@example.test x\n");
  });

  it("removes hidden characters from the name, but keeps the joiners of a script", async () => {
    await handleContact(form({ name: "\u202eVisitor\u200b\u00ad \u0915\u094d\u200d\u0937\u200c" }));
    expect(mail().subject).toBe("New enquiry from Visitor \u0915\u094d\u200d\u0937\u200c: Backend");
  });

  it.each(["visitor\u200b@example.test", "\u202avisitor@example.test\u202c \u2060"])(
    "removes invisible characters from a pasted email address: %j",
    async (email) => {
      expect(await handleContact(form({ email }))).toEqual({ status: "sent" });
      expect(mail().reply_to).toBe("visitor@example.test");
      expect(mail().text).toContain("Email: visitor@example.test\n");
    },
  );

  it("removes direction marks and control characters from the message", async () => {
    const marks = "\u200e\u200f\u061c\u202a\u202b\u202c\u202d\u202e\u2066\u2067\u2068\u2069";
    await handleContact(form({ message: `a${marks}b\u0000\u0007\u001b\u007f\u0085c\td\r\ne\nf` }));
    expect(mail().text).toContain("  abc\td\n  e\n  f\n");
    expect(mail().html).toContain("abc\td<br>e<br>f");
    await handleContact(form({ message: "\u0915\u094d\u200d\u0937\u200c" }));
    expect(JSON.parse(send.mock.calls[1][1]!.body as string).text).toContain(
      "\u0915\u094d\u200d\u0937\u200c",
    );
  });

  it("leaves the message as it is", async () => {
    await handleContact(form({ message: "a\u200bb\u3164c" }));
    expect(mail().text).toContain("a\u200bb\u3164c");
  });

  it("reports success to a bot and sends nothing", async () => {
    const state = await handleContact(form({ [trapField]: "https://spam.example", name: "" }));
    expect(state).toEqual({ status: "sent" });
    expect(send).not.toHaveBeenCalled();
  });
});

describe("a failed mail", () => {
  it.each([
    ["a refusal", () => Promise.resolve(Response.json({}, { status: 422 })), "422"],
    [
      "no answer in time",
      () => Promise.reject(new DOMException("x", "TimeoutError")),
      "TimeoutError",
    ],
    ["a header error", () => Promise.reject(new TypeError("Bearer secret-key")), "TypeError"],
  ])("keeps the text after %s and logs no details", async (_, answer, logged) => {
    send.mockImplementation(answer);
    expect(await handleContact(form({}))).toEqual({ status: "failed", values: good });
    const line = log.mock.calls.flat().join(" ");
    expect(line).toContain(logged);
    const secrets = ["secret-key", "copy@example.test", ...Object.values(good)];
    for (const secret of secrets) expect(line).not.toContain(secret);
  });

  it("keeps the text when a setting is missing, and logs only its name", async () => {
    vi.stubEnv("CONTACT_CC", undefined);
    expect(await handleContact(form({}))).toEqual({ status: "failed", values: good });
    expect(send).not.toHaveBeenCalled();
    expect(log.mock.calls).toEqual([
      ["Contact mail not sent:", "Missing environment variables: CONTACT_CC"],
    ]);
  });
});
