"use client";

import Link from "next/link";
import { useSyncExternalStore, type ReactNode } from "react";
import { Logo, LogoWordmark } from "@/components/brand";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "#demo", label: "ডেমো" },
  { href: "#features", label: "ফিচার" },
  { href: "#pricing", label: "প্যাকেজ" },
] as const;

function subscribe(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}
const getScrolled = () => window.scrollY > 12;
const getServerScrolled = () => false;

export interface SiteHeaderProps {
  /** The WhatsApp order button (rendered on the server with the business number). */
  cta: ReactNode;
}

/**
 * Sticky brand bar. It sits flush on the maroon hero and turns into
 * translucent glass with a gold hairline once the page scrolls under it.
 */
export function SiteHeader({ cta }: SiteHeaderProps) {
  const scrolled = useSyncExternalStore(subscribe, getScrolled, getServerScrolled);
  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b backdrop-blur-md transition-[background-color,border-color,box-shadow] duration-500 ease-luxe",
        scrolled
          ? "border-gold-500/25 bg-maroon-950/88 shadow-[0_10px_30px_-18px_rgb(0_0_0/0.6)]"
          : "border-transparent bg-maroon-950",
      )}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2 sm:px-6 sm:py-2.5 lg:px-8">
        <Link
          href="/"
          aria-label="প্রিয় চিঠি — প্রথম পাতা"
          className="flex min-h-11 min-w-11 items-center justify-center rounded-lg"
        >
          <Logo size={34} tone="dark" className="sm:hidden" />
          <span className="hidden sm:block">
            <LogoWordmark size="sm" tone="dark" />
          </span>
        </Link>

        <nav aria-label="পাতার অংশ" className="flex items-center">
          <ul className="flex items-center">
            {NAV_LINKS.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="flex min-h-11 min-w-11 items-center justify-center rounded-lg px-2.5 text-[15px] font-medium text-ivory-100/85 transition-colors hover:text-gold-300 sm:px-3.5 sm:text-base"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {cta}
      </div>
    </header>
  );
}
