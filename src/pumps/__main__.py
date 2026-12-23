"""python -m pumps : rebuilds reports/, assets/ and docs/index.html"""
import json
import subprocess
from pathlib import Path

import matplotlib
import yaml
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill

from . import model

matplotlib.use("Agg")
import matplotlib.pyplot as plt

c = yaml.safe_load(Path("config.yml").read_text())
parts, now = c["parts"], {k: p["erp"] for k, p in c["parts"].items()}
today, sim = model.result(parts, now, c), model.simulate(parts, now)
paths = {name: model.fix_in_order(parts, c, order) for name, order in model.orders(parts, c).items()}
best = paths["most likely to be late first"]
buffer = {}
for d in range(0, 61):
    r = model.result(parts, {k: v + d for k, v in now.items()}, c)
    if r["on_time"] >= best[-1]["on_time"]:
        buffer = {"extra_days_on_every_part": d, **r}
        break
s = {"today": today, "simulated_today": sim, "each_part_95": 0.95 ** len(parts), "paths": paths, "same_result_by_padding_everything": buffer,
     "each_part_today": {k: round(model.on_time(p, p["erp"]), 3) for k, p in parts.items()}}
Path("reports/summary.json").write_text(json.dumps(s, indent=1))
print(json.dumps({k: v for k, v in s.items() if k != "paths"}, indent=1))
for n, p in paths.items(): print(n, [(x["part"], round(x["on_time"], 3), round(x["shelf_cost"])) for x in p])

plt.rcParams.update({"font.size": 12, "axes.spines.top": False, "axes.spines.right": False})
fig, ax = plt.subplots(figsize=(9, 4.4))
for (n, p), col in zip(paths.items(), ("#0a7d5a", "#8a94a6", "#c9a227")):
    ys = [100 * today["on_time"]] + [100 * x["on_time"] for x in p]
    ax.plot(range(len(ys)), ys, color=col, lw=3 if col == "#0a7d5a" else 2, marker="o", ms=4, label=n.capitalize())
ax.legend(frameon=False, loc="lower right"); ax.set(xlabel="Lead times corrected", ylabel="Pumps shipped on time, %", ylim=(0, 100), xticks=range(0, 13))
ax.set_title("Fix the parts most likely to be late, not the dearest", loc="left", weight="bold")
fig.tight_layout(); fig.savefig("assets/order.png", dpi=140)

wb = Workbook(); w = wb.active; w.title = "Lead times"
w.append(["Part", "In the system (days)", "Really takes (days)", "Spread (days)", "Price", "On time today", "Correct lead time", "On time after", "Use the correction? (1 = yes)", "Lead time used", "On time used"])
for i, (k, p) in enumerate(parts.items(), 2):
    w.append([k, p["erp"], p["real"], p["sd"], p["price"], f"=NORM.S.DIST((B{i}-C{i})/D{i},TRUE)".replace("NORM.S.DIST", "_xlfn.NORM.S.DIST"), f"=ROUNDUP(C{i}+NORMSINV($B$17)*D{i},0)", f"=NORMSDIST((G{i}-C{i})/D{i})", 0, f"=IF(I{i}=1,G{i},B{i})", f"=NORMSDIST((J{i}-C{i})/D{i})"])
    w[f"F{i}"] = f"=NORMSDIST((B{i}-C{i})/D{i})"
    for col in "FHK": w[f"{col}{i}"].number_format = "0%"
    w[f"I{i}"].fill = PatternFill("solid", fgColor="FFE98A")
w["A16"], w["B16"] = "Pumps on time", "=PRODUCT(K2:K13)"; w["A17"], w["B17"] = "Target for each corrected part", c["target"]
w["B16"].number_format = "0%"; w["B17"].number_format = "0%"; w["B17"].fill = PatternFill("solid", fgColor="FFE98A")
for x in [*w[1], w["A16"], w["B16"]]: x.font = Font(bold=True)
for col in "ABCDEFGHIJK": w.column_dimensions[col].width = 19
w.freeze_panes = "B2"; wb.save("reports/lead_times.xlsx")
Path("web/data.json").write_text(json.dumps(c))
subprocess.run(["npm", "run", "build", "--silent"], check=True)
