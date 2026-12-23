"""A pump ships when its last part arrives. web/model.js repeats these sums."""
import math

import numpy as np


def phi(x):
    return 0.5 * math.erfc(-x / math.sqrt(2))


def z_for(p):
    lo, hi = -6.0, 6.0
    for _ in range(80):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if phi(mid) < p else (lo, mid)
    return (lo + hi) / 2


def on_time(part, lead):
    return phi((lead - part["real"]) / part["sd"])


def days_early(part, lead):
    """Average days a part waits on the shelf before its due date."""
    gap, sd = lead - part["real"], part["sd"]
    return gap * phi(gap / sd) + sd * math.exp(-((gap / sd) ** 2) / 2) / math.sqrt(2 * math.pi)


def result(parts, leads, c):
    good = math.prod(on_time(p, leads[k]) for k, p in parts.items())
    shelf = sum(p["price"] * days_early(p, leads[k]) for k, p in parts.items())
    return {"on_time": good, "shelf_cost": shelf * c["hold"] / 365 * c["pumps_a_year"]}


def corrected(part, target):
    return math.ceil(part["real"] + z_for(target) * part["sd"])


def fix_in_order(parts, c, order):
    leads, steps = {k: p["erp"] for k, p in parts.items()}, []
    for k in order:
        leads[k] = corrected(parts[k], c["target"])
        steps.append({"part": k, "lead": leads[k], **result(parts, leads, c)})
    return steps


def orders(parts, c):
    gain = {k: on_time(p, corrected(p, c["target"])) / on_time(p, p["erp"]) for k, p in parts.items()}
    return {
        "most likely to be late first": sorted(parts, key=lambda k: -gain[k]),
        "dearest part first": sorted(parts, key=lambda k: -parts[k]["price"]),
        "longest lead time first": sorted(parts, key=lambda k: -parts[k]["erp"]),
    }


def simulate(parts, leads, pumps=200_000, seed=3):
    """Checks the sums with random arrivals. Returns on-time share, average lateness and which part held up late pumps."""
    rng = np.random.default_rng(seed)
    late = np.stack([rng.normal(p["real"], p["sd"], pumps) - leads[k] for k, p in parts.items()])
    worst = late.max(0)
    blame = np.bincount(late.argmax(0)[worst > 0], minlength=len(parts)) / max(1, (worst > 0).sum())
    return {"on_time": float((worst <= 0).mean()), "days_late_when_late": float(worst[worst > 0].mean()),
            "held_up_by": dict(sorted(zip(parts, blame.round(3).tolist()), key=lambda x: -x[1]))}
