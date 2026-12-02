import { useState } from 'react';
import Modal from '../shop/Modal.jsx';
import { formatPrice } from '../../api.js';
import { RENTAL_MAX_DAYS, EVENT_TYPES } from '../../shopOptions.js';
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

function Reservation({ item, onClose }) {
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

  const fee = Number(item.rentalPrice) || 0;
  const deposit = Number(item.deposit) || 0;
  const dueAtPickup = fee + deposit;

  const submit = (e) => {
    e.preventDefault();
    setStep('processing');
    setTimeout(() => {
      setOrder(makeOrderNumber());
      setStep('done');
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
        <h3 className="receipt__title">Rental reserved!</h3>
        <p className="receipt__order">Reservation {order}</p>
        <p>
          Thanks, {form.name.split(' ')[0] || 'friend'}. We'd email the details to{' '}
          <strong>{form.email}</strong>.
        </p>
        <div className="summary summary--receipt">
          <div className="summary__row">
            <span>{item.name}</span>
            <strong>{formatPrice(fee)}</strong>
          </div>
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
          Pick up at {storeInfo.location.building}, {storeInfo.location.room}.
          {deposit > 0 && ` Your ${formatPrice(deposit)} deposit is refunded when you return the item in good shape.`}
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

      <div className="summary" aria-label="Rental summary">
        <div className="summary__item">
          <div className="summary__thumb">
            {item.imageUrl ? <img src={item.imageUrl} alt="" /> : <span aria-hidden="true">👔</span>}
          </div>
          <div>
            <strong>{item.name}</strong>
            <div className="summary__meta">
              {[item.size, item.condition, item.color].filter(Boolean).join(' · ')}
            </div>
          </div>
        </div>
        <div className="summary__row">
          <span>Rental fee</span>
          <span>{formatPrice(fee)}</span>
        </div>
        <div className="summary__row">
          <span>Refundable deposit</span>
          <span>{formatPrice(deposit)}</span>
        </div>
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
        Fee and deposit are paid in person at pickup at {storeInfo.location.building}. The deposit
        is returned when the item comes back on time and in good condition.
      </p>

      <div className="form__actions">
        <button type="button" className="btn btn--outline" onClick={onClose} disabled={busy}>
          Cancel
        </button>
        <button type="submit" className="btn btn--blue" disabled={busy || days < 1}>
          {busy ? 'Reserving…' : 'Reserve'}
        </button>
      </div>
    </form>
  );
}

export default function RentDialog({ item, onClose }) {
  return (
    <Modal open={Boolean(item)} onClose={onClose} title="Reserve a rental" wide>
      {item && <Reservation item={item} onClose={onClose} />}
    </Modal>
  );
}
