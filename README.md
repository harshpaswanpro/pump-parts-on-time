# Pump parts on time

> **Why do only 29% of pumps ship on time?** Three cheap parts cause most of it. Fixing their lead times lifts it to 68%.

**A pump maker's system holds a lead time for each of 12 bought parts. Every one is longer than the average delivery. So why do only 29% of pumps ship on time, and which lead time should be corrected first?**

A 3D engineer's loft, where twelve parts float above a blueprint and you decide which three to fix.

**[Open the live page](https://harshpaswanpro.github.io/pump-parts-on-time/)**

![Twelve pump parts above a blueprint in a bright loft](assets/loft.jpg)

> The pump, its suppliers, days and prices are all made up. They are in [`config.yml`](config.yml).

## What it found

**1. Twelve small risks multiply.** A pump waits for its last part. If each of 12 parts arrives on time 95% of the time, only 54% of pumps ship on time.

**2. Three cheap parts cause most of the trouble.** Correcting the mechanical seal, wear rings and gasket lifts on-time pumps from 29% to 68%. It adds about ₹76,000 a year in stock costs.

**3. Starting with the dearest parts is a poor plan.** Correcting the drive, motor and casing costs about ₹3.7 lakh a year and only reaches 35%.

![On-time pumps as lead times are corrected in three different orders](assets/order.png)

**4. Adding days to everything is wasteful.** Ordering all parts 11 days earlier reaches 91%, but costs about ₹6.4 lakh a year. Correcting each lead time by the right amount reaches 90% for ₹4.5 lakh.

**5. An average hides the problem.** The seal takes 70 days on average and the system says 72. It is still late 41% of the time, because deliveries vary by about 9 days. A lead time needs the spread as well as the average.

## What you can do on the page

- **Choose three lead times to correct** and compare your choice with the best three and the dearest three
- **Build one pump.** Parts come down as their deliveries arrive, and you see which one holds it up
- Open the workbench and change any part, day by day

![Choosing three parts](assets/choose.jpg)
![A pump with all twelve parts](assets/built.jpg)

## What this does not show

- Arrival days follow a bell curve. Real delays have more very late cases, so the true risk is higher.
- Suppliers do not affect each other here. A port strike could delay several parts at once.
- Correcting a lead time means ordering earlier. It does not help an order that is already short of time.

## Run it

```bash
npm install
pip install -e ".[dev]"
python -m pumps   # rebuilds reports/, assets/ and docs/index.html
pytest            # 7 tests, including that the page matches Python
```

[`reports/lead_times.xlsx`](reports/lead_times.xlsx) has the same model with live formulas. Put a 1 beside a part to correct it.

The code is under the MIT License. This is a personal practice project, not connected to any pump maker.

**[See all my projects](https://harshpaswanpro.github.io/)** in one room.
