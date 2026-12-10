import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { applyQuantityMaximums, getMaxQuantityForKey } from '../../shared/quantities.js';
import type { BundleConfig, Product } from '../../shared/types.js';
import {
  applyRequiredProducts,
  buildReviewGroups,
  calculateFinancingAmount,
  calculateTotals,
  formatFinancingLabel,
  getMinQuantityForKey,
  getProductTotalQuantity,
  getQuantityKey,
  getStepSelectedCount,
  parseQuantityKey,
} from './bundleCalculations.js';

const mockProducts: Product[] = [
  {
    id: 'outdoor-cam',
    stepId: 'cameras',
    category: 'Cameras',
    name: 'Outdoor Camera',
    image: '/images/cam.png',
    price: 100,
    originalPrice: 120,
    variants: [
      { id: 'red', label: 'Red', image: '/images/cam-red.png' },
      { id: 'blue', label: 'Blue', image: '/images/cam-blue.png' },
    ],
  },
  {
    id: 'doorbell',
    stepId: 'cameras',
    category: 'Cameras',
    name: 'Doorbell',
    image: '/images/doorbell.png',
    price: 50,
  },
  {
    id: 'entry-sensor',
    stepId: 'sensors',
    category: 'Sensors',
    name: 'Entry Sensor',
    image: '/images/sensor.png',
    price: 20,
  },
  {
    id: 'sense-hub',
    stepId: 'sensors',
    category: 'Sensors',
    name: 'Sense Hub',
    image: '/images/hub.png',
    price: 0,
    originalPrice: 30,
    minQuantity: 1,
    requiredWithStepId: 'sensors',
  },
  {
    id: 'pro-plan',
    stepId: 'plan',
    category: 'Plan',
    name: 'Pro Plan',
    image: '/images/plan.png',
    price: 29.99,
    originalPrice: 39.99,
    billingPeriod: 'month',
    maxQuantity: 1,
  },
];

const shipping = { label: 'Standard Shipping', price: 10, freeThreshold: 500 };

test('quantity keys round-trip with and without variants', () => {
  assert.equal(getQuantityKey('outdoor-cam', 'red'), 'outdoor-cam:red');
  assert.equal(getQuantityKey('doorbell'), 'doorbell');
  assert.deepEqual(parseQuantityKey('outdoor-cam:red'), { productId: 'outdoor-cam', variantId: 'red' });
  assert.deepEqual(parseQuantityKey('doorbell'), { productId: 'doorbell' });
});

test('saved quantities honor catalog maximums while preserving unrelated quantities', () => {
  const saved = { 'pro-plan': 2, 'outdoor-cam:red': 3 };
  assert.equal(getMaxQuantityForKey('pro-plan', mockProducts), 1);
  assert.deepEqual(applyQuantityMaximums(mockProducts, saved), {
    'pro-plan': 1,
    'outdoor-cam:red': 3,
  });
  assert.equal(saved['pro-plan'], 2);

  const withoutPlan = { 'outdoor-cam:red': 3 };
  assert.deepEqual(applyQuantityMaximums(mockProducts, withoutPlan), withoutPlan);
});

test('spec example: add 2 Red, switch to Blue -> Blue reads 0, Red untouched and still in review', () => {
  let quantities: Record<string, number> = {};
  quantities = { ...quantities, [getQuantityKey('outdoor-cam', 'red')]: 2 };

  // Switching the active variant only changes which key the stepper reads.
  assert.equal(quantities[getQuantityKey('outdoor-cam', 'blue')] ?? 0, 0);
  assert.equal(quantities[getQuantityKey('outdoor-cam', 'red')], 2);

  const groups = buildReviewGroups(mockProducts, quantities);
  assert.equal(groups[0].items.length, 1);
  assert.equal(groups[0].items[0].displayName, 'Outdoor Camera (Red)');
  assert.equal(groups[0].items[0].quantity, 2);
});

test('multiple variants of the same product appear as independent review lines', () => {
  const quantities = {
    [getQuantityKey('outdoor-cam', 'red')]: 2,
    [getQuantityKey('outdoor-cam', 'blue')]: 1,
  };

  assert.equal(getProductTotalQuantity('outdoor-cam', quantities), 3);
  assert.equal(getStepSelectedCount('cameras', mockProducts, quantities), 1);

  const groups = buildReviewGroups(mockProducts, quantities);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].items.length, 2);

  const red = groups[0].items.find((i) => i.variant?.id === 'red');
  const blue = groups[0].items.find((i) => i.variant?.id === 'blue');
  assert.equal(red?.lineTotal, 200);
  assert.equal(red?.lineOriginalTotal, 240);
  assert.equal(blue?.displayImage, '/images/cam-blue.png');
});

test('"N selected" counts distinct products, not variants or units', () => {
  const quantities = { 'outdoor-cam:red': 3, 'outdoor-cam:blue': 1, doorbell: 2 };
  assert.equal(getStepSelectedCount('cameras', mockProducts, quantities), 2);
  assert.equal(getStepSelectedCount('sensors', mockProducts, quantities), 0);
});

test('zero quantities and stale product/variant ids are omitted from review', () => {
  const quantities = {
    'outdoor-cam:red': 2,
    'outdoor-cam:blue': 0,
    'outdoor-cam:green': 1,
    'removed-product': 4,
  };
  const groups = buildReviewGroups(mockProducts, quantities);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].items.length, 1);
  assert.equal(groups[0].items[0].variant?.id, 'red');
});

test('review groups follow category order Cameras, Sensors, Accessories, Plan', () => {
  const groups = buildReviewGroups(mockProducts, {
    'pro-plan': 1,
    'entry-sensor': 1,
    'outdoor-cam:red': 1,
  });
  assert.deepEqual(groups.map((g) => g.category), ['Cameras', 'Sensors', 'Plan']);
});

test('calculateTotals includes plan in bundle total and savings per Figma formula', () => {
  const groups = buildReviewGroups(mockProducts, {
    'outdoor-cam:red': 2,
    'entry-sensor': 1,
    'pro-plan': 1,
  });
  const totals = calculateTotals(groups, shipping);

  assert.equal(totals.subtotal, 249.99);
  assert.equal(totals.originalTotal, 299.99);
  assert.equal(totals.totalSavings, 50);
  assert.equal(totals.shippingCost, 10);
  assert.equal(totals.grandTotal, 259.99);
  assert.equal(totals.oneTimeTotal, 230);
  assert.equal(totals.hasShippableItems, true);
  assert.equal(totals.totalItemCount, 4);
});

test('free shipping applies at the threshold', () => {
  const groups = buildReviewGroups(mockProducts, { 'outdoor-cam:red': 5 });
  const totals = calculateTotals(groups, shipping);
  assert.equal(totals.subtotal, 500);
  assert.equal(totals.shippingCost, 0);
  assert.equal(totals.grandTotal, 500);
  assert.equal(totals.oneTimeTotal, 500);
  assert.equal(totals.originalTotal, 600);
  assert.equal(totals.totalSavings, 100);
});

test('no shipping is charged for an empty or plan-only system', () => {
  const empty = calculateTotals([], shipping);
  assert.equal(empty.shippingCost, 0);
  assert.equal(empty.oneTimeTotal, 0);
  const planOnly = calculateTotals(buildReviewGroups(mockProducts, { 'pro-plan': 1 }), shipping);
  assert.equal(planOnly.shippingCost, 0);
  assert.equal(planOnly.hasShippableItems, false);
  assert.equal(planOnly.grandTotal, 29.99);
  assert.equal(planOnly.oneTimeTotal, 0);
});

test('seeded bundleData.json initial state produces $209.87 total, $260.79 original, and $50.92 savings', () => {
  const raw = fs.readFileSync(path.resolve(process.cwd(), 'server/data/bundleData.json'), 'utf8');
  const data = JSON.parse(raw) as BundleConfig;
  const groups = buildReviewGroups(data.products, data.initialQuantities);
  const totals = calculateTotals(groups, data.shipping);

  assert.equal(totals.subtotal, 209.87);
  assert.equal(totals.originalTotal, 260.79);
  assert.equal(totals.totalSavings, 50.92);
  assert.equal(totals.shippingCost, 0);
  assert.equal(totals.grandTotal, 209.87);
  assert.equal(totals.oneTimeTotal, 199.88);
  assert.equal(
    formatFinancingLabel(data.financing.label, totals.oneTimeTotal, data.financing.months),
    'as low as $16.66/mo'
  );
});

test('required hub cannot drop below 1 while another sensor is selected', () => {
  const withSensor = { 'entry-sensor': 1, 'sense-hub': 1 };
  assert.equal(getMinQuantityForKey('sense-hub', mockProducts, withSensor), 1);
  assert.equal(getMinQuantityForKey('entry-sensor', mockProducts, withSensor), 0);

  const withoutSensor = { 'sense-hub': 1 };
  assert.equal(getMinQuantityForKey('sense-hub', mockProducts, withoutSensor), 0);
});

test('adding a sensor auto-adds the required hub', () => {
  const next = applyRequiredProducts(mockProducts, { 'entry-sensor': 1 });
  assert.equal(next['sense-hub'], 1);

  const unchanged = { 'outdoor-cam:red': 1 };
  assert.equal(applyRequiredProducts(mockProducts, unchanged), unchanged);
});

test('financing label renders amount from the template', () => {
  assert.equal(calculateFinancingAmount(240, 12), 20);
  assert.equal(formatFinancingLabel('as low as {amount}/mo', 240, 12), 'as low as $20.00/mo');
  assert.equal(formatFinancingLabel('as low as $19.19/mo', 240, 12), 'as low as $19.19/mo');
});

test('bundleData.json has valid product/variant ids and initialQuantities keys', () => {
  const raw = fs.readFileSync(path.resolve(process.cwd(), 'server/data/bundleData.json'), 'utf8');
  const data = JSON.parse(raw) as BundleConfig;
  const stepIds = new Set(data.steps.map((s) => s.id));
  const seenProducts = new Set<string>();

  for (const product of data.products) {
    assert.ok(!product.id.includes(':'), `Product id "${product.id}" must not contain ":"`);
    assert.ok(!seenProducts.has(product.id), `Duplicate product id "${product.id}"`);
    seenProducts.add(product.id);
    assert.ok(stepIds.has(product.stepId), `Unknown stepId "${product.stepId}" on "${product.id}"`);

    for (const variant of product.variants ?? []) {
      assert.ok(!variant.id.includes(':'), `Variant id "${variant.id}" must not contain ":"`);
    }
  }

  for (const key of Object.keys(data.initialQuantities)) {
    const { productId, variantId } = parseQuantityKey(key);
    const product = data.products.find((p) => p.id === productId);
    assert.ok(product, `initialQuantities references unknown product "${productId}"`);
    if (variantId) {
      assert.ok(
        product.variants?.some((v) => v.id === variantId),
        `initialQuantities references unknown variant "${variantId}" on "${productId}"`
      );
    }
  }
});
