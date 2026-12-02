"use client";

import { useId } from "react";
import { LotusMotif } from "@/components/ornaments";
import {
  InvitationImage,
  Reveal,
  SectionHeading,
  getInitial,
} from "@/components/invitation/sections";
import type { ThemeDefinition } from "@/lib/themes";
import type { PersonProfile, PublicInvitation } from "@/lib/types";
import { cn } from "@/lib/utils";
import { SECTION_PAD, filled } from "./shared";

type Role = "groom" | "bride";

const ROLE_COPY: Record<Role, { bn: string; en: string; fallback: string }> = {
  groom: { bn: "বর", en: "The Groom", fallback: "বর" },
  bride: { bn: "কনে", en: "The Bride", fallback: "কনে" },
};

function hasProfile(person: PersonProfile): boolean {
  return (
    filled(person.name_bn) ||
    filled(person.name_en) ||
    person.photo !== null ||
    filled(person.father) ||
    filled(person.mother) ||
    filled(person.about)
  );
}

function PersonCard({ person, role, delay }: { person: PersonProfile; role: Role; delay: number }) {
  const copy = ROLE_COPY[role];
  const name = person.name_bn.trim();
  const nameEn = person.name_en.trim();
  const about = person.about.trim();
  const father = person.father.trim();
  const mother = person.mother.trim();

  return (
    <Reveal as="article" delay={delay} className="flex min-w-0 flex-col items-center text-center">
      <p className="flex items-center gap-2.5 text-inv-accent">
        <span aria-hidden="true" className="h-px w-8 bg-linear-to-r from-transparent to-current" />
        <span className="font-serif text-base leading-[1.7] font-semibold text-inv-primary">{copy.bn}</span>
        <span aria-hidden="true" className="text-[0.55rem]">◆</span>
        <span lang="en" className="font-display text-[0.8rem] leading-[1.7] font-semibold tracking-[0.28em] text-inv-primary-deep uppercase">
          {copy.en}
        </span>
        <span aria-hidden="true" className="h-px w-8 bg-linear-to-l from-transparent to-current" />
      </p>

      <div className="relative mt-6 w-[min(62vw,14.5rem)] p-2.5 sm:w-60">
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-tl-[50%_37.5%] rounded-tr-[50%_37.5%] rounded-b-[7%_5.25%] border border-inv-line"
        />
        <InvitationImage
          image={person.photo}
          alt={person.photo?.caption.trim() || (name ? `${copy.bn} ${name}` : copy.bn)}
          initial={getInitial(name || nameEn, copy.fallback.charAt(0))}
          sizes="(min-width: 640px) 15rem, 62vw"
          className="shadow-card"
        />
      </div>

      <h3 className="mt-7 font-serif text-[2rem] leading-[1.45] font-semibold text-balance break-words text-inv-ink">
        {name || copy.fallback}
      </h3>
      {nameEn ? (
        <p lang="en" className="mt-0.5 font-display text-[1.3rem] leading-[1.4] text-inv-muted italic">
          {nameEn}
        </p>
      ) : null}
      {about ? (
        <p className="mt-3 max-w-[22rem] text-base leading-[1.8] text-pretty text-inv-muted">{about}</p>
      ) : null}

      {father || mother ? (
        <dl className="mt-5 w-full max-w-[20rem] border-t border-inv-line pt-5 font-serif text-[17px] leading-[1.8] text-inv-ink">
          {father ? (
            <div className="flex flex-wrap justify-center gap-x-1.5">
              <dt className="text-inv-muted">পিতা:</dt>
              <dd className="font-medium">{father}</dd>
            </div>
          ) : null}
          {mother ? (
            <div className="flex flex-wrap justify-center gap-x-1.5">
              <dt className="text-inv-muted">মাতা:</dt>
              <dd className="font-medium">{mother}</dd>
            </div>
          ) : null}
        </dl>
      ) : null}
    </Reveal>
  );
}

/** The knot between the two families: horizontal on phones, a vertical rule on wide screens. */
function Bond() {
  return (
    <div
      aria-hidden="true"
      className="flex items-center justify-center gap-4 text-inv-accent md:flex-col md:self-stretch md:py-10"
    >
      <span className="h-px w-16 bg-linear-to-r from-transparent to-current opacity-60 md:h-auto md:w-px md:flex-1 md:bg-linear-to-b" />
      <span className="grid size-14 place-items-center rounded-full border border-inv-line bg-inv-surface">
        <LotusMotif size={30} />
      </span>
      <span className="h-px w-16 bg-linear-to-l from-transparent to-current opacity-60 md:h-auto md:w-px md:flex-1 md:bg-linear-to-t" />
    </div>
  );
}

export interface WeddingFamiliesProps {
  invitation: PublicInvitation;
  theme: ThemeDefinition;
}

/**
 * Groom and bride with their portraits, a line about each and their
 * parents' names — side by side on wide screens, one after the other on
 * phones. A side with nothing filled in is left out.
 */
export function WeddingFamilies({ invitation, theme }: WeddingFamiliesProps) {
  const headingId = useId();
  const { groom, bride } = invitation.content.wedding;
  const people = [
    { person: groom, role: "groom" as const },
    { person: bride, role: "bride" as const },
  ].filter((entry) => hasProfile(entry.person));
  if (people.length === 0) return null;
  const pair = people.length === 2;

  return (
    <section aria-labelledby={headingId} className={cn("relative bg-inv-base-2", SECTION_PAD)}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-paper opacity-60" />
      <div className="relative mx-auto max-w-5xl">
        <SectionHeading
          id={headingId}
          eyebrow="The Couple"
          title={pair ? "বর ও কনে" : ROLE_COPY[people[0].role].bn}
          subtitle={pair ? "দুই পরিবারের আশীর্বাদে শুরু হচ্ছে নতুন পথচলা" : undefined}
          ornament={theme.ornament}
          tone={theme.tone}
        />
        <div
          className={cn(
            "mt-12 grid gap-10 sm:mt-14",
            pair && "md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:gap-8 lg:gap-12",
          )}
        >
          {people.map((entry, index) => (
            <div key={entry.role} className="contents">
              {index === 1 ? <Bond /> : null}
              <PersonCard person={entry.person} role={entry.role} delay={index * 0.12} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
