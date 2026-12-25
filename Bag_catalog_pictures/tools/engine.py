"""Kaycee catalog image engine: cutout -> colour-correct -> normalise -> stage."""
import os, json, colorsys
import numpy as np
from PIL import Image, ImageFilter, ImageEnhance
from scipy import ndimage
from rembg import remove, new_session

WORK = 1600
SESSION = new_session("u2net")

# ---------------------------------------------------------------- utilities
def upscale(im, target=WORK):
    w, h = im.size
    s = target / max(w, h)
    if s > 1.02:
        im = im.resize((round(w*s), round(h*s)), Image.LANCZOS)
        im = im.filter(ImageFilter.UnsharpMask(radius=2.0, percent=int(min(150, 50*s)), threshold=3))
    return im

def cutout(im):
    """RGBA cutout with matted edges."""
    return remove(im, session=SESSION, alpha_matting=True,
                  alpha_matting_foreground_threshold=245,
                  alpha_matting_background_threshold=12,
                  alpha_matting_erode_size=9)

def clean_alpha(a_img, keep_frac=0.05):
    """Drop stray blobs. Never fills holes - handle gaps must stay transparent."""
    a = np.asarray(a_img).astype(np.uint8)
    b = a > 32
    lab, n = ndimage.label(b)
    if n > 1:
        sizes = np.array(ndimage.sum(b, lab, range(1, n+1)))
        big = sizes.max()
        keep = np.concatenate([[False], sizes >= big*keep_frac])
        a = np.where(keep[lab], a, 0).astype(np.uint8)
    return a

def refine_alpha(a, feather=1.0, erode=1):
    f = a.astype(np.float32)/255.0
    if erode:
        f = ndimage.grey_erosion(f, size=(erode*2+1, erode*2+1))
    f = ndimage.gaussian_filter(f, feather)
    return np.clip(f, 0, 1)

def key_matte(im, tol=30, flat=9, block_area=0.03, block_std=3.2, grow=2):
    """Flood-key for flat designer backdrops, where a neural matte loses
    same-hue cords. Keys the page, then drops inset single-colour blocks."""
    a = np.asarray(im.convert("RGB")).astype(np.int16); H, W, _ = a.shape
    g = a.mean(2).astype(np.float32)
    rough = ndimage.maximum_filter(g,3) - ndimage.minimum_filter(g,3)
    border = np.concatenate([a[0], a[-1], a[:,0], a[:,-1]])
    sim = np.zeros((H,W), bool)
    for c in np.unique((border//16)*16, axis=0):
        sim |= (np.abs(a - c.reshape(1,1,3)).max(2) < tol)
    sim &= (rough < flat)
    lab, _ = ndimage.label(sim)
    edge = set(lab[0]) | set(lab[-1]) | set(lab[:,0]) | set(lab[:,-1]); edge.discard(0)
    fg = ~np.isin(lab, list(edge))
    flatm = (rough < 3.0) & fg
    lab2, n2 = ndimage.label(flatm)
    for i in range(1, n2+1):
        m = lab2 == i
        if m.sum() < block_area*H*W: continue
        col = np.median(a[m], axis=0)
        if a[m].std(axis=0).max() >= block_std: continue
        # remove every pixel of the backdrop colour, including patches the
        # product's own straps fence off from the main block
        fg &= ~(np.abs(a - col.reshape(1,1,3)).max(2) < 34)
    bg = ndimage.binary_dilation(~fg, np.ones((3,3)), iterations=grow)  # eat anti-aliased rims
    fg = ndimage.binary_closing(~bg, np.ones((3,3)))
    lab4, n4 = ndimage.label(fg)
    if n4 > 1:
        sz = np.array(ndimage.sum(fg, lab4, range(1, n4+1)))
        fg = np.concatenate([[False], sz >= sz.max()*0.02])[lab4]
    return fg

def whitepoint(rgb, alpha):
    """Studio white point taken from the shot's own background."""
    arr = np.asarray(rgb).astype(np.float32)
    m = alpha < 0.06
    if m.sum() < 400: return None
    px = arr[m]
    lum = px.mean(1)
    sel = px[lum >= np.percentile(lum, 70)]
    wp = sel.mean(0)
    if wp.min() < 70: return None
    # a coloured backdrop is a creative choice, not a cast: correcting it
    # would drag the product's own colour the opposite way
    if (wp.max()-wp.min())/max(wp.max(),1) > 0.085: return None
    return wp

def decontaminate(arr, alpha, bg):
    """Remove background colour bleed from semi-transparent edge pixels."""
    if bg is None: return arr
    a = alpha[..., None]
    edge = (alpha > 0.06) & (alpha < 0.96)
    out = arr.copy()
    safe = np.maximum(a, 0.18)
    un = (arr - (1-a)*bg) / safe
    out[edge] = np.clip(un, 0, 255)[edge]
    return out

def grade(im, sat=1.06, con=1.07, bri=1.01):
    im = ImageEnhance.Color(im).enhance(sat)
    im = ImageEnhance.Contrast(im).enhance(con)
    im = ImageEnhance.Brightness(im).enhance(bri)
    return im

def dominant(arr, alpha):
    """Dominant hue of the product, or None when the product is achromatic."""
    m = alpha > 0.92
    if m.sum() < 60: return None
    px = arr[m]
    lum = px.mean(1)
    good = px[(lum > 46) & (lum < 242)]      # hue is unreliable in crushed/blown pixels
    if len(good) < 40: good = px
    mx, mn = good.max(1), good.min(1)
    sat = (mx-mn)/np.maximum(mx, 1)
    if np.percentile(sat, 88) < 0.20:        # black / white / grey product
        return None
    sel = good[sat >= np.percentile(sat, 78)]
    if len(sel) < 30: sel = good
    return tuple(np.median(sel, 0).astype(int))

# ---------------------------------------------------------------- backgrounds
def bg_white(size):
    return Image.new("RGB", size, (255,255,255))

def bg_studio(size):
    w, h = size
    y = np.linspace(0, 1, h)[:, None]
    grad = np.array([250.,249.,247.])*(1-y) + np.array([229.,226.,221.])*y
    img = np.repeat(grad[:, None, :], w, axis=1)
    xx, yy = np.meshgrid(np.linspace(-1,1,w), np.linspace(-1,1,h))
    glow = np.clip(1 - np.sqrt(xx**2 + ((yy+0.18)*1.15)**2)/1.05, 0, 1)**2
    img += glow[..., None]*16
    return Image.fromarray(np.clip(img,0,255).astype(np.uint8))

def bg_tint(size, rgb):
    if rgb is None:                           # achromatic product: warm stone backdrop
        rgb = (214, 208, 200)
    r,g,b = [c/255 for c in rgb]
    hh, ll, ss = colorsys.rgb_to_hls(r,g,b)
    top = colorsys.hls_to_rgb(hh, 0.945, min(0.46, ss*0.72))
    bot = colorsys.hls_to_rgb(hh, 0.870, min(0.52, ss*0.80))
    w, h = size
    y = np.linspace(0,1,h)[:,None]
    grad = np.array(top)*255*(1-y) + np.array(bot)*255*y
    img = np.repeat(grad[:,None,:], w, axis=1)
    xx, yy = np.meshgrid(np.linspace(-1,1,w), np.linspace(-1,1,h))
    glow = np.clip(1 - np.sqrt(xx**2 + ((yy+0.20)*1.2)**2)/1.0, 0, 1)**2
    img += glow[...,None]*13
    return Image.fromarray(np.clip(img,0,255).astype(np.uint8))

# ---------------------------------------------------------------- staging
def stage(prod, size, bg, fill_w=0.80, fill_h=0.76, cy=0.495,
          shadow=True, reflect=False):
    """Place a trimmed RGBA product on a background at catalogue-consistent scale."""
    W, H = size
    pw, ph = prod.size
    cov = float(np.asarray(prod.split()[3]).astype(np.float32).mean()/255.0)
    boost = float(np.clip(0.58/max(cov, 1e-3), 1.0, 1.22))   # thin straps shouldn't shrink the bag
    s = min(W*fill_w*boost/pw, H*fill_h*boost/ph)
    nw, nh = max(1,round(pw*s)), max(1,round(ph*s))
    p = prod.resize((nw, nh), Image.LANCZOS)
    x = (W-nw)//2
    y = int(H*cy - nh/2)

    canvas = bg.convert("RGB")
    a_full = Image.new("L", (W,H), 0)
    a_full.paste(p.split()[3], (x,y))
    an = np.asarray(a_full).astype(np.float32)/255

    if shadow:
        base = y+nh
        # ambient: whole silhouette, soft, pushed down
        amb = ndimage.gaussian_filter(an, max(6, nh*0.030))
        amb = np.roll(amb, int(nh*0.022), axis=0)*0.17
        # contact: bottom slice squashed into a ground ellipse
        sl = an[max(0,base-int(nh*0.30)):base]
        if sl.size and sl.shape[0] > 4:
            sh = max(4, int(nh*0.055))
            si = Image.fromarray((sl*255).astype(np.uint8)).resize((W, sh), Image.LANCZOS)
            lay = Image.new("L", (W,H), 0)
            lay.paste(si, (0, min(H-sh, base-int(sh*0.52))))
            con = ndimage.gaussian_filter(np.asarray(lay).astype(np.float32)/255,
                                          max(5, nh*0.022))*0.42
        else:
            con = 0
        dark = np.clip(amb+con, 0, 0.52)[..., None]
        c = np.asarray(canvas).astype(np.float32)
        canvas = Image.fromarray(np.clip(c*(1-dark) + c*dark*0.30, 0, 255).astype(np.uint8))

    if reflect:
        rf = p.transpose(Image.FLIP_TOP_BOTTOM)
        rh = int(nh*0.22)
        rf = rf.crop((0,0,nw,rh))
        ra = np.asarray(rf.split()[3]).astype(np.float32)
        fade = np.linspace(0.20, 0.0, rh)[:,None]
        rf.putalpha(Image.fromarray((ra*fade).astype(np.uint8)))
        rf = rf.filter(ImageFilter.GaussianBlur(2.2))
        canvas.paste(rf, (x, y+nh), rf)

    canvas.paste(p, (x,y), p)
    return canvas

def trim(rgba):
    bb = rgba.split()[3].getbbox()
    return rgba.crop(bb) if bb else rgba

# ---------------------------------------------------------------- main per-item
OVERRIDES = {   # art-direction escape hatch, keyed by SKU
    "FGF-CHM-01": dict(matte="key", erode=0, feather=0.8, keep_frac=0.010),
    "FGF-CHM-02": dict(matte="key", erode=0, feather=0.8, keep_frac=0.010),
    "FGF-CHM-03": dict(matte="key", erode=0, feather=0.8, keep_frac=0.010),
    "FGF-CHM-04": dict(matte="key", erode=0, feather=0.8, keep_frac=0.010),
    "FGF-BXG-01": dict(erode=0, feather=0.8, keep_frac=0.015),
    "FGF-BXG-02": dict(erode=0, feather=0.8, keep_frac=0.015),
    "PTB-ORG-01": dict(erode=0, feather=0.8, keep_frac=0.020),  # fine chain strap
    "PTB-TAN-03": dict(erode=0, feather=0.8, keep_frac=0.020),
    "PTB-BLK-01": dict(erode=0, feather=0.8, keep_frac=0.020),  # thin drawstrings
}

def process_product(path, sku=None):
    o = OVERRIDES.get(sku or os.path.splitext(os.path.basename(path))[0], {})
    src = Image.open(path).convert("RGB")
    src = upscale(src)
    if o.get("matte") == "key":
        fg = key_matte(src)
        co = src.convert("RGBA")
        co.putalpha(Image.fromarray((fg*255).astype(np.uint8)))
    else:
        co = cutout(src)
    a   = clean_alpha(co.split()[3], keep_frac=o.get("keep_frac", 0.05))
    af  = refine_alpha(a, feather=o.get("feather", 1.0), erode=o.get("erode", 1))
    arr = np.asarray(co.convert("RGB")).astype(np.float32)
    wp  = whitepoint(Image.fromarray(arr.astype(np.uint8)), af)
    arr = decontaminate(arr, af, wp)
    if wp is not None:
        gain = np.clip(wp.mean()/np.maximum(wp,1e-3), 0.88, 1.14)
        arr = np.clip(arr*gain, 0, 255)
    rgb = grade(Image.fromarray(arr.astype(np.uint8)))
    out = Image.merge("RGBA", (*rgb.split(), Image.fromarray((af*255).astype(np.uint8))))
    dom = dominant(np.asarray(rgb).astype(np.float32), af)
    return trim(out), dom

def smart_crop(im, aspect, mask=None, cy=0.46):
    W,H = im.size
    # image wider than target -> height is the binding dimension, and vice versa
    tw, th = (int(H*aspect), H) if W/H > aspect else (W, int(W/aspect))
    tw, th = min(tw, W), min(th, H)
    if mask is not None:
        bb = Image.fromarray((mask*255).astype(np.uint8)).getbbox()
    else:
        bb = None
    ccx, ccy = (W/2, H*cy)
    if bb:
        ccx, ccy = (bb[0]+bb[2])/2, bb[1] + (bb[3]-bb[1])*cy
    x = int(np.clip(ccx-tw/2, 0, W-tw)); y = int(np.clip(ccy-th/2, 0, H-th))
    return im.crop((x,y,x+tw,y+th))

def process_lifestyle(path):
    src = Image.open(path).convert("RGB")
    src = upscale(src)
    co  = cutout(src)
    af  = refine_alpha(clean_alpha(co.split()[3]), feather=2)
    rgb = grade(src, sat=1.05, con=1.06, bri=1.015)
    rgb = rgb.filter(ImageFilter.UnsharpMask(radius=1.6, percent=42, threshold=3))
    dom = dominant(np.asarray(rgb).astype(np.float32), af)
    return rgb, af, dom
