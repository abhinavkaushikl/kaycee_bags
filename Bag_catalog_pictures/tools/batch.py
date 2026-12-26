import sys, os, json, time, re, argparse
TOOLS=os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, TOOLS)
import numpy as np
from PIL import Image
import engine as E

ROOT=os.path.dirname(TOOLS)+"/"
SPLIT=ROOT+"01_split/"; CUT=ROOT+"02_cutout/"; CAT=ROOT+"03_catalog/"
for d in [CUT]+[CAT+x for x in ("white","studio","tint","lifestyle")]: os.makedirs(d, exist_ok=True)

ap=argparse.ArgumentParser(description="Render catalog images from 01_split cuts.")
ap.add_argument("--only", help="comma-separated SKUs to process; default is all")
ap.add_argument("--cuts", default=TOOLS+"/cuts.json", help="cuts manifest to read")
ARGS=ap.parse_args()

cuts=json.load(open(ARGS.cuts))
if ARGS.only:
    want={s.strip().upper() for s in ARGS.only.split(",") if s.strip()}
    cuts=[c for c in cuts if c["id"].upper() in want]
    missing=want-{c["id"].upper() for c in cuts}
    if missing: sys.exit(f"not in {ARGS.cuts}: {', '.join(sorted(missing))}")
TOTAL=len(cuts)

PRODUCT_RENDS=[("white","1x1",2000),("white","1x1",1000),("white","1x1",500),("white","1x1",250),
               ("white","3x4",1200),("studio","1x1",2000),("studio","1x1",1000),("studio","3x4",1200),
               ("tint","1x1",1000),("tint","1x1",500)]
LIFE_RENDS=[("lifestyle","3x4",1200),("lifestyle","1x1",1000),("lifestyle","16x9",1600)]
ASPECT={"1x1":1.0,"3x4":3/4,"16x9":16/9}

def dims(asp,w):
    a=ASPECT[asp]; return (w, round(w/a))
def hexc(c): return "#%02X%02X%02X"%tuple(int(x) for x in c) if c else None
def slug(s): return re.sub(r'[^a-z0-9]+','-',s.lower()).strip('-')
def save(im, folder, sku, asp, w):
    base=f"{CAT}{folder}/{sku.lower()}-{asp}-{w}"
    im.save(base+".webp","WEBP",quality=88,method=6)
    im.convert("RGB").save(base+".jpg","JPEG",quality=92,optimize=True,progressive=True)
    return [f"03_catalog/{folder}/{os.path.basename(base)}.webp", f"03_catalog/{folder}/{os.path.basename(base)}.jpg"]

manifest=[]; t0=time.time()
for i,c in enumerate(cuts,1):
    sku=c["id"]; src=SPLIT+sku+".png"; t=time.time(); files=[]
    try:
        if c["kind"]=="product":
            prod,dom=E.process_product(src, sku)
            prod.save(CUT+sku+".png")
            for folder,asp,w in PRODUCT_RENDS:
                size=dims(asp,w)
                bg={"white":E.bg_white(size),"studio":E.bg_studio(size),
                    "tint":E.bg_tint(size,dom)}[folder]
                im=E.stage(prod,size,bg,reflect=(folder=="studio"),
                           fill_w=0.80 if asp=="1x1" else 0.74,
                           fill_h=0.76 if asp=="1x1" else 0.70)
                files+=save(im,folder,sku,asp,w)
            cut_px=max(c["w"],c["h"]); master=f"02_cutout/{sku}.png"
        else:
            rgb,af,dom=E.process_lifestyle(src)
            for folder,asp,w in LIFE_RENDS:
                im=E.smart_crop(rgb,ASPECT[asp],af).resize(dims(asp,w),Image.LANCZOS)
                files+=save(im,folder,sku,asp,w)
            cut_px=max(c["w"],c["h"]); master=None
        manifest.append(dict(sku=sku, name=c["name"], slug=slug(sku+"-"+c["name"]),
            line=c["line"], colour=c["color"], shotType=c["kind"],
            accentHex=hexc(dom), sourceFile=c["src"], sourceBox=c["box"],
            cutPx=[c["w"],c["h"]],
            resolutionGrade=("production" if cut_px>=700 else "web-ok" if cut_px>=380 else "reshoot"),
            cutoutMaster=master, images=sorted(files)))
        print(f"[{i:2}/{TOTAL}] {sku:13} {c['kind']:9} {c['w']}x{c['h']} -> {len(files)} files  {time.time()-t:.1f}s", flush=True)
    except Exception as ex:
        print(f"[{i:2}/{TOTAL}] {sku:13} FAILED: {type(ex).__name__}: {ex}", flush=True)

# Merge into any existing catalog so a partial run (--only) keeps the rest.
CATALOG=ROOT+"catalog.json"
products=[]
if os.path.exists(CATALOG):
    products=json.load(open(CATALOG)).get("products",[])
by_sku={p["sku"]:p for p in products}
for p in manifest: by_sku[p["sku"]]=p
merged=sorted(by_sku.values(), key=lambda p:p["sku"])

json.dump(dict(generated=time.strftime("%Y-%m-%d"), brand="Kaycee",
               lines={"puffer":"Puffer Bag Collection","fungoofun":"FunGooFun Accessories","home":"Home & Living","kids":"Kids Collection"},
               count=len(merged), products=merged),
          open(CATALOG,"w"), indent=2)
print(f"\nDONE {len(manifest)} processed, {len(merged)} total in {time.time()-t0:.0f}s -> {CATALOG}")
