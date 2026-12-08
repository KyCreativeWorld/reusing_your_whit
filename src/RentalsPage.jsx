import { useEffect, useMemo, useState } from 'react';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import RentalFilters, {
  EMPTY_RENTAL_FILTERS,
  applyRentalFilters,
  countActiveRentalFilters,
} from './components/rentals/RentalFilters.jsx';
import RentalCard from './components/rentals/RentalCard.jsx';
import RentDialog from './components/rentals/RentDialog.jsx';
import AddRentalDialog from './components/rentals/AddRentalDialog.jsx';
import PasscodeDialog from './components/shop/PasscodeDialog.jsx';
import { fetchItems, isDemoMode, formatPrice } from './api.js';
import { RENTAL_MAX_DAYS, RENTAL_OUTFIT_PRICE, RENTAL_EXTRA_ITEM_PRICE, SLOT_LABELS } from './shopOptions.js';
import { priceOutfit } from './pricing.js';
import useStaffSession from './useStaffSession.js';

const PRICE = formatPrice(RENTAL_OUTFIT_PRICE);
const EXTRA_PRICE = formatPrice(RENTAL_EXTRA_ITEM_PRICE);

const steps = [
  {
    title: 'Build your outfit',
    text: 'Tap "Add to outfit" to pick a top, a bottom, shoes and an accessory (bag, hat, tie, etc.). Everything is cleaned between rentals.',
  },
  {
    title: 'Reserve your dates',
    text: `Choose when you'll pick it up and when it comes back (up to ${RENTAL_MAX_DAYS} days).`,
  },
  {
    title: 'Wear it, return it',
    text: `Pay ${PRICE} at pickup for the four basics, plus ${EXTRA_PRICE} for each extra piece. Bring it all back by your return date.`,
  },
];

export default function RentalsPage() {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [loadError, setLoadError] = useState('');

  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState(EMPTY_RENTAL_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const { passcode, isStaff, signIn: startSession, signOut } = useStaffSession();
  const [signInOpen, setSignInOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [outfitIds, setOutfitIds] = useState([]); // items picked for one outfit
  const [reserving, setReserving] = useState(false); // mock reservation dialog open
  const [toast, setToast] = useState('');

  const load = () => {
    setStatus('loading');
    fetchItems('rentals')
      .then((list) => {
        setItems(list);
        setStatus('ready');
      })
      .catch((err) => {
        setLoadError(err.message);
        setStatus('error');
      });
  };

  useEffect(load, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const visible = useMemo(() => applyRentalFilters(items, query, filters), [items, query, filters]);
  const activeCount = countActiveRentalFilters(filters);
  const hasSearch = query.trim() !== '' || activeCount > 0;

  const outfit = useMemo(
    () => items.filter((item) => outfitIds.includes(item.id)),
    [items, outfitIds]
  );

  const quote = useMemo(() => priceOutfit(outfit), [outfit]);
  const extraIds = useMemo(
    () => new Set(quote.lines.filter((l) => l.extra).map((l) => l.item.id)),
    [quote]
  );

  const toggleOutfit = (item) =>
    setOutfitIds((ids) => (ids.includes(item.id) ? ids.filter((id) => id !== item.id) : [...ids, item.id]));

  // Each open gets a fresh dialog (new key) so it starts from the right values.
  const [editing, setEditing] = useState(null); // item being modified, or null to add
  const [dialogKey, setDialogKey] = useState(0);
  const openAdd = () => {
    setEditing(null);
    setDialogKey((k) => k + 1);
    setAddOpen(true);
  };
  const openEdit = (item) => {
    setEditing(item);
    setDialogKey((k) => k + 1);
    setAddOpen(true);
  };

  const signIn = (code) => {
    startSession(code);
    setSignInOpen(false);
    openAdd();
  };

  const clearAll = () => {
    setQuery('');
    setFilters(EMPTY_RENTAL_FILTERS);
  };

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <Header page="rentals" />

      <main id="main">
        <section className="shop-hero">
          <div className="container">
            <p className="eyebrow eyebrow--light">Rentals</p>
            <h1 className="shop-hero__title">Dress for the moment</h1>
            <p className="shop-hero__lead">
              Borrow interview and formal wear for a few days instead of buying it. Our rental
              closet is built from clothes donated to or purchased by Reusing Your Whit.
            </p>
            <p className="price-pill">
              <strong>{PRICE} per outfit</strong>
              <span>
                includes a top, bottom, shoes and an accessory · extra pieces {EXTRA_PRICE} each
              </span>
            </p>
          </div>
        </section>

        <section className="rent-steps" aria-label="How rentals work">
          <div className="container">
            <ol className="steps rent-steps__list">
              {steps.map((s, i) => (
                <li key={s.title} className="step">
                  <span className="step__num" aria-hidden="true">{i + 1}</span>
                  <div>
                    <h2 className="step__title">{s.title}</h2>
                    <p>{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {isDemoMode && (
          <div className="demo-banner" role="note">
            <div className="container">
              <strong>Demo mode:</strong> the Google Sheet isn't connected yet, so rentals you add
              are saved in this browser only.
            </div>
          </div>
        )}

        <section className="shop">
          <div className="container">
            <div className="shop__toolbar">
              <label className="search">
                <span className="visually-hidden">Search rentals</span>
                <svg className="search__icon" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2.2" />
                  <path d="M16.5 16.5L21 21" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                </svg>
                <input
                  type="search"
                  placeholder="Search rentals"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <button
                type="button"
                className="btn btn--outline shop__filter-toggle"
                aria-expanded={filtersOpen}
                aria-controls="shop-filters"
                onClick={() => setFiltersOpen((o) => !o)}
              >
                Filters{activeCount > 0 ? ` (${activeCount})` : ''}
              </button>
            </div>

            <div className="shop__layout">
              <aside id="shop-filters" className={`shop__sidebar ${filtersOpen ? 'is-open' : ''}`}>
                <RentalFilters filters={filters} onChange={setFilters} />
                <button
                  type="button"
                  className="btn btn--blue shop__show-results"
                  onClick={() => setFiltersOpen(false)}
                >
                  Show {visible.length} {visible.length === 1 ? 'item' : 'items'}
                </button>
              </aside>

              <div className="shop__results" aria-live="polite">
                {status === 'loading' && <p className="shop__status">Loading rentals…</p>}

                {status === 'error' && (
                  <div className="empty">
                    <h2 className="empty__title">Couldn't load rentals</h2>
                    <p>{loadError}</p>
                    <button type="button" className="btn btn--blue" onClick={load}>Try again</button>
                  </div>
                )}

                {status === 'ready' && items.length === 0 && (
                  <div className="empty">
                    <h2 className="empty__title">No rentals yet</h2>
                    <p>Rental items will show up here once staff add them. Check back soon!</p>
                  </div>
                )}

                {status === 'ready' && items.length > 0 && (
                  <>
                    <p className="shop__count">
                      {hasSearch
                        ? `${visible.length} of ${items.length} items`
                        : `${items.length} ${items.length === 1 ? 'item' : 'items'}`}
                    </p>
                    {visible.length === 0 ? (
                      <div className="empty">
                        <h2 className="empty__title">No matches</h2>
                        <p>Try a different search or remove some filters.</p>
                        <button type="button" className="btn btn--outline" onClick={clearAll}>
                          Clear search &amp; filters
                        </button>
                      </div>
                    ) : (
                      <ul className="item-grid">
                        {visible.map((item) => (
                          <li key={item.id}>
                            <RentalCard
                              item={item}
                              inOutfit={outfitIds.includes(item.id)}
                              extra={extraIds.has(item.id)}
                              onEdit={isStaff ? openEdit : undefined}
                              onToggle={toggleOutfit}
                            />
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                )}
              </div>
            </div>

            <div className="staff-bar">
              {isStaff ? (
                <>
                  <span>Signed in as staff.</span>
                  <button type="button" className="btn btn--blue btn--small-plain" onClick={openAdd}>
                    + Add a rental
                  </button>
                  <button type="button" className="link-btn" onClick={signOut}>Sign out</button>
                </>
              ) : (
                <button type="button" className="link-btn" onClick={() => setSignInOpen(true)}>
                  Staff sign-in
                </button>
              )}
            </div>
          </div>
        </section>
      </main>

      <Footer />

      {isStaff && (
        <button
          type="button"
          className={`fab ${outfit.length > 0 ? 'fab--raised' : ''}`}
          onClick={openAdd}
          aria-label="Add a rental"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
          </svg>
        </button>
      )}

      {outfit.length > 0 && (
        <div className="outfit-bar" role="region" aria-label="Your outfit">
          <div className="outfit-bar__info">
            <strong>Your outfit</strong>
            <span>
              {outfit.length} {outfit.length === 1 ? 'piece' : 'pieces'} · {formatPrice(quote.total)}
            </span>
            <span className="outfit-bar__hint">
              {quote.extraCount > 0
                ? `Includes ${quote.extraCount} extra ${quote.extraCount === 1 ? 'piece' : 'pieces'} (+${EXTRA_PRICE} each)`
                : quote.missing.length > 0
                  ? `Room for: ${quote.missing.map((s) => SLOT_LABELS[s].toLowerCase()).join(', ')}`
                  : 'Complete outfit'}
            </span>
          </div>
          <button type="button" className="outfit-bar__clear link-btn" onClick={() => setOutfitIds([])}>
            Clear
          </button>
          <button type="button" className="btn btn--yellow" onClick={() => setReserving(true)}>
            Reserve outfit
          </button>
        </div>
      )}

      <RentDialog
        open={reserving}
        outfit={outfit}
        onClose={() => setReserving(false)}
        onReserved={() => setOutfitIds([])}
      />

      <PasscodeDialog open={signInOpen} onClose={() => setSignInOpen(false)} onSuccess={signIn} />

      <AddRentalDialog
        key={dialogKey}
        editing={editing}
        open={addOpen}
        onClose={() => setAddOpen(false)}
        passcode={passcode}
        onSaved={(item, wasEdit) => {
          setItems((list) =>
            wasEdit ? list.map((it) => (it.id === item.id ? item : it)) : [item, ...list]
          );
          setStatus('ready');
          setToast(`"${item.name}" was ${wasEdit ? 'updated' : 'added'}.`);
        }}
        onAuthFailed={() => {
          signOut();
          setAddOpen(false);
          setToast('Your staff session expired. Please sign in again.');
          setSignInOpen(true);
        }}
      />

      {toast && (
        <div className={`toast ${outfit.length > 0 ? 'toast--raised' : ''}`} role="status">{toast}</div>
      )}
    </>
  );
}
