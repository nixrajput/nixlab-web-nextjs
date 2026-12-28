"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import { sendMessage } from "@/app/actions";
import { needs, site, trapField } from "@/lib/content";
import type { ContactState, Field } from "@/lib/contact";

const FIELDS: Field[] = ["need", "name", "email", "message"];
const LABELS: Record<Field, string> = {
  need: "What do you need?",
  name: "Your name",
  email: "Email",
  message: "About the project",
};
const idOf = (field: Field) => `contact-${field}`;

async function send(_: ContactState, data: FormData | null): Promise<ContactState> {
  if (!data) return { status: "idle" };
  try {
    return await sendMessage(_, data);
  } catch {
    return { status: "failed" };
  }
}

export function ContactForm() {
  // The first state serves the form without JavaScript. The second one also survives a lost connection.
  const [posted, post] = useActionState(sendMessage, { status: "idle" });
  const [state, submit, pending] = useActionState(send, posted);
  const box = useRef<HTMLDivElement>(null);
  const answered = useRef(false);
  const { status, values, errors = {} } = state;
  const wrong = FIELDS.filter((field) => errors[field]);

  useEffect(() => {
    if (status === "idle" && !answered.current) return;
    answered.current = true;
    const target = {
      idle: "#contact-name",
      invalid: "[aria-invalid=true]",
      failed: "[role=alert]",
      sent: ".card",
    };
    box.current?.querySelector<HTMLElement>(target[status])?.focus();
    if (status !== "invalid" && status !== "failed") return;
    const title = document.title;
    document.title = `Error: ${title}`;
    return () => {
      document.title = title;
    };
  }, [state, status]);

  const control = (field: Field) => ({
    id: idOf(field),
    name: field,
    defaultValue: values?.[field],
    autoFocus: wrong[0] === field,
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": `${idOf(field)}-error`,
  });
  const error = (field: Field) => (
    <p className="err" id={`${idOf(field)}-error`}>
      {errors[field]}
    </p>
  );

  return (
    <div ref={box}>
      {status === "sent" ? (
        <div className="card" tabIndex={-1} autoFocus>
          <h3>Message sent</h3>
          <p className="mt-2.5 mb-5">We&apos;ll reply to your email address.</p>
          {/* The "?" makes the link load the page again when there is no JavaScript. */}
          <a
            className="btn w-full"
            href="/?#contact"
            onClick={(event) => {
              event.preventDefault();
              startTransition(() => submit(null));
            }}
          >
            Back to the form
          </a>
        </div>
      ) : (
        <form
          className="card"
          noValidate
          action={post}
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            if (!pending) startTransition(() => submit(data));
          }}
        >
          {status === "failed" && (
            <p role="alert" tabIndex={-1} autoFocus className="text-crit mb-5.5 font-semibold">
              {"We couldn't send your message. Email us at "}
              <a className="py-3.5 wrap-anywhere underline" href={`mailto:${site.email}`}>
                {site.email}
              </a>{" "}
              instead.
            </p>
          )}
          {wrong.length > 1 && (
            <div className="text-crit mb-5.5 font-semibold">
              <p>Check these fields:</p>
              <ul className="flex flex-wrap gap-x-4">
                {wrong.map((field) => (
                  <li key={field}>
                    <a
                      className="inline-flex min-h-11 items-center underline"
                      href={`#${idOf(field)}`}
                    >
                      {LABELS[field]}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <fieldset
            className="mb-5.5"
            id={idOf("need")}
            aria-describedby={errors.need && `${idOf("need")}-error`}
          >
            <legend>{LABELS.need}</legend>
            <div className="chips flex flex-wrap gap-2">
              {needs.map((need) => (
                <label key={need}>
                  <input
                    type="radio"
                    name="need"
                    value={need}
                    defaultChecked={need === (values?.need ?? needs[0])}
                  />
                  <span>{need}</span>
                </label>
              ))}
            </div>
            {errors.need && error("need")}
          </fieldset>
          <div className="field mb-5.5">
            <label htmlFor={idOf("name")}>{LABELS.name}</label>
            <input {...control("name")} autoComplete="name" />
            {error("name")}
          </div>
          <div className="field mb-5.5">
            <label htmlFor={idOf("email")}>{LABELS.email}</label>
            <input {...control("email")} type="email" autoComplete="email" />
            {error("email")}
          </div>
          <div className="field mb-5.5">
            <label htmlFor={idOf("message")}>{LABELS.message}</label>
            <textarea {...control("message")} />
            {error("message")}
          </div>
          <div className="absolute -left-[999px]" aria-hidden="true">
            <label htmlFor="contact-trap">Leave this field empty</label>
            <input id="contact-trap" name={trapField} tabIndex={-1} autoComplete="off" />
          </div>
          <button className="btn w-full" aria-disabled={pending}>
            {pending ? "Sending" : "Send message"}
          </button>
          <p className="text-mut mt-4 text-[.9375rem]">
            We use these details only to answer you and to discuss the project. Read more on the{" "}
            <a className="py-3.5 underline" href="/privacy">
              privacy page
            </a>
            .
          </p>
        </form>
      )}
    </div>
  );
}
