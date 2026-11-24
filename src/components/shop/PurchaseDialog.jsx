import { useState } from 'react';
import Modal from './Modal.jsx';
import { formatPrice } from '../../api.js';
import storeInfo from '../../storeInfo.js';

// MOCK checkout: nothing is charged, saved or sent anywhere. Card details
// typed here never leave the form and are discarded when the dialog closes.

function makeOrderNumber() {
  return 'RYW-' + Math.floor(1000 + Math.random() * 9000);
}

function formatCard(v) {
  return v.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
}
function formatExpiry(v) {
  const d = v.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
}

function Checkout({ item, onClose }) {
  const [step, setStep] = useState('details'); // details | processing | done
  const [form, setForm] = useState({
    name: '',
    email: '',
    payment: 'pickup',
    card: '',
    expiry: '',
    cvc: '',
  });
  const [order, setOrder] = useState('');
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const isFree = Number(item.price) === 0;
  const needsCard = form.payment === 'card' && !isFree;

  const submit = (e) => {
    e.preventDefault();
    setStep('processing');
    // Pretend to talk to a payment service.
    setTimeout(() => {
      setOrder(makeOrderNumber());
      setStep('done');
    }, 1200);
  };

  if (step === 'done') {
    return (
      <div className="receipt">
        <div className="receipt__check" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M5 13l4 4L19 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h3 className="receipt__title">Order reserved!</h3>
        <p className="receipt__order">Order {order}</p>
        <p>
          Thanks, {form.name.split(' ')[0] || 'friend'}. We'd email a receipt to{' '}
          <strong>{form.email}</strong>.
        </p>
        <div className="summary summary--receipt">
          <div className="summary__row">
            <span>{item.name}</span>
            <strong>{formatPrice(item.price)}</strong>
          </div>
          <div className="summary__row summary__row--muted">
            <span>{form.payment === 'card' && !isFree ? 'Paid by card (demo)' : isFree ? 'Free item' : 'Pay at pickup'}</span>
          </div>
        </div>
        <p className="form__hint">
          Pick it up at {storeInfo.location.building}, {storeInfo.location.room}. Check the Hours
          section on the home page for when we're open.
        </p>
        <p className="form__demo">This was a demo. No order was placed and no payment was taken.</p>
        <button type="button" className="btn btn--blue" onClick={onClose}>Keep shopping</button>
      </div>
    );
  }

  const busy = step === 'processing';

  return (
    <form className="form" onSubmit={submit}>
      <p className="form__demo">Demo checkout: no real payment is taken and nothing is saved.</p>

      <div className="summary" aria-label="Order summary">
        <div className="summary__item">
          <div className="summary__thumb">
            {item.imageUrl ? <img src={item.imageUrl} alt="" /> : <span aria-hidden="true">👕</span>}
          </div>
          <div>
            <strong>{item.name}</strong>
            <div className="summary__meta">
              {[item.size, item.condition, item.color].filter(Boolean).join(' · ')}
            </div>
          </div>
        </div>
        <div className="summary__row summary__row--total">
          <span>Total</span>
          <strong>{formatPrice(item.price)}</strong>
        </div>
      </div>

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

      <fieldset className="field">
        <legend className="field__label">Pick-up</legend>
        <p className="pickup">
          In store: {storeInfo.location.building}, {storeInfo.location.room}
        </p>
      </fieldset>

      {!isFree && (
        <fieldset className="field">
          <legend className="field__label">Payment</legend>
          <div className="pay-options">
            <label className={`pay-option ${form.payment === 'pickup' ? 'is-selected' : ''}`}>
              <input
                type="radio"
                name="payment"
                checked={form.payment === 'pickup'}
                onChange={() => set({ payment: 'pickup' })}
              />
              <span>Pay at pickup</span>
            </label>
            <label className={`pay-option ${form.payment === 'card' ? 'is-selected' : ''}`}>
              <input
                type="radio"
                name="payment"
                checked={form.payment === 'card'}
                onChange={() => set({ payment: 'card' })}
              />
              <span>Card (demo)</span>
            </label>
          </div>

          {needsCard && (
            <div className="card-fields">
              <label className="field">
                <span className="field__label">Card number</span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="4242 4242 4242 4242"
                  value={form.card}
                  onChange={(e) => set({ card: formatCard(e.target.value) })}
                  required
                  minLength={19}
                />
              </label>
              <div className="field-row">
                <label className="field">
                  <span className="field__label">Expires</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="MM/YY"
                    value={form.expiry}
                    onChange={(e) => set({ expiry: formatExpiry(e.target.value) })}
                    required
                    minLength={5}
                  />
                </label>
                <label className="field">
                  <span className="field__label">CVC</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="123"
                    value={form.cvc}
                    onChange={(e) => set({ cvc: e.target.value.replace(/\D/g, '').slice(0, 4) })}
                    required
                    minLength={3}
                  />
                </label>
              </div>
              <p className="form__hint">Use any made-up numbers. This form is only a mock-up.</p>
            </div>
          )}
        </fieldset>
      )}

      <div className="form__actions">
        <button type="button" className="btn btn--outline" onClick={onClose} disabled={busy}>
          Cancel
        </button>
        <button type="submit" className="btn btn--blue" disabled={busy}>
          {busy
            ? 'Processing…'
            : isFree
              ? 'Reserve item'
              : needsCard
                ? `Pay ${formatPrice(item.price)}`
                : 'Place order'}
        </button>
      </div>
    </form>
  );
}

export default function PurchaseDialog({ item, onClose }) {
  return (
    <Modal open={Boolean(item)} onClose={onClose} title="Checkout" wide>
      {item && <Checkout item={item} onClose={onClose} />}
    </Modal>
  );
}
