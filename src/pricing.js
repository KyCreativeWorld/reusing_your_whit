import { RENTAL_CATEGORIES, OUTFIT_SLOTS, RENTAL_OUTFIT_PRICE, RENTAL_EXTRA_ITEM_PRICE } from './shopOptions.js';

// Which outfit slots a rental item fills. A category that isn't in the list
// (say, one typed into the sheet by hand) counts as an accessory.
export function itemSlots(category) {
  return RENTAL_CATEGORIES.find((c) => c.name === category)?.slots ?? ['accessory'];
}

/**
 * Prices an outfit: the base price covers one piece per slot (top, bottom,
 * shoes, accessory); every other piece is an extra.
 *
 * One-piece items (dresses, suits) fill two slots, so they are placed first.
 * That keeps the price the same no matter what order pieces were added in.
 *
 * Returns { lines, extraCount, extraCost, missing, total } where `lines` is
 * the items in their original order, each marked as included or extra, and
 * `missing` lists the slots that are still empty.
 */
export function priceOutfit(items) {
  const placement = items
    .map((item, index) => ({ item, index, slots: itemSlots(item.category) }))
    .sort((a, b) => b.slots.length - a.slots.length || a.index - b.index);

  const filled = new Set();
  const extraIds = new Set();
  for (const { item, slots } of placement) {
    if (slots.length > 0 && slots.every((s) => !filled.has(s))) {
      slots.forEach((s) => filled.add(s));
    } else {
      extraIds.add(item.id);
    }
  }

  const lines = items.map((item) => ({
    item,
    slots: itemSlots(item.category),
    extra: extraIds.has(item.id),
  }));
  const extraCount = extraIds.size;
  const extraCost = extraCount * RENTAL_EXTRA_ITEM_PRICE;

  return {
    lines,
    extraCount,
    extraCost,
    missing: OUTFIT_SLOTS.filter((s) => !filled.has(s)),
    total: items.length > 0 ? RENTAL_OUTFIT_PRICE + extraCost : 0,
  };
}
