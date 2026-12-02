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
import { fetchItems, isDemoMode } from './api.js';
import { RENTAL_MAX_DAYS } from './shopOptions.js';
import useStaffSession from './useStaffSession.js';

const steps = [
  {
    title: 'Pick an outfit',
    text: 'Browse by event, type, size and color. Everything is cleaned between rentals.',
  },
  {
    title: 'Reserve your dates',
    text: `Choose when you'll pick it up and when it comes back (up to ${RENTAL_MAX_DAYS} days).`,
  },
  {
    title: 'Wear it, return it',
    text: 'Pay the small fee and a refundable deposit at pickup. Get the deposit back when it returns in good shape.',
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
  const [renting, setRenting] = useState(null); // item being reserved (mock)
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

  const signIn = (code) => {
    startSession(code);
    setSignInOpen(false);
    setAddOpen(true);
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
                            <RentalCard item={item} onRent={setRenting} />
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
        <button type="button" className="fab" onClick={() => setAddOpen(true)} aria-label="Add a rental">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
          </svg>
        </button>
      )}

      <RentDialog item={renting} onClose={() => setRenting(null)} />

      <PasscodeDialog open={signInOpen} onClose={() => setSignInOpen(false)} onSuccess={signIn} />

      <AddRentalDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        passcode={passcode}
        onAdded={(item) => {
          setItems((list) => [item, ...list]);
          setStatus('ready');
          setToast(`"${item.name}" was added.`);
        }}
        onAuthFailed={() => {
          signOut();
          setAddOpen(false);
          setToast('Your staff session expired. Please sign in again.');
          setSignInOpen(true);
        }}
      />

      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
