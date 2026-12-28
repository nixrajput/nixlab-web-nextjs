"use server";

import { handleContact, type ContactState } from "@/lib/contact";

export async function sendMessage(_: ContactState, data: FormData) {
  return handleContact(data);
}
