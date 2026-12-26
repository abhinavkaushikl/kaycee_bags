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
    slug: 'valencia-orange',
    nameTop: 'VALENCIA',
    nameBottom: 'ORANGE',
    line: 'Zero chill, full capacity. Fits your phone, your snacks and your whole main-character arc.',
    flipHeadline: ['CHAIN', 'REACTION'],
    flipLine: "Chunky links. Loud clasp. Heard before you're seen.",
    theme: { bg: '#FF8A1F', frame: '#A78BFA', ink: '#FFFFFF', accent: '#FF4F9A' },
    chainFocus: [16, 32],
    chapter: true,
    alt: 'Marigold orange petal-quilted puffer bucket bag with twin top handles and a silver chain strap',
  },
  {
    slug: 'cherry-gloss',
    nameTop: 'CHERRY',
    nameBottom: 'GLOSS',
    line: 'Patent red, zero subtlety. Catches the light and the occasional stare.',
    flipHeadline: ['HIGH', 'SHINE'],
    flipLine: 'Gathered seams, wipe-clean finish. Rain is not the main character.',
    theme: { bg: '#2F5BFF', frame: '#C6F432', ink: '#FFFFFF', accent: '#FFE066' },
    chainFocus: [50, 18],
    chapter: false,
    alt: 'Glossy red patent puffer hobo with gathered panels and a single shoulder strap',
  },
  {
    slug: 'butter-boston',
    nameTop: 'BUTTER',
    nameBottom: 'BOSTON',
    line: 'Cream on cream. Goes with the fit you panic-bought at midnight.',
    flipHeadline: ['SOFT', 'SERVE'],
    flipLine: 'Quilted panels, structured base. Slouches on purpose, not by accident.',
    theme: { bg: '#A78BFA', frame: '#FFE066', ink: '#FFFFFF', accent: '#FF8A1F' },
    chainFocus: [50, 16],
    chapter: false,
    alt: 'Ivory cream quilted puffer Boston bag with short rolled top handles',
  },
  {
    slug: 'sage-mode',
    nameTop: 'SAGE',
    nameBottom: 'MODE',
    line: 'Two-tone, no notes. Sage up front, blush where it counts.',
    flipHeadline: ['COLOUR', 'BLOCK'],
    flipLine: 'Grid quilting, contrast gusset. Reads expensive from across the room.',
    theme: { bg: '#FF4F9A', frame: '#C6F432', ink: '#FFFFFF', accent: '#2F5BFF' },
    chainFocus: [78, 46],
    chapter: false,
    alt: 'Sage green grid-quilted puffer Boston bag with a blush pink side panel',
  },
  {
    slug: 'night-shift',
    nameTop: 'NIGHT',
    nameBottom: 'SHIFT',
    line: 'Black gloss, pink straps. Dressed for the 2am part of the night.',
    flipHeadline: ['AFTER', 'HOURS'],
    flipLine: 'Wide mouth, flat base. Swallows a laptop and a change of plans.',
    theme: { bg: '#A78BFA', frame: '#FF4F9A', ink: '#FFFFFF', accent: '#C6F432' },
    chainFocus: [50, 22],
    chapter: false,
    alt: 'Black high-gloss puffer shopper tote with fuchsia pink shoulder straps and a pink card holder',
  },
  {
    slug: 'caramel-swirl',
    nameTop: 'CARAMEL',
    nameBottom: 'SWIRL',
    line: 'Ruched, slouchy, built to sit on your shoulder like it already lives there.',
    flipHeadline: ['TWIST', 'TIE'],
    flipLine: 'Gathered body, one looped handle. A single motion, on and gone.',
    theme: { bg: '#2F5BFF', frame: '#FF8A1F', ink: '#FFFFFF', accent: '#FFE066' },
    chainFocus: [50, 20],
    chapter: false,
    alt: 'Camel brown ruched puffer hobo bag with a twisted loop handle',
  },
  {
    slug: 'blackout-pack',
    nameTop: 'BLACKOUT',
    nameBottom: 'PACK',
    line: 'Padded straps, orange stripe. For the commute and whatever follows it.',
    flipHeadline: ['CARRY', 'ON'],
    flipLine: 'Quilted back panel, single zip. Fits the 15-inch and the gym kit.',
    theme: { bg: '#FF8A1F', frame: '#0E0B1F', ink: '#FFFFFF', accent: '#C6F432' },
    chainFocus: [50, 14],
    chapter: false,
    alt: 'Black quilted puffer commuter backpack with a vertical orange stripe and padded straps',
  },

  /* ---- scaffolded: no pinned chapter yet, live in the pile and the rail ---- */
  {
    slug: 'amber-pleat',
    nameTop: 'AMBER',
    nameBottom: 'PLEAT',
    line: 'Pleated body, tan finish. Quietly the loudest thing you own.',
    flipHeadline: ['FOLD', 'LINE'],
    flipLine: 'Knife pleats that hold their shape through a full day out.',
    theme: { bg: '#FF4F9A', frame: '#FFE066', ink: '#FFFFFF', accent: '#2F5BFF' },
    chainFocus: [50, 18],
    chapter: false,
    alt: 'Caramel tan pleated puffer hobo bag with a shoulder-length handle',
  },
  {
    slug: 'copper-chain',
    nameTop: 'COPPER',
    nameBottom: 'CHAIN',
    line: 'Chain strap, puffed body. Clinks when you walk, entirely on purpose.',
    flipHeadline: ['LINK', 'UP'],
    flipLine: 'Detachable chain, two carry heights. Shoulder or hand, your call.',
    theme: { bg: '#2F5BFF', frame: '#FF8A1F', ink: '#FFFFFF', accent: '#C6F432' },
    chainFocus: [76, 40],
    chapter: false,
    alt: 'Amber orange puffer bucket bag with a detachable silver chain strap',
  },
  {
    slug: 'scarlet-pillow',
    nameTop: 'SCARLET',
    nameBottom: 'PILLOW',
    line: 'Round, red, slightly ridiculous. Softest thing in the room.',
    flipHeadline: ['OFF', 'DUTY'],
    flipLine: 'One rolled handle, no hardware. Nothing to fumble with.',
    theme: { bg: '#A78BFA', frame: '#C6F432', ink: '#FFFFFF', accent: '#FFE066' },
    chainFocus: [50, 16],
    chapter: false,
    alt: 'Rounded scarlet red puffer hobo bag with a single rolled handle',
  },
  {
    slug: 'ribbon-drop',
    nameTop: 'RIBBON',
    nameBottom: 'DROP',
    line: "An actual bow, structurally. Wear it, don't explain it.",
    flipHeadline: ['TIED', 'UP'],
    flipLine: 'The bow is the handle. Grab it anywhere along the loop.',
    theme: { bg: '#2F5BFF', frame: '#FF4F9A', ink: '#FFFFFF', accent: '#FFE066' },
    chainFocus: [40, 24],
    chapter: false,
    alt: 'Red patent puffer top-handle bag shaped as an oversized bow',
  },
  {
    slug: 'petal-red',
    nameTop: 'PETAL',
    nameBottom: 'RED',
    line: 'Segmented petals, long strap. Blooms the second you set it down.',
    flipHeadline: ['OPEN', 'BLOOM'],
    flipLine: 'Eight padded segments. Expands with whatever you push into it.',
    theme: { bg: '#C6F432', frame: '#0E0B1F', ink: '#0E0B1F', accent: '#FF4F9A' },
    chainFocus: [50, 14],
    chapter: false,
    alt: 'Scarlet red petal-segmented puffer shoulder bag with a long strap',
  },
  {
    slug: 'crimson-bloom',
    nameTop: 'CRIMSON',
    nameBottom: 'BLOOM',
    line: 'Gathered top, deep body. Holds a lot more than it lets on.',
    flipHeadline: ['DEEP', 'END'],
    flipLine: 'Cinched opening, wide floor. Stands up on its own when you put it down.',
    theme: { bg: '#A78BFA', frame: '#FFE066', ink: '#FFFFFF', accent: '#FF8A1F' },
    chainFocus: [50, 16],
    chapter: false,
    alt: 'Deep red petal puffer hobo bag with a gathered top opening',
  },
  {
    slug: 'quilt-stack',
    nameTop: 'QUILT',
    nameBottom: 'STACK',
    line: 'Three rows of quilting, one long tote. Groceries, gym kit, grudges.',
    flipHeadline: ['WIDE', 'LOAD'],
    flipLine: 'Horizontal build, low handles. Sits flat in a bike basket.',
    theme: { bg: '#FF8A1F', frame: '#2F5BFF', ink: '#FFFFFF', accent: '#C6F432' },
    chainFocus: [50, 20],
    chapter: false,
    alt: 'Wide scarlet red quilted puffer tote with twin top handles',
  },
  {
    slug: 'blush-boston',
    nameTop: 'BLUSH',
    nameBottom: 'BOSTON',
    line: 'Pale pink, hard lines. Soft look, firm opinions.',
    flipHeadline: ['PALE', 'FORM'],
    flipLine: 'Grid quilting over a structured frame. Keeps its shape empty.',
    theme: { bg: '#0E0B1F', frame: '#FF4F9A', ink: '#FFFFFF', accent: '#FFE066' },
    chainFocus: [50, 16],
    chapter: false,
    alt: 'Blush pink grid-quilted puffer Boston bag with short top handles',
  },
  {
    slug: 'rose-cloud',
    nameTop: 'ROSE',
    nameBottom: 'CLOUD',
    line: 'Drawstring bucket in dusty rose. Cinches shut, keeps secrets.',
    flipHeadline: ['PULL', 'TIGHT'],
    flipLine: 'Gathered drawstring top. Opens wide, closes to nothing.',
    theme: { bg: '#2F5BFF', frame: '#FFE066', ink: '#FFFFFF', accent: '#FF8A1F' },
    chainFocus: [50, 14],
    chapter: false,
    alt: 'Dusty rose pink gathered puffer bucket bag with a drawstring top',
  },
  {
    slug: 'nude-bucket',
    nameTop: 'NUDE',
    nameBottom: 'BUCKET',
    line: 'Neutral body, black strap. Goes with everything, matches nothing.',
    flipHeadline: ['PLAIN', 'SIGHT'],
    flipLine: 'Adjustable webbing strap. Crossbody, shoulder, or short.',
    theme: { bg: '#FF4F9A', frame: '#0E0B1F', ink: '#FFFFFF', accent: '#C6F432' },
    chainFocus: [36, 40],
    chapter: false,
    alt: 'Nude beige petal puffer bucket bag with a black webbing strap',
  },
  {
    slug: 'sage-grid',
    nameTop: 'SAGE',
    nameBottom: 'GRID',
    line: 'Grid quilting, leather handles. Looks like it has a job.',
    flipHeadline: ['DESK', 'SIDE'],
    flipLine: 'Flat base, upright sides. Fits a laptop without arguing.',
    theme: { bg: '#FF8A1F', frame: '#A78BFA', ink: '#FFFFFF', accent: '#2F5BFF' },
    chainFocus: [50, 18],
    chapter: false,
    alt: 'Sage green grid-quilted puffer Boston bag with rolled top handles',
  },
  {
    slug: 'green-room',
    nameTop: 'GREEN',
    nameBottom: 'ROOM',
    line: 'Gathered sage tote. Backstage energy, front-row size.',
    flipHeadline: ['BACK', 'STAGE'],
    flipLine: 'Slouched body, long strap. Wears like a jacket you forgot you had on.',
    theme: { bg: '#FF4F9A', frame: '#C6F432', ink: '#FFFFFF', accent: '#FFE066' },
    chainFocus: [50, 16],
    chapter: false,
    alt: 'Sage green gathered puffer tote with a long shoulder strap',
  },
  {
    slug: 'slate-twin',
    nameTop: 'SLATE',
    nameBottom: 'TWIN',
    line: 'Twin compartments, tan handles. Split your life down the middle.',
    flipHeadline: ['TWO', 'SIDES'],
    flipLine: 'Two quilted bodies, one frame. Keep the clean stuff clean.',
    theme: { bg: '#0E0B1F', frame: '#C6F432', ink: '#FFFFFF', accent: '#FF8A1F' },
    chainFocus: [50, 22],
    chapter: false,
    alt: 'Slate grey twin-compartment quilted puffer tote with tan leather handles',
  },
  {
    slug: 'festive-tote',
    nameTop: 'FESTIVE',
    nameBottom: 'TOTE',
    line: 'Firecracker-red silicone, cut-out handle, six charms already on board. Rinse it under the tap and go again.',
    flipHeadline: ['CHARM', 'LOADED'],
    flipLine: 'Dumpling, mooncake, a very small bomb. Swap them around until it looks like you.',
    theme: { bg: '#D22A22', frame: '#3FA34D', ink: '#FFFFFF', accent: '#F7C948' },
    chainFocus: [50, 28],
    chapter: false,
    alt: 'Red silicone bucket tote with a round cut-out handle and six FunGooFun charms across the front',
  },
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
