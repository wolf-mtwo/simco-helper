# SimCo Helper

Chrome extension (Manifest V3) for **Sim Companies**. It adds a panel on the right side of the game that works out how much each product earns **per hour and per day**, both when you sell it in your stores and when you make it and sell it on the Exchange. A second panel on the left helps you plan production.

- Realms: **Magnates** (`realm = 0`) and **Entrepreneurs** (`realm = 1`). The realm is detected from the URLs of the game's own requests (`/market-ticker/{realm}/`, `/weather/{realm}/`, `/market/{realm}/{kind}/`, `/production-modifiers/{realm}/`, `/api/v4/{realm}/resources-retail-info/`) and is shown next to the panel's name. Each realm keeps its own data. Responses without a realm in the URL (warehouse, company…) wait until the realm is known (up to 5 s, then the last saved one is used).
- Status as of 2026-11-16: working in Chrome. The numbers were checked against the game's Sales calculator and Production calculator (0–2% difference).
- The extension **only reads**: it does not buy, sell or send requests to the server, and it never touches your company. It only uses the responses the game has already asked for.

> The screenshots below use sample data and placeholder icons.

---

## Main features

### Store: profit per product sold in your stores

<img src="docs/screenshots/store.png" alt="Store tab" width="250" align="right">

- One product per row, sorted by **$/h** from highest to lowest, with **$/day**, units sold per hour, the Exchange buy price (▲/▼) and the selling price suggested by the game.
- The **building icons** at the top filter which stores are shown; **All** turns them all on or off.
- On each row you can type your own **buy price** and **quality (★)**; **Clear** resets them.
- The strip at the bottom marks which inputs you make yourself (**Produced**): the calculation then uses your own cost instead of the Exchange price.
- Hovering a row shows the breakdown: sales − product − wages − admin.

<br clear="right">

### Production: profit from making and selling on the Exchange

<img src="docs/screenshots/production.png" alt="Production tab" width="250" align="right">

- Every product your factories can make, with units per hour, Exchange price and cost per unit.
- Two profits: **yellow** = price − inputs − wages − admin; **light blue** = also subtracts the Exchange fee and transport.
- A **calculator** per product: type a sell price and a quality (both saved) and get two $/h at that price, buying the inputs at the best Exchange price: after inputs, wages and admin, and also after fee and transport.
- The **3 most profitable qualities** to make, never above the quality set in the calculator, with an editable sell price (not saved) and the best Exchange price of each input. Making ★3 uses ★2 inputs. Open the Exchange page of the product and its inputs to load the prices of each quality.
- The **⇅** selector sorts by either one.
- Takes the server's per-product production bonuses into account (for example Cows +25%).

<br clear="right">

### Settings and warehouse

<img src="docs/screenshots/settings_warehouse.png" alt="Settings and warehouse" width="250" align="right">

- **SETTINGS**: store and factory level, quality, administration overhead, production and sales speed, transport and Exchange fee. Saved per realm. The server weather is read automatically.
- **ⓘ**: where to check each value in the game, and the status of the data.
- **WAREHOUSE**: what is in your warehouse, with its Exchange price and, in brackets, the price minus the fee.
- **AI**: builds a prompt with your situation (cash, buildings, stock and products) and copies it to the clipboard, ready to paste into ChatGPT, Claude, Gemini…
- **ES / EN** switches the language; **ON / OFF** turns the extension off completely.

<br clear="right">

### CALC: production calculator

<img src="docs/screenshots/calc.png" alt="CALC panel" width="250" align="right">

- **CALC** tab on the left edge.
- **+ Building** adds a factory or store with its level and the product to make or sell; **Load my buildings** uses your own.
- Each row shows what is produced in the chosen hours, the inputs it needs and, for stores, sales, wages, admin, inputs and production cost.
- The **total** matches what you need against what your other buildings produce and what is in your warehouse, and tells you how much to buy and what it costs.

<br clear="right">

### CHAIN: production chain with editable prices

<img src="docs/screenshots/chain.png" alt="CHAIN panel" width="250" align="right">

- **CHAIN** tab, next to CALC.
- At the top, the inputs to buy with an **editable price** (the Exchange price by default) and the total cost.
- Whatever is left over is sold on the Exchange (editable price), and the **summary** adds up Exchange sales, store sales, inputs cost, wages and admin into a final result.

<br clear="right">

---

### Purchases (floating window)

- The **BOUGHT** tab on the left edge opens a window in the center of the screen; drag it by its title.
- It shows a grid with the icon of every product you buy on the Exchange and its average price (hover for the name). Only the average is kept: `(old average + current price) / 2`.
- On a product's Exchange page, the offers **at or below your average** are painted green.

## Installation

1. Open `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and pick the `simco-ext` folder.

Whenever the code changes: click ↻ on the SimCo Helper card and reload the game with **F5**.

## How the data arrives

The extension never asks for anything: `hook.js` copies the responses the game has already received. If something is missing, open the game page that loads it:

| Data | Where to open it in the game |
|---|---|
| Exchange prices | **EXCHANGE** (or the panel's **Load data** button) |
| Retail info | One of your stores, or the Sales calculator |
| Warehouse | **WAREHOUSE** |
| Buildings, cash | Your company / the map |

## Documentation

Full details on the panel, the data it reads, the calculation model and the formulas are in [simco-ext/DOCUMENTACION.md](simco-ext/DOCUMENTACION.md) (Spanish).

## License

[Apache License 2.0](LICENSE).
