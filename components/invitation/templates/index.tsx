"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { InvitationType } from "@/lib/types";
import type { InvitationTemplateProps } from "../types";

/** Quiet placeholder while a template's code arrives during a client-side type switch. */
function TemplateLoading() {
  return <div aria-hidden="true" className="min-h-dvh bg-inv-base" />;
}

/*
 * One chunk per invitation type: a wedding page never downloads birthday
 * code. Server rendering stays on, so the template is in the page's HTML.
 */
const WeddingTemplate = dynamic(() => import("./WeddingTemplate"), {
  loading: TemplateLoading,
});
const BirthdayInviteTemplate = dynamic(() => import("./BirthdayInviteTemplate"), {
  loading: TemplateLoading,
});
const BirthdayWishTemplate = dynamic(() => import("./BirthdayWishTemplate"), {
  loading: TemplateLoading,
});

export const TEMPLATES: Record<InvitationType, ComponentType<InvitationTemplateProps>> = {
  wedding: WeddingTemplate,
  birthday_invite: BirthdayInviteTemplate,
  birthday_wish: BirthdayWishTemplate,
};

/** The lazily loaded template component for an invitation type. */
export function getTemplate(type: InvitationType): ComponentType<InvitationTemplateProps> {
  return TEMPLATES[type];
}

/** Renders the template that matches `invitation.type`. */
export function InvitationTemplate(props: InvitationTemplateProps) {
  switch (props.invitation.type) {
    case "wedding":
      return <WeddingTemplate {...props} />;
    case "birthday_invite":
      return <BirthdayInviteTemplate {...props} />;
    case "birthday_wish":
      return <BirthdayWishTemplate {...props} />;
  }
}
