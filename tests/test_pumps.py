import json
import subprocess
from pathlib import Path

import pytest
import yaml

from pumps import model

C = yaml.safe_load(Path("config.yml").read_text())
P = C["parts"]
NOW = {k: p["erp"] for k, p in P.items()}


def test_half_arrive_on_time_when_the_lead_time_is_the_average():
    assert model.on_time({"real": 30, "sd": 5}, 30) == pytest.approx(0.5)


def test_z_matches_the_textbook():
    assert model.z_for(0.99) == pytest.approx(2.3263, abs=1e-4)


def test_every_system_lead_time_is_longer_than_the_average():
    """The page's title says so."""
    assert all(p["erp"] > p["real"] for p in P.values())


def test_sums_match_random_arrivals():
    assert model.simulate(P, NOW)["on_time"] == pytest.approx(model.result(P, NOW, C)["on_time"], abs=0.005)


def test_days_early_matches_a_long_hand_average():
    p, lead = {"real": 20, "sd": 4}, 23
    steps = [(-6 + i / 1000) for i in range(12001)]
    import math
    total = sum(max(0, lead - 20 - 4 * z) * math.exp(-z * z / 2) for z in steps) / 1000 / math.sqrt(2 * math.pi)
    assert model.days_early(p, lead) == pytest.approx(total, abs=1e-3)


def test_the_suggested_order_is_never_behind():
    paths = {n: model.fix_in_order(P, C, o) for n, o in model.orders(P, C).items()}
    best = paths.pop("most likely to be late first")
    for other in paths.values():
        assert all(a["on_time"] >= b["on_time"] - 1e-9 for a, b in zip(best, other))


def test_page_and_python_agree():
    leads = [NOW, {k: v + 5 for k, v in NOW.items()}, {k: max(1, v - 6) for k, v in NOW.items()}]
    js = f"import {{result,corrected}} from './web/model.js';const c={json.dumps(C)};console.log(JSON.stringify([{json.dumps(leads)}.map(l=>{{const r=result(c.parts,l,c);return [r.onTime,r.shelf]}}),Object.values(c.parts).map(p=>corrected(p,c.target))]))"
    a, b = json.loads(subprocess.run(["node", "--input-type=module", "-e", js], capture_output=True, text=True, check=True).stdout)
    for lead, got in zip(leads, a):
        r = model.result(P, lead, C)
        assert got == pytest.approx([r["on_time"], r["shelf_cost"]], rel=1e-6)
    assert b == [model.corrected(p, C["target"]) for p in P.values()]
