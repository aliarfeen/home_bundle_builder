# Security System Bundle Builder

A multi-step home security bundle configurator built with React, TypeScript, Tailwind CSS v4, and an Express API backend.

Shoppers walk through a 4-step accordion (**Cameras → Plan → Sensors → Accessories**) while a live review panel beside it groups selected items by category, syncs quantity steppers in both directions, recalculates one-time and recurring totals, and lets them save their system for later.

---

## Prerequisites

- **Node.js** ≥ 18 (tested on Node 20/24) and **npm**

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

Runs unit tests (`node:test` via `tsx`) covering per-variant quantity tracking, distinct-product step counts, category ordering, recurring vs. one-time totals, free-shipping thresholds, required-hub enforcement, persistence resolution, and `bundleData.json` schema integrity.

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
- As the bonus backend is also present, saves dual-write to `localStorage` first and then `PUT /api/saved-systems/:sessionId` (atomic temp-file rename on disk).
- On load, `resolveSavedSystem(local, remote)` compares ISO `savedAt` timestamps and picks whichever copy is newer (ties prefer `localStorage`). A stale backend record can never overwrite a newer offline/local save.

### 3. Resilient Data Loading
- All steps, products, variants, seeded initial quantities, shipping thresholds, guarantee copy, and financing templates live in `server/data/bundleData.json`—no product-specific markup is hardcoded in components.
- `fetchBundleConfig()` fetches `/api/bundle` first and gracefully falls back to importing `bundleData.json` directly if the API server isn't running (e.g. static preview hosting).

### 4. Pricing, Totals & Figma Mockup Reconciliation
- Following the Figma design's summary math, `Cam Unlimited` (`$9.99/mo`, compare-at `$12.99/mo`) renders with the `/mo` suffix and inline Wyze shield badge while contributing to the bundle subtotal (`$209.87`), strikethrough compare-at total (`$260.79`), and total savings callout (`$50.92`), paired with the `"as low as $19.19/mo"` financing badge.
- **Figma mockup discrepancy resolved mathematically:** In Figma, the **Wyze Cam Pan v3** product card displays a `$34.98` unit price (`$39.98` original, `Save 12%`) with quantity `2`, whereas Figma's static review mockup displays `$47.98` (`$57.98` original) for those 2 units (`$187.89` total). We preserve the card's true `$34.98` unit price so `2 × $34.98 = $69.96` (`$79.96` original) is mathematically consistent across both sides while keeping the exact `$50.92` bundle savings.
- Selected color labels (e.g. `Wyze Cam v4 (White)`) are always appended on variant line items in the review panel so multi-color selections of the same camera remain clearly distinguishable.

### 5. Conditional Required Product (Wyze Sense Hub)
- `wyze-sense-hub` is configured in JSON with `minQuantity: 1` and `requiredWithStepId: "sensors"`. While any other sensor in that step has quantity `> 0`, the hub cannot be decremented below `1` (its `−` button disables with a tooltip), and adding a sensor automatically ensures at least `1` hub is included. If all sensors are removed, the hub can also be removed.

### 6. Product Asset Tradeoffs
- Dedicated grey/black product renders for **Wyze Cam v4** and black render for **Wyze Cam Pan v3** were not part of the asset bundle; their color chips use accurate swatch thumbnails while falling back to the base product image (whereas **Floodlight v2** and **Battery Cam Pro** swap full black/white product renders).

### 7. Scope & Unfinished Items
- **Checkout flow:** Clicking **Checkout** opens an accessible Order Summary preview modal, as checkout has no backend target in this prototype.
- **Multi-user database:** The Express bonus server persists saved systems to `server/data/savedSystems.json` using atomic file renames; a production service would use a database store with TTL expiration.
