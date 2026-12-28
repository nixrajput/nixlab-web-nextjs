import { homeMarkdown, privacyMarkdown, serviceMarkdown, textResponse } from "@/lib/markdown";
import { servicePages } from "@/lib/service-pages";
import { readStats } from "@/lib/stats";

export const revalidate = 3600;
export const dynamicParams = false;

/** Each page as Markdown. next.config.ts gives them their public addresses. */
const pages: Record<string, () => string | Promise<string>> = {
  index: async () => homeMarkdown(await readStats()),
  privacy: privacyMarkdown,
  ...Object.fromEntries(
    servicePages.map((service) => [
      service.path.split("/").at(-1),
      async () => serviceMarkdown(service, await readStats()),
    ]),
  ),
};

export const generateStaticParams = () => Object.keys(pages).map((page) => ({ page }));

export async function GET(_: Request, { params }: { params: Promise<{ page: string }> }) {
  return textResponse(await pages[(await params).page](), "markdown");
}
