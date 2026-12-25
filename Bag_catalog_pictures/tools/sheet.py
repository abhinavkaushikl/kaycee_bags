import json, os
from PIL import Image, ImageDraw
ROOT="/Users/abhinav/kaycee-bag-shumela/Bag_catalog_pictures/"
SCR="/tmp/claude-501/-Users-abhinav-kaycee-bag-shumela/ee7707e9-3d0d-4b9f-8a26-dd322e29ea16/scratchpad/"
cat=json.load(open(ROOT+"catalog.json"))["products"]

def pick(p, folder, asp, w):
    want=f"03_catalog/{folder}/{p['sku'].lower()}-{asp}-{w}.jpg"
    return ROOT+want if os.path.exists(ROOT+want) else None

def build(folder_for, outname, title):
    COLS=6; C=340; PAD=14; LBL=30
    rows=(len(cat)+COLS-1)//COLS
    sh=Image.new("RGB",(COLS*(C+PAD)+PAD, rows*(C+PAD+LBL)+PAD+44),(252,252,253))
    d=ImageDraw.Draw(sh); d.text((PAD,16), title, fill=(10,10,15))
    for i,p in enumerate(cat):
        r,c=divmod(i,COLS); x=PAD+c*(C+PAD); y=44+PAD+r*(C+PAD+LBL)
        f=folder_for(p)
        if f and os.path.exists(f):
            im=Image.open(f).convert("RGB"); im.thumbnail((C,C),Image.LANCZOS)
            cell=Image.new("RGB",(C,C),(255,255,255)); cell.paste(im,((C-im.width)//2,(C-im.height)//2))
            sh.paste(cell,(x,y))
        d.rectangle([x,y,x+C,y+C],outline=(222,222,228))
        g=p["resolutionGrade"][0].upper()
        d.text((x+2,y+C+6), f"{p['sku']}  {p['colour'][:18]}  [{g}]", fill=(18,18,24))
    sh.save(SCR+outname, quality=90); print(outname, sh.size)

build(lambda p: pick(p,"white","1x1",500) or pick(p,"lifestyle","1x1",1000),
      "sheet_plp.jpg", "KAYCEE — primary catalogue image (white for products, lifestyle crop for on-model)  [P]roduction / [W]eb-ok / [R]eshoot")
build(lambda p: pick(p,"studio","1x1",1000) or pick(p,"lifestyle","1x1",1000),
      "sheet_studio.jpg", "KAYCEE — studio backdrop + reflection (hero / campaign tiles)")
build(lambda p: pick(p,"tint","1x1",500) or pick(p,"lifestyle","1x1",1000),
      "sheet_tint.jpg", "KAYCEE — colour-matched editorial tint (category & campaign tiles)")
