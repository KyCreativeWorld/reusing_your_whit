import { CheckList, ChipList, toggle } from '../shop/Filters.jsx';
import { RENTAL_CATEGORIES, DRESS_CODES, CLOTHING_SIZES, SHOE_SIZES, COLORS, dressCodeList } from '../../shopOptions.js';

export const EMPTY_RENTAL_FILTERS = {
  styles: [],
  categories: [],
  sizes: [],
  colors: [],
};

export function countActiveRentalFilters(f) {
  return f.styles.length + f.categories.length + f.sizes.length + f.colors.length;
}

export default function RentalFilters({ filters, onChange }) {
  const set = (patch) => onChange({ ...filters, ...patch });
  const active = countActiveRentalFilters(filters);

  return (
    <div className="filters">
      <div className="filters__head">
        <h2 className="filters__title">Filters</h2>
        {active > 0 && (
          <button type="button" className="link-btn" onClick={() => onChange(EMPTY_RENTAL_FILTERS)}>
            Clear all
          </button>
        )}
      </div>

      <CheckList
        legend="Dress code"
        options={DRESS_CODES}
        selected={filters.styles}
        onToggle={(v) => set({ styles: toggle(filters.styles, v) })}
      />

      <CheckList
        legend="Type"
        options={RENTAL_CATEGORIES.map((c) => c.name)}
        selected={filters.categories}
        onToggle={(v) => set({ categories: toggle(filters.categories, v) })}
      />

      <fieldset className="filter-group">
        <legend>Size</legend>
        <p className="filter-sub">Clothing</p>
        <ChipList
          label="Clothing sizes"
          options={CLOTHING_SIZES}
          selected={filters.sizes}
          onToggle={(v) => set({ sizes: toggle(filters.sizes, v) })}
        />
        <p className="filter-sub">Shoes</p>
        <ChipList
          label="Shoe sizes"
          options={SHOE_SIZES}
          selected={filters.sizes}
          onToggle={(v) => set({ sizes: toggle(filters.sizes, v) })}
        />
      </fieldset>

      <fieldset className="filter-group">
        <legend>Color</legend>
        <div className="swatch-list">
          {COLORS.map((c) => (
            <button
              key={c.name}
              type="button"
              className="swatch"
              aria-pressed={filters.colors.includes(c.name)}
              onClick={() => set({ colors: toggle(filters.colors, c.name) })}
            >
              <span className="swatch__dot" style={{ background: c.hex }} aria-hidden="true" />
              <span className="swatch__name">{c.name}</span>
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

/** Applies search text + filters to the rental list. */
export function applyRentalFilters(items, query, f) {
  const q = query.trim().toLowerCase();

  return items.filter((item) => {
    if (q) {
      const haystack = [item.name, item.description, item.category, item.color, item.size, item.dressCode]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    // An item matches if it suits ANY of the selected dress codes.
    if (f.styles.length && !dressCodeList(item.dressCode).some((d) => f.styles.includes(d))) return false;
    if (f.categories.length && !f.categories.includes(item.category)) return false;
    if (f.sizes.length && !f.sizes.includes(item.size)) return false;
    if (f.colors.length && !f.colors.includes(item.color)) return false;
    return true;
  });
}
