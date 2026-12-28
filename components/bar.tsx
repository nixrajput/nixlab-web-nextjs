"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { LookButton } from "@/components/look";
import { Menu, MenuButton } from "@/components/menu";
import { Nav } from "@/components/nav";
import { services } from "@/lib/content";
import { useCurrentSection } from "@/lib/spy";

/**
 * Bends the page at the lower edge of the glass. The picture holds the direction in red and green.
 * Only Chromium draws an SVG filter behind an element. The others would drop the whole effect.
 */
const canBend = () => "userAgentData" in navigator;

/** The bar over the page. At the top it is clear. After the first bit of scrolling it is glass. */
export function Bar({ logo }: { logo: ReactNode }) {
  const top = useRef<HTMLElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const path = usePathname();
  const inServices = services.some((service) => service.path === path);
  const section = useCurrentSection();
  const current = inServices ? "services" : section;
  // These pages start with their own "Start a project" button in view.
  const [offers, setOffers] = useState(path !== "/" && !inServices);
  const [open, setOpen] = useState(false);
  const [bends, setBends] = useState(false);

  useEffect(() => {
    if (!canBend()) return;
    // Without its picture the filter would move everything to one side, so the picture has to be there first.
    const map = new Image();
    map.onload = () => setBends(true);
    map.src = "/bend.png";
  }, []);

  useEffect(() => {
    // On a busy page, the browser reports several changes in one call. The last one counts.
    const observer = new IntersectionObserver((entries) =>
      setScrolled(!entries.at(-1)!.isIntersecting),
    );
    observer.observe(top.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const others = document.querySelectorAll(".starts, #contact");
    const seen = new Set<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries)
          if (isIntersecting) seen.add(target);
          else seen.delete(target);
        setOffers(!seen.size);
      },
      // What is behind the bar is not in view.
      { rootMargin: "-76px 0px 0px" },
    );
    others.forEach((other) => observer.observe(other));
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <i ref={top} className="absolute top-0 left-0 h-6 w-px" aria-hidden="true" />
      <header
        data-scrolled={scrolled}
        data-offers={offers}
        data-bends={bends || undefined}
        data-menu={open}
      >
        <svg className="absolute size-0" aria-hidden="true">
          <filter id="bend" x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
            <feImage
              href="/bend.png"
              x="0"
              y="0"
              width="100%"
              height="100%"
              preserveAspectRatio="none"
              result="map"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale="44"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </svg>
        <div className="glass frost" />
        <div className="top-bar">
          <a href="/#main" className="logo flex-none rounded-[40px]" aria-label="NixLab home page">
            {logo}
          </a>
          <div className="tools">
            <Nav current={current} label="Main" className="nav" />
            <a href="/#contact" className="btn offer">
              Start a project
            </a>
            <LookButton />
          </div>
          <MenuButton open={open} setOpen={setOpen} />
        </div>
        <Menu open={open} setOpen={setOpen} current={current} logo={logo} />
      </header>
    </>
  );
}
