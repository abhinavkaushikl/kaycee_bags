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
  'frontImg' | 'chainImg' | 'hangPoint' | 'intrinsic' | 'resolutionGrade' | 'colour' | 'sku'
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
    chapter: true,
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
    chapter: true,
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
    chapter: true,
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
    chapter: true,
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
    chapter: true,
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
    chapter: true,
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
    chapter: true,
    alt: 'Red silicone bucket tote with a round cut-out handle and six FunGooFun charms across the front',
  },
  {
    slug: 'bubblegum-pink-1284',
    nameTop: 'BUBBLEGUM',
    nameBottom: 'PINK',
    line: 'Inflatable gloss, quilted all over. Packs flat, shows up loud.',
    flipHeadline: ['AIR', 'MAIL'],
    flipLine: 'Charm clipped at the handle, strap you can drop. Two bags in one.',
    theme: { bg: '#D66176', frame: '#65E2A6', ink: '#FFFFFF', accent: '#65E2A6' },
    chainFocus: [50, 26],
    chapter: false,
    alt: 'Bubblegum Pink inflatable quilted puffer handbag with top handles, a detachable shoulder strap and a charm, style 1284',
  },
  {
    slug: 'lilac-purple-1284',
    nameTop: 'LILAC',
    nameBottom: 'PURPLE',
    line: 'Air-filled panels, high shine. Weighs nothing, says plenty.',
    flipHeadline: ['PUMP', 'ACTION'],
    flipLine: 'Shoulder strap on, strap off. It reads differently every time.',
    theme: { bg: '#9B6FA6', frame: '#8ABF56', ink: '#FFFFFF', accent: '#8ABF56' },
    chainFocus: [50, 26],
    chapter: false,
    alt: 'Lilac Purple inflatable quilted puffer handbag with top handles, a detachable shoulder strap and a charm, style 1284',
  },
  {
    slug: 'silver-1284',
    nameTop: 'SILVER',
    nameBottom: 'PUFFER',
    line: 'Blow-up quilting with a mirror finish. Built for being looked at.',
    flipHeadline: ['FULL', 'VOLUME'],
    flipLine: 'Comes with the charm. Keeping it on is your call.',
    theme: { bg: '#959996', frame: '#B956BF', ink: '#FFFFFF', accent: '#B956BF' },
    chainFocus: [50, 26],
    chapter: false,
    alt: 'Silver inflatable quilted puffer handbag with top handles, a detachable shoulder strap and a charm, style 1284',
  },
  {
    slug: 'lilac-purple-1285',
    nameTop: 'LILAC',
    nameBottom: 'PURPLE',
    line: 'Glossy inflated diamonds and a detachable strap. Deflate it for the suitcase.',
    flipHeadline: ['SOFT', 'LAUNCH'],
    flipLine: 'Clip it, sling it, let it bounce. Nothing here is precious.',
    theme: { bg: '#A672AB', frame: '#7EBF56', ink: '#FFFFFF', accent: '#7EBF56' },
    chainFocus: [50, 26],
    chapter: true,
    alt: 'Lilac Purple inflatable quilted puffer handbag with top handles, a detachable shoulder strap and a charm, style 1285',
  },
  {
    slug: 'silver-1285',
    nameTop: 'SILVER',
    nameBottom: 'PUFFER',
    line: 'Inflatable gloss, quilted all over. Packs flat, shows up loud.',
    flipHeadline: ['AIR', 'MAIL'],
    flipLine: 'Charm clipped at the handle, strap you can drop. Two bags in one.',
    theme: { bg: '#90989E', frame: '#BF6256', ink: '#FFFFFF', accent: '#BF6256' },
    chainFocus: [50, 26],
    chapter: false,
    alt: 'Silver inflatable quilted puffer handbag with top handles, a detachable shoulder strap and a charm, style 1285',
  },
  {
    slug: 'lavender-1289',
    nameTop: 'LAVENDER',
    nameBottom: 'PUFFER',
    line: 'Air-filled panels, high shine. Weighs nothing, says plenty.',
    flipHeadline: ['PUMP', 'ACTION'],
    flipLine: 'Shoulder strap on, strap off. It reads differently every time.',
    theme: { bg: '#9055AB', frame: '#95BF56', ink: '#FFFFFF', accent: '#95BF56' },
    chainFocus: [50, 26],
    chapter: false,
    alt: 'Lavender inflatable quilted puffer handbag with top handles, a detachable shoulder strap and a charm, style 1289',
  },
  {
    slug: 'silver-1289',
    nameTop: 'SILVER',
    nameBottom: 'PUFFER',
    line: 'Blow-up quilting with a mirror finish. Built for being looked at.',
    flipHeadline: ['FULL', 'VOLUME'],
    flipLine: 'Comes with the charm. Keeping it on is your call.',
    theme: { bg: '#868A8E', frame: '#BF6356', ink: '#FFFFFF', accent: '#BF6356' },
    chainFocus: [50, 26],
    chapter: false,
    alt: 'Silver inflatable quilted puffer handbag with top handles, a detachable shoulder strap and a charm, style 1289',
  },
  {
    slug: 'lilac-purple-1290',
    nameTop: 'LILAC',
    nameBottom: 'PURPLE',
    line: 'Glossy inflated diamonds and a detachable strap. Deflate it for the suitcase.',
    flipHeadline: ['SOFT', 'LAUNCH'],
    flipLine: 'Clip it, sling it, let it bounce. Nothing here is precious.',
    theme: { bg: '#9891B3', frame: '#BFB556', ink: '#FFFFFF', accent: '#BFB556' },
    chainFocus: [50, 26],
    chapter: false,
    alt: 'Lilac Purple inflatable quilted puffer handbag with top handles, a detachable shoulder strap and a charm, style 1290',
  },
  {
    slug: 'silver-1290',
    nameTop: 'SILVER',
    nameBottom: 'PUFFER',
    line: 'Inflatable gloss, quilted all over. Packs flat, shows up loud.',
    flipHeadline: ['AIR', 'MAIL'],
    flipLine: 'Charm clipped at the handle, strap you can drop. Two bags in one.',
    theme: { bg: '#888E94', frame: '#BF6B56', ink: '#FFFFFF', accent: '#BF6B56' },
    chainFocus: [50, 26],
    chapter: true,
    alt: 'Silver inflatable quilted puffer handbag with top handles, a detachable shoulder strap and a charm, style 1290',
  },
  {
    slug: 'lavender-1291',
    nameTop: 'LAVENDER',
    nameBottom: 'PUFFER',
    line: 'Air-filled panels, high shine. Weighs nothing, says plenty.',
    flipHeadline: ['PUMP', 'ACTION'],
    flipLine: 'Shoulder strap on, strap off. It reads differently every time.',
    theme: { bg: '#AC93BC', frame: '#A3C659', ink: '#FFFFFF', accent: '#A3C659' },
    chainFocus: [50, 26],
    chapter: false,
    alt: 'Lavender inflatable quilted puffer handbag with top handles, a detachable shoulder strap and a charm, style 1291',
  },
  {
    slug: 'lavender-1292',
    nameTop: 'LAVENDER',
    nameBottom: 'PUFFER',
    line: 'Blow-up quilting with a mirror finish. Built for being looked at.',
    flipHeadline: ['FULL', 'VOLUME'],
    flipLine: 'Comes with the charm. Keeping it on is your call.',
    theme: { bg: '#B193B3', frame: '#7DBF56', ink: '#FFFFFF', accent: '#7DBF56' },
    chainFocus: [50, 26],
    chapter: false,
    alt: 'Lavender inflatable quilted puffer handbag with top handles, a detachable shoulder strap and a charm, style 1292',
  },
  {
    slug: 'lavender-1293',
    nameTop: 'LAVENDER',
    nameBottom: 'PUFFER',
    line: 'Glossy inflated diamonds and a detachable strap. Deflate it for the suitcase.',
    flipHeadline: ['SOFT', 'LAUNCH'],
    flipLine: 'Clip it, sling it, let it bounce. Nothing here is precious.',
    theme: { bg: '#AE91B8', frame: '#91C257', ink: '#FFFFFF', accent: '#91C257' },
    chainFocus: [50, 26],
    chapter: false,
    alt: 'Lavender inflatable quilted puffer handbag with top handles, a detachable shoulder strap and a charm, style 1293',
  },
  {
    slug: 'lavender-1295',
    nameTop: 'LAVENDER',
    nameBottom: 'PUFFER',
    line: 'Inflatable gloss, quilted all over. Packs flat, shows up loud.',
    flipHeadline: ['AIR', 'MAIL'],
    flipLine: 'Charm clipped at the handle, strap you can drop. Two bags in one.',
    theme: { bg: '#A68CB6', frame: '#9DC056', ink: '#FFFFFF', accent: '#9DC056' },
    chainFocus: [50, 26],
    chapter: false,
    alt: 'Lavender inflatable quilted puffer handbag with top handles, a detachable shoulder strap and a charm, style 1295',
  },
  {
    slug: 'blush-pink-1296',
    nameTop: 'BLUSH',
    nameBottom: 'PINK',
    line: 'Air-filled panels, high shine. Weighs nothing, says plenty.',
    flipHeadline: ['PUMP', 'ACTION'],
    flipLine: 'Shoulder strap on, strap off. It reads differently every time.',
    theme: { bg: '#D26490', frame: '#63DE88', ink: '#FFFFFF', accent: '#63DE88' },
    chainFocus: [50, 26],
    chapter: false,
    alt: 'Blush Pink inflatable quilted puffer handbag with top handles, a detachable shoulder strap and a charm, style 1296',
  },
  {
    slug: 'blush-pink-1297',
    nameTop: 'BLUSH',
    nameBottom: 'PINK',
    line: 'Blow-up quilting with a mirror finish. Built for being looked at.',
    flipHeadline: ['FULL', 'VOLUME'],
    flipLine: 'Comes with the charm. Keeping it on is your call.',
    theme: { bg: '#D66290', frame: '#65E28B', ink: '#FFFFFF', accent: '#65E28B' },
    chainFocus: [50, 26],
    chapter: true,
    alt: 'Blush Pink inflatable quilted puffer handbag with top handles, a detachable shoulder strap and a charm, style 1297',
  },
  {
    slug: 'blush-pink-1298',
    nameTop: 'BLUSH',
    nameBottom: 'PINK',
    line: 'Glossy inflated diamonds and a detachable strap. Deflate it for the suitcase.',
    flipHeadline: ['SOFT', 'LAUNCH'],
    flipLine: 'Clip it, sling it, let it bounce. Nothing here is precious.',
    theme: { bg: '#D3648E', frame: '#64DF8B', ink: '#FFFFFF', accent: '#64DF8B' },
    chainFocus: [50, 26],
    chapter: false,
    alt: 'Blush Pink inflatable quilted puffer handbag with top handles, a detachable shoulder strap and a charm, style 1298',
  },
  {
    slug: 'blush-pink-1299',
    nameTop: 'BLUSH',
    nameBottom: 'PINK',
    line: 'Inflatable gloss, quilted all over. Packs flat, shows up loud.',
    flipHeadline: ['AIR', 'MAIL'],
    flipLine: 'Charm clipped at the handle, strap you can drop. Two bags in one.',
    theme: { bg: '#CA618D', frame: '#5FD580', ink: '#FFFFFF', accent: '#5FD580' },
    chainFocus: [50, 26],
    chapter: false,
    alt: 'Blush Pink inflatable quilted puffer handbag with top handles, a detachable shoulder strap and a charm, style 1299',
  },
  {
    slug: 'blush-pink-1300',
    nameTop: 'BLUSH',
    nameBottom: 'PINK',
    line: 'Air-filled panels, high shine. Weighs nothing, says plenty.',
    flipHeadline: ['PUMP', 'ACTION'],
    flipLine: 'Shoulder strap on, strap off. It reads differently every time.',
    theme: { bg: '#C6658D', frame: '#5ED17E', ink: '#FFFFFF', accent: '#5ED17E' },
    chainFocus: [50, 26],
    chapter: false,
    alt: 'Blush Pink inflatable quilted puffer handbag with top handles, a detachable shoulder strap and a charm, style 1300',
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
  };
}

export const BAGS: Bag[] = COPY.map(merge);

/** Only these get a pinned 400vh act. Order here is the order on the page. */
export const CHAPTERS: Bag[] = BAGS.filter((b) => b.chapter);

export const getBag = (slug: string) => BAGS.find((b) => b.slug === slug);

/** Two-digit section index, "(01)" style. */
export const chapterIndex = (slug: string) => {
  const i = CHAPTERS.findIndex((b) => b.slug === slug);
  return i < 0 ? '00' : String(i + 1).padStart(2, '0');
};
