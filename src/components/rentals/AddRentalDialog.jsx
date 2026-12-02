import { useState } from 'react';
import Modal from '../shop/Modal.jsx';
import {
  RENTAL_CATEGORIES,
  EVENT_TYPES,
  CONDITIONS,
  COLORS,
  rentalSizesForCategory,
} from '../../shopOptions.js';
import { addItem, resizeImage } from '../../api.js';

const BLANK = {
  name: '',
  rentalPrice: '',
  deposit: '',
  category: '',
  size: '',
  condition: '',
  color: '',
  eventType: '',
  description: '',
  image: '',
};

function Select({ label, value, onChange, options, required = true }) {
  return (
    <label className="field">
      <span className="field__label">{label}{required ? ' *' : ''}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} required={required}>
        <option value="" disabled>Choose…</option>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}

function MoneyField({ label, value, onChange, hint }) {
  return (
    <label className="field">
      <span className="field__label">{label} *</span>
      <span className="price-input price-input--lg">
        <span aria-hidden="true">$</span>
        <input
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="0.00"
          required
        />
      </span>
      {hint && <span className="form__hint">{hint}</span>}
    </label>
  );
}

export default function AddRentalDialog({ open, onClose, passcode, onAdded, onAuthFailed }) {
  const [form, setForm] = useState(BLANK);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [processingPhoto, setProcessingPhoto] = useState(false);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const sizes = rentalSizesForCategory(form.category);

  const close = () => {
    if (busy) return;
    setForm(BLANK);
    setError('');
    onClose();
  };

  const onPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setProcessingPhoto(true);
    try {
      set({ image: await resizeImage(file) });
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessingPhoto(false);
      e.target.value = '';
    }
  };

  const onCategory = (category) => {
    const nextSizes = rentalSizesForCategory(category);
    set({ category, size: nextSizes.includes(form.size) ? form.size : '' });
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const item = {
        ...form,
        name: form.name.trim(),
        description: form.description.trim(),
        rentalPrice: Number(form.rentalPrice),
        deposit: Number(form.deposit),
      };
      const saved = await addItem(item, passcode, 'rentals');
      onAdded(saved);
      setForm(BLANK);
      onClose();
    } catch (err) {
      if (err.message === 'Wrong passcode') {
        onAuthFailed();
        return;
      }
      setError(err.message || 'Could not save the item. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={close} title="Add a rental" wide>
      <form className="form" onSubmit={submit}>
        <div className="photo-field">
          <span className="field__label" id="rental-photo-label">Photo</span>
          <div className="photo-field__row">
            <div className="photo-field__preview">
              {form.image ? (
                <img src={form.image} alt="Selected rental photo" />
              ) : (
                <span>{processingPhoto ? 'Loading…' : 'No photo yet'}</span>
              )}
            </div>
            <div className="photo-field__actions">
              <label className="btn btn--outline btn--small-plain">
                {form.image ? 'Change photo' : 'Choose photo'}
                <input
                  type="file"
                  accept="image/*"
                  className="visually-hidden"
                  aria-labelledby="rental-photo-label"
                  onChange={onPhoto}
                />
              </label>
              {form.image && (
                <button type="button" className="link-btn" onClick={() => set({ image: '' })}>
                  Remove photo
                </button>
              )}
              <p className="form__hint">On a phone you can take a photo directly.</p>
            </div>
          </div>
        </div>

        <label className="field">
          <span className="field__label">Item name *</span>
          <input
            type="text"
            value={form.name}
            onChange={(e) => set({ name: e.target.value })}
            maxLength={80}
            placeholder="e.g. Navy wool blazer"
            required
          />
        </label>

        <div className="field-row">
          <MoneyField
            label="Rental fee"
            value={form.rentalPrice}
            onChange={(v) => set({ rentalPrice: v })}
          />
          <MoneyField
            label="Refundable deposit"
            value={form.deposit}
            onChange={(v) => set({ deposit: v })}
            hint="Returned when the item comes back."
          />
        </div>

        <div className="field-row">
          <Select
            label="Type"
            value={form.category}
            onChange={onCategory}
            options={RENTAL_CATEGORIES.map((c) => c.name)}
          />
          <Select
            label="Best for"
            value={form.eventType}
            onChange={(v) => set({ eventType: v })}
            options={EVENT_TYPES}
          />
        </div>

        <div className="field-row">
          {sizes.length > 0 && (
            <Select label="Size" value={form.size} onChange={(v) => set({ size: v })} options={sizes} />
          )}
          <Select
            label="Condition"
            value={form.condition}
            onChange={(v) => set({ condition: v })}
            options={CONDITIONS}
          />
        </div>

        <fieldset className="field">
          <legend className="field__label">Color *</legend>
          <div className="swatch-list swatch-list--form">
            {COLORS.map((c) => (
              <label key={c.name} className="swatch swatch--radio">
                <input
                  type="radio"
                  name="rental-color"
                  value={c.name}
                  checked={form.color === c.name}
                  onChange={() => set({ color: c.name })}
                  required
                />
                <span className="swatch__dot" style={{ background: c.hex }} aria-hidden="true" />
                <span className="swatch__name">{c.name}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="field">
          <span className="field__label">Description</span>
          <textarea
            rows={3}
            maxLength={300}
            value={form.description}
            onChange={(e) => set({ description: e.target.value })}
            placeholder="Brand, fit, fabric, measurements, care notes"
          />
        </label>

        {error && <p className="form__error" role="alert">{error}</p>}

        <div className="form__actions">
          <button type="button" className="btn btn--outline" onClick={close} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn btn--blue" disabled={busy || processingPhoto}>
            {busy ? 'Saving…' : 'Add rental'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
