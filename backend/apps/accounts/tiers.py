from decimal import Decimal, InvalidOperation


def tier_fields(p):
    t = p.wholesale_tiers_json or {}
    return {"t3": str(t.get("t3", "")), "t6": str(t.get("t6", ""))}


def _money(v):
    try:
        d = Decimal(str(v)).quantize(Decimal("0.01"))
    except (InvalidOperation, ValueError):
        raise ValueError("Invalid wholesale price.")
    if d <= 0 or d > Decimal("9999999"):
        raise ValueError("Wholesale price out of range.")
    return d


def parse_tiers(p, d, changes, creating):
    if "tier3" not in d and "tier6" not in d:
        return
    a, b = str(d.get("tier3") or "").strip(), str(d.get("tier6") or "").strip()
    if not a and not b:
        new = {}
    elif a and b:
        t3, t6 = _money(a), _money(b)
        if t6 > t3:
            raise ValueError("The 6+ units price cannot be higher than the 3-5 units price.")
        if p.retail_price is not None and t3 > p.retail_price:
            raise ValueError("The 3-5 units price cannot be higher than the retail price.")
        new = {"t3": str(t3), "t6": str(t6)}
    else:
        raise ValueError("Set both wholesale prices (3-5 units and 6+ units), or leave both empty.")
    if creating or new != (p.wholesale_tiers_json or {}):
        changes["wholesale_tiers"] = {"from": None if creating else p.wholesale_tiers_json, "to": new}
        p.wholesale_tiers_json = new