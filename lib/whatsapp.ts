/**
 * Ordering runs through WhatsApp, so every buy button on the site is a wa.me
 * link rather than a cart.
 *
 * The number lives here and nowhere else. wa.me wants digits only, country
 * code first, with no plus, spaces or dashes, so the displayed form and the
 * link form are kept apart deliberately.
 */

/** +91 96677 97712 */
const ORDER_NUMBER = '919667797712';

/** The same number, formatted for humans to read. */
export const ORDER_NUMBER_DISPLAY = '+91 96677 97712';

/**
 * A wa.me link with the first message already written. Tapping it opens
 * WhatsApp (or asks to) with the text sitting in the box, so the customer only
 * has to press send.
 */
export function orderUrl(message: string): string {
  return `https://wa.me/${ORDER_NUMBER}?text=${encodeURIComponent(message)}`;
}

/** Order a specific bag. Names the piece so the reply does not start with "which one". */
export function bagOrderUrl(bag: {
  nameTop: string;
  nameBottom: string;
  colour: string;
}): string {
  const name = `${bag.nameTop} ${bag.nameBottom}`.toLowerCase();
  return orderUrl(`Hi Kaycei, I would like to order the ${name} bag in ${bag.colour}.`);
}

/** No particular bag in mind yet. */
export const GENERAL_ORDER_URL = orderUrl('Hi Kaycei, I would like to order a bag.');
