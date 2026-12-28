import { Out } from "@/components/out";
import { pricing } from "@/lib/content";

/** Opens the booking page. Without one, it leads to the form. */
export function CallLink({ url }: { url: string | null }) {
  const look = "btn max-sm:w-full";
  if (!url)
    return (
      <a className={look} href="/#contact">
        {pricing.action.ask}
      </a>
    );
  return (
    <Out href={url} className={look}>
      {pricing.action.book}
    </Out>
  );
}

export function Booking({ url }: { url: string | null }) {
  if (!url) return null;
  return (
    <>
      <p className="mt-6 mb-5 text-lg/[1.6]">Pick a time for a free call, or write to us.</p>
      <Out href={url} className="btn light max-sm:w-full">
        Pick a time
      </Out>
    </>
  );
}
