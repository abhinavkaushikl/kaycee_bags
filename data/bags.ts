/**
 * The bag line-up.
 *
 * Copy, colourways and ordering are yours to edit — that is the point of this
 * file. What you should *not* hand-edit is `hangPoint` or the image paths:
 * those are measured and written by `scripts/export-assets.py` from the
 * catalogue masters, and merged in below from data/asset-manifest.json. If you
 * rename a slug, rename it in scripts/naming.json too and re-run the script.
 *
 * `chapter: true` is the dial that matters for page length. Each chapter pins
 * for 400vh, so seven of them is already ~28 screens of scroll. Bags left at
 * `chapter: false` still ship — they appear in the collection pile and the
 * colourway rail — they just don't get their own pinned act.
 */

import manifest from './asset-manifest.json';

export type BagTheme = {
  /** Saturated canvas fill. */
  bg: string;
  /** The contrasting border around the inset frame. */
  frame: string;
  /** Headline colour. Keep this white — contrast is checked against `bg`. */
  ink: string;
  /** Used for the progress fill, the arrow chip and the callout leaders. */
  accent: string;
};

export type Bag = {
  slug: string;
  /** Catalogue SKU, for tracing a tile back to the line sheet. */
  sku: string;
  /** Top-left word of the split headline. */
  nameTop: string;
  /** Bottom-right word of the split headline. */
  nameBottom: string;
  /** Body copy, bottom-left. */
  line: string;
  /** Two-word headline the slot-machine rolls to on the flip. */
  flipHeadline: [string, string];
  /** Body copy after the flip. */
  flipLine: string;
  theme: BagTheme;
  frontImg: string;
  /** Real close-up where one exists, otherwise null and the CSS crop is used. */
  chainImg: string | null;
  /**
   * Where to centre the CSS-crop fallback when `chainImg` is null, as
   * object-position percentages. Points at the hardware on each bag.
   */
  chainFocus: [number, number];
  /** Normalised pivot the pendulum hangs from. Measured off the alpha channel. */
  hangPoint: [number, number];
  intrinsic: [number, number];
  /** Straight from the catalogue. `reshoot` means it is upscaled — see README. */
  resolutionGrade: 'production' | 'web-ok' | 'reshoot';
  /** Catalogue line this bag belongs to. Drives the Kids section. */
  productLine: 'puffer' | 'fungoofun' | 'home' | 'kids';
  colour: string;
  /** Gets its own pinned chapter. */
  chapter: boolean;
  alt: string;
};

type ManifestBag = (typeof manifest.bags)[number];
const assets = new Map<string, ManifestBag>(manifest.bags.map((b) => [b.slug, b]));

/** Editorial content, keyed by slug. Merged with measured asset data below. */
type BagCopy = Omit<
  Bag,
  | 'frontImg'
  | 'chainImg'
  | 'hangPoint'
  | 'intrinsic'
  | 'resolutionGrade'
  | 'colour'
  | 'sku'
  | 'productLine'
>;

const COPY: BagCopy[] = [
  {
    slug: 'bubblegum-pink-1284',
    nameTop: 'BUBBLE',
    nameBottom: 'GLOSS',
    line: 'Inflatable gloss in bubblegum pink. Twin handles, a strap that unclips, a glitter star on the zip.',
    flipHeadline: ['PUMP', 'UP'],
    flipLine: 'Blow it up for volume, roll it flat for the suitcase.',
    theme: { bg: '#D66176', frame: '#65E2A6', ink: '#FFFFFF', accent: '#65E2A6' },
    chainFocus: [50, 26],
    chapter: true,
    alt: 'Bubblegum pink inflatable quilted handbag with twin glitter handles, a detachable shoulder strap and a pink star charm',
  },
  {
    slug: 'lilac-purple-1284',
    nameTop: 'LILAC',
    nameBottom: 'LIFT',
    line: 'See-through lilac, inflated taut, with a mirror-silver heart swinging off the clasp.',
    flipHeadline: ['HEART', 'ON'],
    flipLine: 'The heart charm unclips. The shine does not.',
    theme: { bg: '#9B6FA6', frame: '#8ABF56', ink: '#FFFFFF', accent: '#8ABF56' },
    chainFocus: [50, 26],
    chapter: true,
    alt: 'Translucent lilac inflatable quilted handbag with glitter handles, a detachable strap and a silver heart charm',
  },
  {
    slug: 'silver-1284',
    nameTop: 'CHROME',
    nameBottom: 'POP',
    line: 'Liquid-silver panels pumped tight. Catches every light in the room and keeps it.',
    flipHeadline: ['STAR', 'POWER'],
    flipLine: 'Sequin star on a cord, silver on silver, nothing subtle.',
    theme: { bg: '#959996', frame: '#B956BF', ink: '#FFFFFF', accent: '#B956BF' },
    chainFocus: [50, 26],
    chapter: true,
    alt: 'Mirror silver inflatable quilted handbag with twin glitter handles, a detachable strap and a silver star charm',
  },
  {
    slug: 'lilac-purple-1285',
    nameTop: 'BUBBLE',
    nameBottom: 'SHOPPER',
    line: 'Full-size shopper in transparent lilac. Bubble grid, eyelet webbing straps, room for all of it.',
    flipHeadline: ['BIG', 'AIR'],
    flipLine: 'Valve sits at the base. Open it and the whole bag packs down to nothing.',
    theme: { bg: '#A672AB', frame: '#7EBF56', ink: '#FFFFFF', accent: '#7EBF56' },
    chainFocus: [50, 26],
    chapter: true,
    alt: 'Large translucent lilac inflatable bubble-grid shopper tote with silver webbing shoulder straps and a silver heart charm',
  },
  {
    slug: 'silver-1285',
    nameTop: 'SILVER',
    nameBottom: 'SHOPPER',
    line: 'The big bubble shopper in mirror finish. Shoulder straps, heart charm, no weight at all.',
    flipHeadline: ['FLAT', 'PACK'],
    flipLine: 'Press the air out and it folds into a coat pocket.',
    theme: { bg: '#90989E', frame: '#BF6256', ink: '#FFFFFF', accent: '#BF6256' },
    chainFocus: [50, 26],
    chapter: true,
    alt: 'Large mirror silver inflatable bubble-grid shopper tote with webbing shoulder straps and a heart charm',
  },
  {
    slug: 'lavender-1289',
    nameTop: 'MINI',
    nameBottom: 'LAVENDER',
    line: 'Palm-sized crossbody, inflated square, zip across the top. Phone, cards, lip balm, done.',
    flipHeadline: ['SMALL', 'TALK'],
    flipLine: 'Thin webbing strap, silver heart, nothing else to think about.',
    theme: { bg: '#9055AB', frame: '#95BF56', ink: '#FFFFFF', accent: '#95BF56' },
    chainFocus: [50, 26],
    chapter: true,
    alt: 'Small lavender inflatable square crossbody bag with a thin webbing strap and a silver heart charm',
  },
  {
    slug: 'silver-1289',
    nameTop: 'MINI',
    nameBottom: 'CHROME',
    line: 'The little square crossbody in mirror silver. Long thin strap, zip top, that is the whole brief.',
    flipHeadline: ['POCKET', 'SIZE'],
    flipLine: 'Fits the essentials and absolutely nothing you do not need.',
    theme: { bg: '#868A8E', frame: '#BF6356', ink: '#FFFFFF', accent: '#BF6356' },
    chainFocus: [50, 26],
    chapter: true,
    alt: 'Small mirror silver inflatable square crossbody bag with a thin strap and a silver heart charm',
  },
  {
    slug: 'lilac-purple-1290',
    nameTop: 'KNOT',
    nameBottom: 'LILAC',
    line: 'Smocked lilac panels knotted diamond by diamond, eyelet straps, star on a rope pull.',
    flipHeadline: ['TIED', 'UP'],
    flipLine: 'Every diamond is knotted by hand. The texture is the entire point.',
    theme: { bg: '#9891B3', frame: '#BFB556', ink: '#FFFFFF', accent: '#BFB556' },
    chainFocus: [50, 26],
    chapter: true,
    alt: 'Large translucent lilac inflatable shopper with hand-knotted diamond smocking, eyelet webbing handles and a star charm',
  },
  {
    slug: 'silver-1290',
    nameTop: 'KNOT',
    nameBottom: 'CHROME',
    line: 'Mirror-silver smocking, knotted diamond by diamond, with a glitter star on a rope pull.',
    flipHeadline: ['FULL', 'SHINE'],
    flipLine: 'Eyelet webbing handles, sized for a laptop and a lunch.',
    theme: { bg: '#888E94', frame: '#BF6B56', ink: '#FFFFFF', accent: '#BF6B56' },
    chainFocus: [50, 26],
    chapter: true,
    alt: 'Large mirror silver inflatable shopper with hand-knotted diamond smocking, eyelet webbing handles and a glitter star charm',
  },
  {
    slug: 'lavender-1291',
    nameTop: 'BUNNY',
    nameBottom: 'PACK',
    line: 'A small inflatable backpack in lilac, printed with bunnies, plush bunny clipped to the front.',
    flipHeadline: ['FEATHER', 'LIGHT'],
    flipLine: 'Front zip pocket, soft straps, light enough for small shoulders.',
    theme: { bg: '#AC93BC', frame: '#A3C659', ink: '#FFFFFF', accent: '#A3C659' },
    chainFocus: [50, 26],
    chapter: false,
    alt: 'Lilac inflatable children\'s backpack printed with bunnies and rainbows, with a front zip pocket and a plush bunny charm',
  },
  {
    slug: 'lavender-1292',
    nameTop: 'MINI',
    nameBottom: 'BUNNY',
    line: 'The smaller bunny backpack. Same lilac print, same plush friend, scaled down.',
    flipHeadline: ['TINY', 'TRIPS'],
    flipLine: 'Wipes clean with a cloth. Survives juice.',
    theme: { bg: '#B193B3', frame: '#7DBF56', ink: '#FFFFFF', accent: '#7DBF56' },
    chainFocus: [50, 26],
    chapter: false,
    alt: 'Small lilac inflatable children\'s backpack with a bunny print, front zip pocket and a plush bunny charm',
  },
  {
    slug: 'lavender-1293',
    nameTop: 'BUNNY',
    nameBottom: 'SLING',
    line: 'Bunny-print crossbody in lilac with an adjustable strap and a plush bunny on the zip.',
    flipHeadline: ['HANDS', 'FREE'],
    flipLine: 'Sits at the hip, zips shut, holds the important small things.',
    theme: { bg: '#AE91B8', frame: '#91C257', ink: '#FFFFFF', accent: '#91C257' },
    chainFocus: [50, 26],
    chapter: false,
    alt: 'Lilac inflatable children\'s crossbody bag with a bunny print, adjustable strap and a plush bunny charm',
  },
  {
    slug: 'lavender-1295',
    nameTop: 'HALF',
    nameBottom: 'MOON',
    line: 'Half-moon crossbody, lilac bunny print, plush bunny along for the ride.',
    flipHeadline: ['SOFT', 'LANDING'],
    flipLine: 'Rounded all over, zip across the top, nothing sharp anywhere.',
    theme: { bg: '#A68CB6', frame: '#9DC056', ink: '#FFFFFF', accent: '#9DC056' },
    chainFocus: [50, 26],
    chapter: false,
    alt: 'Lilac half-moon inflatable children\'s crossbody bag with a bunny print and a plush bunny charm',
  },
  {
    slug: 'blush-pink-1296',
    nameTop: 'UNICORN',
    nameBottom: 'PACK',
    line: 'Pink inflatable backpack covered in unicorns, with a bead charm on the front pocket.',
    flipHeadline: ['RAINBOW', 'READY'],
    flipLine: 'Front zip pocket for treasures, main zip for everything else.',
    theme: { bg: '#D26490', frame: '#63DE88', ink: '#FFFFFF', accent: '#63DE88' },
    chainFocus: [50, 26],
    chapter: false,
    alt: 'Pink inflatable children\'s backpack printed with unicorns and rainbows, with a front zip pocket and a pink bead charm',
  },
  {
    slug: 'blush-pink-1297',
    nameTop: 'UNICORN',
    nameBottom: 'SLING',
    line: 'Square crossbody in unicorn pink, adjustable glitter strap, pearly bead charm.',
    flipHeadline: ['EVERY', 'DAY'],
    flipLine: 'Light, wipeable, and small enough to forget you are wearing it.',
    theme: { bg: '#D66290', frame: '#65E28B', ink: '#FFFFFF', accent: '#65E28B' },
    chainFocus: [50, 26],
    chapter: false,
    alt: 'Pink inflatable children\'s square crossbody bag with a unicorn print, glitter strap and pink bead charm',
  },
  {
    slug: 'blush-pink-1298',
    nameTop: 'PEARL',
    nameBottom: 'POUCH',
    line: 'Rounded unicorn-print crossbody with a glitter strap and a string of pink beads.',
    flipHeadline: ['ROUND', 'TRIP'],
    flipLine: 'Zips the whole way round. Nothing escapes.',
    theme: { bg: '#D3648E', frame: '#64DF8B', ink: '#FFFFFF', accent: '#64DF8B' },
    chainFocus: [50, 26],
    chapter: false,
    alt: 'Pink rounded inflatable children\'s crossbody bag with a unicorn print, glitter strap and pink bead charm',
  },
  {
    slug: 'blush-pink-1299',
    nameTop: 'UNICORN',
    nameBottom: 'TOTE',
    line: 'Open-top tote in unicorn pink with glitter webbing handles and a bead charm.',
    flipHeadline: ['CARRY', 'ON'],
    flipLine: 'Big enough for a swim kit, light enough to carry itself.',
    theme: { bg: '#CA618D', frame: '#5FD580', ink: '#FFFFFF', accent: '#5FD580' },
    chainFocus: [50, 26],
    chapter: false,
    alt: 'Pink inflatable children\'s tote bag with a unicorn print, glitter webbing handles and a pink bead charm',
  },
  {
    slug: 'blush-pink-1300',
    nameTop: 'PARTY',
    nameBottom: 'MODE',
    line: 'Little boston bag in unicorn pink. Twin glitter handles, zip top, beads on the pull.',
    flipHeadline: ['GOODY', 'BAG'],
    flipLine: 'The one that goes to the party and comes back sticky.',
    theme: { bg: '#C6658D', frame: '#5ED17E', ink: '#FFFFFF', accent: '#5ED17E' },
    chainFocus: [50, 26],
    chapter: false,
    alt: 'Pink inflatable children\'s boston handbag with a unicorn print, twin glitter handles and a pink bead charm',
  },
];

function merge(copy: BagCopy): Bag {
  const asset = assets.get(copy.slug);
  if (!asset) {
    throw new Error(
      `No exported asset for bag "${copy.slug}". Add it to scripts/naming.json and run scripts/export-assets.py.`,
    );
  }
  return {
    ...copy,
    sku: asset.sku,
    colour: asset.colour,
    frontImg: asset.front,
    chainImg: asset.chain ?? null,
    hangPoint: asset.hangPoint as [number, number],
    intrinsic: asset.intrinsic as [number, number],
    resolutionGrade: asset.resolutionGrade as Bag['resolutionGrade'],
    productLine: (asset.line ?? 'puffer') as Bag['productLine'],
  };
}

export const BAGS: Bag[] = COPY.map(merge);

/** Only these get a pinned 400vh act. Order here is the order on the page. */
export const CHAPTERS: Bag[] = BAGS.filter((b) => b.chapter);

/** The children's line, rendered as its own section rather than in the pile. */
export const KIDS: Bag[] = BAGS.filter((b) => b.productLine === 'kids');

/** Everything that is not a kids bag, for the grown-up line-up. */
export const ADULT: Bag[] = BAGS.filter((b) => b.productLine !== 'kids');

export const getBag = (slug: string) => BAGS.find((b) => b.slug === slug);

/** Two-digit section index, "(01)" style. */
export const chapterIndex = (slug: string) => {
  const i = CHAPTERS.findIndex((b) => b.slug === slug);
  return i < 0 ? '00' : String(i + 1).padStart(2, '0');
};
