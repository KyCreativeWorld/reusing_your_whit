import { useState } from 'react';
import Modal from '../shop/Modal.jsx';
import { formatPrice } from '../../api.js';
import {
  RENTAL_MAX_DAYS,
  RENTAL_OUTFIT_PRICE,
  RENTAL_EXTRA_ITEM_PRICE,
  RENTAL_DEPOSIT,
  EVENT_TYPES,
  SLOT_LABELS,
} from '../../shopOptions.js';
import { priceOutfit } from '../../pricing.js';
import storeInfo from '../../storeInfo.js';

// MOCK reservation: nothing is saved, sent or charged anywhere.

// <input type="date"> works in local "YYYY-MM-DD" strings, so build them from
// local date parts (toISOString would shift the day for some time zones).
function toInputDate(d) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function fromInputDate(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}
function addDays(d, n) {
  const next = new Date(d);
  next.setDate(next.getDate() + n);
  return next;
}
function prettyDate(s) {
  return fromInputDate(s).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}
function makeOrderNumber() {
  return 'RENT-' + Math.floor(1000 + Math.random() * 9000);
}

function Thumb({ item }) {
  return (
    <div className="summary__thumb">
      {item.imageUrl ? <img src={item.imageUrl} alt="" /> : <span aria-hidden="true">👔</span>}
    </div>
  );
}

// `outfit` is the list of items being rented together for one flat price.
function Reservation({ outfit: outfitProp, onClose, onReserved }) {
  // Snapshot at open, so the receipt still lists the items after the page
  // clears the outfit.
  const [outfit] = useState(outfitProp);
  const today = toInputDate(new Date());
  const [step, setStep] = useState('details'); // details | processing | done
  const [form, setForm] = useState({
    name: '',
    email: '',
    event: '',
    pickup: today,
    ret: today,
  });
  const [order, setOrder] = useState('');
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const maxReturn = toInputDate(addDays(fromInputDate(form.pickup || today), RENTAL_MAX_DAYS - 1));
  const days =
    Math.round((fromInputDate(form.ret) - fromInputDate(form.pickup)) / 86400000) + 1;

  // Moving the pickup date keeps the return date inside the allowed window.
  const onPickup = (value) => {
    if (!value) return set({ pickup: value });
    const max = toInputDate(addDays(fromInputDate(value), RENTAL_MAX_DAYS - 1));
    const ret = form.ret < value ? value : form.ret > max ? max : form.ret;
    set({ pickup: value, ret });
  };

  const quote = priceOutfit(outfit);
  const dueAtPickup = quote.total + RENTAL_DEPOSIT;
  const pieces = `${outfit.length} ${outfit.length === 1 ? 'piece' : 'pieces'}`;
  const extras = `${quote.extraCount} extra ${quote.extraCount === 1 ? 'piece' : 'pieces'}`;

  const submit = (e) => {
    e.preventDefault();
    setStep('processing');
    setTimeout(() => {
      setOrder(makeOrderNumber());
      setStep('done');
      onReserved();
    }, 1000);
  };

  if (step === 'done') {
    return (
      <div className="receipt">
        <div className="receipt__check" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M5 13l4 4L19 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h3 className="receipt__title">Outfit reserved!</h3>
        <p className="receipt__order">Reservation {order}</p>
        <p>
          Thanks, {form.name.split(' ')[0] || 'friend'}. We'd email the details to{' '}
          <strong>{form.email}</strong>.
        </p>
        <div className="summary summary--receipt">
          <ul className="summary__list">
            {quote.lines.map(({ item, extra }) => (
              <li key={item.id}>
                {item.name}
                {extra && <span className="summary__extra"> · extra +{formatPrice(RENTAL_EXTRA_ITEM_PRICE)}</span>}
              </li>
            ))}
          </ul>
          <div className="summary__row summary__row--muted">
            <span>Pick up {prettyDate(form.pickup)}</span>
          </div>
          <div className="summary__row summary__row--muted">
            <span>Return by {prettyDate(form.ret)} ({days} {days === 1 ? 'day' : 'days'})</span>
          </div>
          <div className="summary__row summary__row--total">
            <span>Due at pickup</span>
            <strong>{formatPrice(dueAtPickup)}</strong>
          </div>
        </div>
        <p className="form__hint">
          Pay in person at {storeInfo.location.building}, {storeInfo.location.room}.
          {' '}{formatPrice(RENTAL_OUTFIT_PRICE)} covers a top, bottom, shoes and accessory
          {quote.extraCount > 0 && `, plus ${formatPrice(RENTAL_EXTRA_ITEM_PRICE)} for each extra piece (you have ${quote.extraCount})`}.
          {RENTAL_DEPOSIT > 0 && ` Your ${formatPrice(RENTAL_DEPOSIT)} deposit is refunded when the outfit comes back in good shape.`}
        </p>
        <p className="form__demo">This was a demo. No reservation was made and no payment was taken.</p>
        <button type="button" className="btn btn--blue" onClick={onClose}>Keep browsing</button>
      </div>
    );
  }

  const busy = step === 'processing';

  return (
    <form className="form" onSubmit={submit}>
      <p className="form__demo">Demo reservation: nothing is saved or charged.</p>

      <div className="summary" aria-label="Outfit summary">
        <ul className="summary__items">
          {quote.lines.map(({ item, slots, extra }) => (
            <li key={item.id} className="summary__item">
              <Thumb item={item} />
              <div>
                <strong>{item.name}</strong>
                <div className="summary__meta">
                  {[item.category, item.size, item.color].filter(Boolean).join(' · ')}
                </div>
                <div className={`summary__tag ${extra ? 'summary__tag--extra' : ''}`}>
                  {extra
                    ? `Extra piece +${formatPrice(RENTAL_EXTRA_ITEM_PRICE)}`
                    : `Included · ${slots.map((s) => SLOT_LABELS[s]).join(' + ')}`}
                </div>
              </div>
            </li>
          ))}
        </ul>
        <div className="summary__row">
          <span>Outfit: top, bottom, shoes &amp; accessory</span>
          <span>{formatPrice(RENTAL_OUTFIT_PRICE)}</span>
        </div>
        {quote.extraCount > 0 && (
          <div className="summary__row">
            <span>{extras} × {formatPrice(RENTAL_EXTRA_ITEM_PRICE)}</span>
            <span>{formatPrice(quote.extraCost)}</span>
          </div>
        )}
        {RENTAL_DEPOSIT > 0 && (
          <div className="summary__row">
            <span>Refundable deposit</span>
            <span>{formatPrice(RENTAL_DEPOSIT)}</span>
          </div>
        )}
        <div className="summary__row summary__row--total">
          <span>Due at pickup</span>
          <strong>{formatPrice(dueAtPickup)}</strong>
        </div>
      </div>

      <div className="field-row">
        <label className="field">
          <span className="field__label">Pick-up date *</span>
          <input
            type="date"
            value={form.pickup}
            min={today}
            onChange={(e) => onPickup(e.target.value)}
            required
          />
        </label>
        <label className="field">
          <span className="field__label">Return date *</span>
          <input
            type="date"
            value={form.ret}
            min={form.pickup}
            max={maxReturn}
            onChange={(e) => set({ ret: e.target.value })}
            required
          />
        </label>
      </div>
      <p className="form__hint rent-length">
        {days > 0 ? `${days} ${days === 1 ? 'day' : 'days'}` : ''} · rentals can last up to{' '}
        {RENTAL_MAX_DAYS} days.
      </p>

      <div className="field-row">
        <label className="field">
          <span className="field__label">Full name *</span>
          <input
            type="text"
            autoComplete="name"
            value={form.name}
            onChange={(e) => set({ name: e.target.value })}
            required
          />
        </label>
        <label className="field">
          <span className="field__label">Email *</span>
          <input
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={(e) => set({ email: e.target.value })}
            required
          />
        </label>
      </div>

      <label className="field">
        <span className="field__label">What's the occasion?</span>
        <select value={form.event} onChange={(e) => set({ event: e.target.value })}>
          <option value="">Optional</option>
          {EVENT_TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>

      <p className="form__hint">
        {formatPrice(RENTAL_OUTFIT_PRICE)} per outfit (a top, bottom, shoes and accessory), plus{' '}
        {formatPrice(RENTAL_EXTRA_ITEM_PRICE)} for each extra piece. Paid in person at pickup at{' '}
        {storeInfo.location.building}.
        {RENTAL_DEPOSIT > 0 && ' The deposit is returned when the outfit comes back on time and in good condition.'}
      </p>

      <div className="form__actions">
        <button type="button" className="btn btn--outline" onClick={onClose} disabled={busy}>
          Cancel
        </button>
        <button type="submit" className="btn btn--blue" disabled={busy || days < 1}>
          {busy ? 'Reserving…' : `Reserve outfit · ${formatPrice(dueAtPickup)}`}
        </button>
      </div>
    </form>
  );
}

export default function RentDialog({ open, outfit, onClose, onReserved }) {
  return (
    <Modal open={open} onClose={onClose} title="Reserve your outfit" wide>
      {open && <Reservation outfit={outfit} onClose={onClose} onReserved={onReserved} />}
    </Modal>
  );
}
