import Link from "next/link";
import type { ComponentProps } from "react";
import {
  ButtonContent,
  buttonClasses,
  type ButtonContentProps,
  type ButtonStyleProps,
} from "./button";

/** Anything that is not an in-app route: other origins and app-launching schemes. */
const EXTERNAL_HREF = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;
const WEB_HREF = /^(?:https?:)?\/\//i;

export interface ButtonLinkProps
  extends Omit<ComponentProps<"a">, "href">,
    ButtonStyleProps,
    Pick<ButtonContentProps, "leftIcon" | "rightIcon"> {
  href: string;
  /**
   * Open in a new tab. Defaults to `true` for http(s) links to other sites
   * and `false` for in-app routes, `tel:`, `mailto:` and `#hash` links.
   */
  newTab?: boolean;
  /** Renders a non-interactive look-alike (no `href`). */
  disabled?: boolean;
  /** Passed to `next/link` for in-app routes. */
  prefetch?: ComponentProps<typeof Link>["prefetch"];
  replace?: boolean;
  scroll?: boolean;
}

/**
 * A link that looks like a `Button`.
 *
 * In-app routes (`/admin`, `/rony-sadia`) render `next/link`; external URLs,
 * `tel:` / `mailto:` / `whatsapp:` links and `#hash` anchors render a plain
 * `<a>`. Pass admin-entered URLs through `safeHttpUrl()` first.
 */
export function ButtonLink({
  href,
  variant,
  size,
  tone,
  fullWidth,
  leftIcon,
  rightIcon,
  newTab,
  disabled = false,
  prefetch,
  replace,
  scroll,
  className,
  children,
  target,
  rel,
  ...props
}: ButtonLinkProps) {
  const classes = buttonClasses({ variant, size, tone, fullWidth }, className);
  const content = (
    <ButtonContent leftIcon={leftIcon} rightIcon={rightIcon}>
      {children}
    </ButtonContent>
  );

  if (disabled) {
    return (
      <a role="link" aria-disabled="true" className={classes} {...props}>
        {content}
      </a>
    );
  }

  const isExternal = EXTERNAL_HREF.test(href);
  const opensNewTab = newTab ?? WEB_HREF.test(href);
  const linkTarget = target ?? (opensNewTab ? "_blank" : undefined);
  const linkRel =
    rel ?? (linkTarget === "_blank" ? "noopener noreferrer" : undefined);

  if (isExternal || href.startsWith("#")) {
    return (
      <a
        href={href}
        target={linkTarget}
        rel={linkRel}
        className={classes}
        {...props}
      >
        {content}
      </a>
    );
  }

  return (
    <Link
      href={href}
      target={linkTarget}
      rel={linkRel}
      prefetch={prefetch}
      replace={replace}
      scroll={scroll}
      className={classes}
      {...props}
    >
      {content}
    </Link>
  );
}
