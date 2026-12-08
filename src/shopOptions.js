// Options for the shop filters and the add-item form.
// Edit these lists to change what staff can pick and shoppers can filter by.

export const CLOTHING_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'One size'];
export const SHOE_SIZES = ['5', '6', '7', '8', '9', '10', '11', '12', '13'].map((s) => `US ${s}`);

// `sizes` decides which size list (if any) appears for that category.
export const CATEGORIES = [
  { name: 'Tops', sizes: 'clothing' },
  { name: 'Bottoms', sizes: 'clothing' },
  { name: 'Dresses & skirts', sizes: 'clothing' },
  { name: 'Outerwear', sizes: 'clothing' },
  { name: 'Shoes', sizes: 'shoes' },
  { name: 'Accessories', sizes: null },
  { name: 'Dorm & home', sizes: null },
  { name: 'Kitchen', sizes: null },
  { name: 'Books', sizes: null },
  { name: 'Other', sizes: null },
];

export function sizesForCategory(categoryName) {
  const cat = CATEGORIES.find((c) => c.name === categoryName);
  if (!cat || !cat.sizes) return [];
  return cat.sizes === 'shoes' ? SHOE_SIZES : CLOTHING_SIZES;
}

export const CONDITIONS = ['Like new', 'Gently used', 'Well loved'];

export const COLORS = [
  { name: 'Black', hex: '#1a1a1a' },
  { name: 'White', hex: '#ffffff' },
  { name: 'Grey', hex: '#9aa0a6' },
  { name: 'Navy', hex: '#1f2a5a' },
  { name: 'Blue', hex: '#3a7bd5' },
  { name: 'Green', hex: '#3c8d4f' },
  { name: 'Red', hex: '#c8352e' },
  { name: 'Pink', hex: '#ec8fb5' },
  { name: 'Purple', hex: '#7b4fb0' },
  { name: 'Yellow', hex: '#f5c518' },
  { name: 'Orange', hex: '#e8792b' },
  { name: 'Brown', hex: '#7a5230' },
  { name: 'Beige', hex: '#d9c7a7' },
  { name: 'Multicolor', hex: 'conic-gradient(#c8352e, #f5c518, #3c8d4f, #3a7bd5, #7b4fb0, #c8352e)' },
];

export function colorSwatch(name) {
  return COLORS.find((c) => c.name === name)?.hex ?? '#cccccc';
}

/* ==========================================================
   Rentals: interview and formal wear that students borrow
   ========================================================== */

// `slots` is which part of an outfit a piece fills. An outfit has four slots:
// top, bottom, shoes, accessory. One-piece items (dresses, suits) fill both
// top and bottom. See src/pricing.js for how slots turn into a price.
export const RENTAL_CATEGORIES = [
  { name: 'Blazers & jackets', sizes: 'clothing', slots: ['top'] },
  { name: 'Shirts & blouses', sizes: 'clothing', slots: ['top'] },
  { name: 'Dress pants', sizes: 'clothing', slots: ['bottom'] },
  { name: 'Skirts', sizes: 'clothing', slots: ['bottom'] },
  { name: 'Suits', sizes: 'clothing', slots: ['top', 'bottom'] },
  { name: 'Dresses', sizes: 'clothing', slots: ['top', 'bottom'] },
  { name: 'Dress shoes', sizes: 'shoes', slots: ['shoes'] },
  { name: 'Ties & accessories', sizes: null, slots: ['accessory'] },
  { name: 'Bags & portfolios', sizes: null, slots: ['accessory'] },
  { name: 'Hats & scarves', sizes: null, slots: ['accessory'] },
];

export const OUTFIT_SLOTS = ['top', 'bottom', 'shoes', 'accessory'];
export const SLOT_LABELS = { top: 'Top', bottom: 'Bottom', shoes: 'Shoes', accessory: 'Accessory' };

export function rentalSizesForCategory(categoryName) {
  const cat = RENTAL_CATEGORIES.find((c) => c.name === categoryName);
  if (!cat || !cat.sizes) return [];
  return cat.sizes === 'shoes' ? SHOE_SIZES : CLOTHING_SIZES;
}

// The style of dress a piece suits. Kept short on purpose. Students can filter
// by this, and a piece can have more than one (a blazer might work for both
// business casual and business professional).
export const DRESS_CODES = [
  'Business casual',
  'Business professional',
  'Semi-formal',
  'Formal',
];

// A rental's dress codes are stored in one cell as a comma-separated list
// ("Business casual, Business professional"); this turns that text back into
// a list.
export function dressCodeList(value) {
  return String(value ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

// Longest rental a student can book, in days (pickup day included).
export const RENTAL_MAX_DAYS = 5;

// One flat price covers a basic outfit: one top, one bottom, one pair of
// shoes and one accessory (bag, hat, tie, etc.).
export const RENTAL_OUTFIT_PRICE = 20;
// Every piece beyond those four slots costs this much more.
export const RENTAL_EXTRA_ITEM_PRICE = 5;
// Refundable deposit per outfit. 0 means no deposit (the line is hidden).
export const RENTAL_DEPOSIT = 0;
