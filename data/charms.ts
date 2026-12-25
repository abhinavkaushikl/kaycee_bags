/**
 * FunGooFun charms — the two-frame story in phase 3 reads from here.
 *
 * Charms are paired. Each pair gets its own frame colouring and its own beat in
 * the pinned sequence, so `PAIRS` is what drives that section's length, not the
 * charm count. Copy is placeholder and yours to rewrite; image paths and
 * hang points come from scripts/export-assets.py.
 */

import manifest from './asset-manifest.json';

export type Charm = {
  slug: string;
  sku: string;
  name: string;
  /** One line, shown under the charm when its frame opens. */
  line: string;
  img: string;
  /** Normalised pivot the verlet rope is pinned to. Measured off the alpha. */
  hangPoint: [number, number];
  intrinsic: [number, number];
  colour: string;
  resolutionGrade: 'production' | 'web-ok' | 'reshoot';
  alt: string;
};

export type CharmPair = {
  /** Headline in the left frame, split across two lines. */
  leftWord: string;
  /** Headline in the right frame. */
  rightWord: string;
  left: string;
  right: string;
  /** Frame fills, left then right. */
  frames: [string, string];
  /** Copy for story beat 1 (closed) and beat 3 (the clink). */
  closedLine: string;
  clinkLine: string;
  /** Bag the pair lands on in beat 4. Must be a slug from data/bags.ts. */
  landsOn: string;
};

type ManifestCharm = (typeof manifest.charms)[number];
const assets = new Map<string, ManifestCharm>(manifest.charms.map((c) => [c.slug, c]));

type CharmCopy = Omit<
  Charm,
  'img' | 'hangPoint' | 'intrinsic' | 'colour' | 'resolutionGrade' | 'sku' | 'name'
> & { name: string };

const COPY: CharmCopy[] = [
  {
    slug: 'lemon-soda',
    name: 'Lemon Soda',
    line: 'Yellow silicone pouch, blue plane charm. Fits a key and an AirTag.',
    alt: 'Lemon yellow silicone charm pouch on a cord with a blue aeroplane charm',
  },
  {
    slug: 'strawberry-velvet',
    name: 'Strawberry Velvet',
    line: 'Deep red pouch on a matching cord. Clips to a strap and stays there.',
    alt: 'Strawberry red silicone charm pouch on a red cord with a blue aeroplane charm',
  },
  {
    slug: 'brown-sugar-boba',
    name: 'Brown Sugar Boba',
    line: 'Black pouch, pink lanyard. The quiet one, until you look closer.',
    alt: 'Black silicone charm pouch on a pink cord with a pink aeroplane charm',
  },
  {
    slug: 'sea-salt-cream',
    name: 'Sea Salt Cream',
    line: 'Off-white pouch, cobalt cord. Goes on the sage bags without a fight.',
    alt: 'Cream silicone charm pouch on a blue cord with a red aeroplane charm',
  },
  {
    slug: 'knockout-orange',
    name: 'Knockout',
    line: 'A boxing glove you can put your cards in. No further questions.',
    alt: 'Orange silicone boxing glove crossbody pouch with a white cuff and long strap',
  },
  {
    slug: 'knockout-mini',
    name: 'Knockout Mini',
    line: 'Same glove, smaller fist. Clips on instead of crossing over.',
    alt: 'Small orange silicone boxing glove pouch with a white cuff',
  },
  {
    slug: 'lacquer-mini',
    name: 'Lacquer Mini',
    line: 'Embossed red mini top-handle. Technically a bag. Worn like a charm.',
    alt: 'Red lacquered silicone mini top-handle bag with an embossed logo',
  },
  {
    slug: 'macaron-band',
    name: 'Macaron Band',
    line: 'Armband phone pouch in sand. For when the bag stays home.',
    alt: 'Sand coloured silicone armband phone pouch',
  },
  {
    slug: 'charm-set',
    name: 'The Full Set',
    line: 'Beads, discs and a very serious dog. Buy them together, obviously.',
    alt: 'Set of decorative charms including orange beads, a patterned disc and a dog charm',
  },
];

function merge(copy: CharmCopy): Charm {
  const asset = assets.get(copy.slug);
  if (!asset) {
    throw new Error(
      `No exported asset for charm "${copy.slug}". Add it to scripts/naming.json and run scripts/export-assets.py.`,
    );
  }
  return {
    ...copy,
    sku: asset.sku,
    colour: asset.colour,
    img: asset.front,
    hangPoint: asset.hangPoint as [number, number],
    intrinsic: asset.intrinsic as [number, number],
    resolutionGrade: asset.resolutionGrade as Charm['resolutionGrade'],
  };
}

export const CHARMS: Charm[] = COPY.map(merge);

/** Each pair is one scrubbed beat of the two-frame story. */
export const PAIRS: CharmPair[] = [
  {
    leftWord: 'CLIP IT',
    rightWord: 'FLEX IT',
    left: 'lemon-soda',
    right: 'strawberry-velvet',
    frames: ['#FF4F9A', '#2F5BFF'],
    closedLine: 'Your bag. Your rules.',
    clinkLine: 'Add a little plot twist.',
    landsOn: 'valencia-orange',
  },
  {
    leftWord: 'MIX IT',
    rightWord: 'MATCH IT',
    left: 'brown-sugar-boba',
    right: 'sea-salt-cream',
    frames: ['#C6F432', '#A78BFA'],
    closedLine: 'Two pouches, one strap.',
    clinkLine: 'Now they match on purpose.',
    landsOn: 'sage-mode',
  },
  {
    leftWord: 'SWING IT',
    rightWord: 'RING IT',
    left: 'knockout-orange',
    right: 'lacquer-mini',
    frames: ['#FF8A1F', '#0E0B1F'],
    closedLine: 'One glove, one mini.',
    clinkLine: 'They land, the bag swings.',
    landsOn: 'night-shift',
  },
];

export const getCharm = (slug: string) => CHARMS.find((c) => c.slug === slug);
