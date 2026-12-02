import re


def variant_fields(p):
    v = p.variants_json or {}
    return {
        "storage": ", ".join(v.get("storage", [])),
        "colors": ", ".join(c["name"] + " " + c["hex"] for c in v.get("colors", [])),
        "gallery": [{"id": g.pk, "url": g.image.url} for g in p.gallery.all()],
    }


def parse_variants(p, d, changes, creating):
    if "storage" not in d and "colors" not in d:
        return
    v = dict(p.variants_json or {})
    if "storage" in d:
        v["storage"] = [s.strip()[:20] for s in str(d["storage"]).split(",") if s.strip()][:8]
    if "colors" in d:
        cols = []
        for part in [x.strip() for x in str(d["colors"]).split(",") if x.strip()][:10]:
            m = re.fullmatch(r"(.{1,30}?)\s+(#[0-9A-Fa-f]{6})", part)
            if not m:
                raise ValueError("Colours look like: Black #111111, Silver #C0C0C0")
            cols.append({"name": m.group(1).replace("\u00b7", "-"), "hex": m.group(2)})
        v["colors"] = cols
    if creating or v != (p.variants_json or {}):
        changes["variants"] = {"from": None if creating else p.variants_json, "to": v}
        p.variants_json = v