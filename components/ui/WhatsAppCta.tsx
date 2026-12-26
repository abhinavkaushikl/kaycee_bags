'use client';

/**
 * The house CTA, pointed at WhatsApp.
 *
 * Opens in a new tab so the page is still there when the customer comes back,
 * and says so in the accessible name, because a link that leaves the site
 * should announce itself.
 */

import type { ComponentProps } from 'react';

import { PillCta } from './PillCta';

type Props = Omit<ComponentProps<typeof PillCta>, 'href'> & {
  /** A wa.me URL from lib/whatsapp. */
  href: string;
  /** What the button says, for the accessible name. */
  label: string;
};

export function WhatsAppCta({ href, label, children, ...rest }: Props) {
  return (
    <PillCta
      {...rest}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${label} on WhatsApp (opens in a new tab)`}
    >
      {children}
    </PillCta>
  );
}
