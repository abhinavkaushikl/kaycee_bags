import json, os
from PIL import Image, ImageDraw

SRC="/Users/abhinav/kaycee-bag-shumela/"
OUT="/Users/abhinav/kaycee-bag-shumela/Bag_catalog_pictures/01_split/"
SCR="/tmp/claude-501/-Users-abhinav-kaycee-bag-shumela/ee7707e9-3d0d-4b9f-8a26-dd322e29ea16/scratchpad/"
os.makedirs(OUT, exist_ok=True)
plan=json.load(open(SCR+"tools/split_plan.json"))

items=[]
for key,v in plan.items():
    im=Image.open(SRC+v["file"]).convert("RGB")
    if "grid" in v:
        g=v["grid"]; i=0
        for (r0,r1) in g["rows"]:
            for (c0,c1) in g["cols"]:
                items.append(dict(id=g["ids"][i], img=im.crop((c0,r0,c1,r1)),
                    kind=g["kinds"][i], line=g["line"], color=g["color"],
                    name=g["names"][i], src=v["file"], box=[c0,r0,c1,r1])); i+=1
    else:
        for c in v["cuts"]:
            b=c["box"]
            items.append(dict(id=c["id"], img=im.crop(tuple(b)), kind=c["kind"],
                line=c["line"], color=c["color"], name=c["name"], src=v["file"], box=b))

meta=[]
for it in items:
    p=OUT+it["id"]+".png"
    it["img"].save(p)
    meta.append({k:it[k] for k in ("id","kind","line","color","name","src","box")} | {"w":it["img"].width,"h":it["img"].height})
json.dump(meta, open(SCR+"tools/cuts.json","w"), indent=1)
print(f"wrote {len(items)} cuts -> {OUT}")

# ---- contact sheet for visual verification ----
COLS=6; CELL=300; PAD=10; LBL=26
rows=(len(items)+COLS-1)//COLS
sheet=Image.new("RGB",(COLS*(CELL+PAD)+PAD, rows*(CELL+PAD+LBL)+PAD),(248,248,250))
d=ImageDraw.Draw(sheet)
for i,it in enumerate(items):
    r,c=divmod(i,COLS)
    x=PAD+c*(CELL+PAD); y=PAD+r*(CELL+PAD+LBL)
    th=it["img"].copy(); th.thumbnail((CELL,CELL), Image.LANCZOS)
    cell=Image.new("RGB",(CELL,CELL),(255,255,255))
    cell.paste(th,((CELL-th.width)//2,(CELL-th.height)//2))
    sheet.paste(cell,(x,y))
    d.rectangle([x,y,x+CELL,y+CELL], outline=(210,210,215))
    d.text((x+3,y+CELL+5), f"{i+1}. {it['id']}  {it['img'].width}x{it['img'].height}", fill=(20,20,25))
sheet.save(SCR+"verify_cuts.png")
print("contact sheet ->", SCR+"verify_cuts.png", sheet.size)
