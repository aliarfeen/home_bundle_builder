# Security System Bundle Builder

A multi-step home security bundle configurator built with React, TypeScript, Tailwind CSS v4, and an Express API backend.

Shoppers walk through a 4-step accordion (**Cameras → Plan → Sensors → Accessories**) while a live review panel beside it groups selected items by category, syncs quantity steppers in both directions, recalculates one-time and recurring totals, and lets them save their system for later.

---

## Prerequisites

- **Node.js** 20.x or 22+ and **npm**. Node 24 is recommended for verification.

---

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Run the Express API (http://localhost:4000) and Vite dev server (http://localhost:5173)
npm run dev
```

Open **http://localhost:5173** in your browser. Vite proxies `/api/*` requests to the Express server on port `4000`.

### Production Build & Start

```bash
# Type-check client & server, compile server, and bundle frontend into dist/
npm run build

# Start Express serving both /api/* and the built frontend on http://localhost:4000
npm start
```

### Running Tests

```bash
npm test
```

Runs tests (`node:test` via `tsx`) covering per-variant quantities, step counts, pricing and financing, quantity limits, persistence, concurrent API saves, and `bundleData.json` schema integrity.

---

## Project Structure

```text
├── public/images/                 # Downloaded product photos, color swatches & guarantee badge
├── server/
│   ├── data/bundleData.json       # Data source for steps, products, initial state & copy
│   ├── routes/bundle.ts           # GET /api/bundle, GET/PUT /api/saved-systems/:id
│   └── index.ts                   # Express server + static production hosting
├── shared/
│   └── types.ts                   # Shared TypeScript interfaces (client + server)
└── src/
    ├── components/
    │   ├── builder/               # Accordion, StepHeader, ProductCard, VariantSelector, QuantityStepper
    │   ├── review/ReviewPanel.tsx # Live categorized summary, totals, checkout & save CTA
    │   ├── Modal.tsx              # Accessible dialog primitive (focus trap, Escape, scroll lock)
    │   └── Modals.tsx             # Learn More & Order Summary preview modals
    ├── hooks/useBundleBuilder.ts  # State orchestration, hydration, variant & quantity actions
    ├── services/bundleApi.ts      # API client, localStorage persistence & static JSON fallback
    └── utils/
        ├── bundleCalculations.ts  # Pure pricing, grouping, variant-key & requirement helpers
        └── savedSystem.ts         # Validation, newest-wins merge & active-variant restoration
```

---

## Architecture, Decisions & Tradeoffs

### 1. Per-Variant Quantities (`productId:variantId`)
- Quantities are stored in a flat `Record<string, number>` keyed by `productId:variantId` for variant products (e.g. `wyze-cam-v4:white`) and `productId` for single-SKU products (e.g. `wyze-duo-cam-doorbell`).
- Each card also tracks an `activeVariants[productId]` selection. Switching a color chip only changes which key the card's stepper reads and edits—previously added variants keep their counts and remain as separate line items in the review panel.
- Step headers count **distinct products** with total quantity `> 0` across any of their variants (`getStepSelectedCount`), matching the `"N selected"` spec requirement.

### 2. Persistence ("Save my system for later")
- **Browser `localStorage` is the primary source of truth** (`bundle_saved_system`), storing `{ version: 1, savedAt, quantities, activeVariants }` so both item counts and active color selections restore accurately on reload.
- Saves write to `localStorage` first and then to `PUT /api/saved-systems/:sessionId`. A single Express process serializes file updates and replaces the JSON file atomically.
- On load, `resolveSavedSystem(local, remote)` compares ISO `savedAt` timestamps and picks whichever copy is newer (ties prefer `localStorage`). A stale backend record can never overwrite a newer offline/local save.

### 3. Resilient Data Loading
- All steps, products, variants, seeded initial quantities, shipping thresholds, guarantee copy, and financing templates live in `server/data/bundleData.json`—no product-specific markup is hardcoded in components.
- `fetchBundleConfig()` fetches `/api/bundle` first and gracefully falls back to importing `bundleData.json` directly if the API server isn't running (e.g. static preview hosting).

### 4. Pricing, Totals & Figma Mockup Reconciliation
- **Cam Unlimited** is seeded at one and optional, with synchronized quantity controls on the card and review line. The bundle total includes the first month's `$9.99` charge.
- **Wyze Cam Pan v3** uses Figma's card price of `$34.98` per unit (`$39.98` compare-at). Two units cost `$69.96`, which gives the seeded bundle a total of `$209.87`, a compare-at total of `$260.79`, and savings of `$50.92`. Figma's static review shows `$47.98` for those two units and a `$187.89` bundle total.
- Financing divides one-time items and shipping by 12 months, excluding monthly subscription charges. The seeded bundle shows `$16.66/mo`, and a zero one-time total hides the badge.
- Selected color labels (e.g. `Wyze Cam v4 (White)`) are always appended on variant line items in the review panel so multi-color selections of the same camera remain clearly distinguishable.

### 5. Conditional Required Product (Wyze Sense Hub)
- `wyze-sense-hub` is configured in JSON with `minQuantity: 1` and `requiredWithStepId: "sensors"`. While any other sensor in that step has quantity `> 0`, the hub cannot be decremented below `1` (its `−` button disables with a tooltip), and adding a sensor automatically ensures at least `1` hub is included. If all sensors are removed, the hub can also be removed.

### 6. Product Asset Tradeoffs
- Dedicated grey/black product renders for **Wyze Cam v4** and black render for **Wyze Cam Pan v3** were not part of the asset bundle; their color chips use accurate swatch thumbnails while falling back to the base product image (whereas **Floodlight v2** and **Battery Cam Pro** swap full black/white product renders).

### 7. Scope & Unfinished Items
- **Checkout flow:** Clicking **Checkout** opens an accessible Order Summary preview modal, as checkout has no backend target in this prototype.
- **Multi-process hosting.** The bonus API uses `server/data/savedSystems.json` for a single Express process. A deployment with multiple server processes would need shared storage with transactional writes.
