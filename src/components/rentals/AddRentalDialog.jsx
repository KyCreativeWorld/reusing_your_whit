import { useState } from 'react';
import Modal from '../shop/Modal.jsx';
import {
  RENTAL_CATEGORIES,
  EVENT_TYPES,
  CONDITIONS,
  COLORS,
  eventList,
  rentalSizesForCategory,
} from '../../shopOptions.js';
import { addItem, updateItem, resizeImage } from '../../api.js';

const BLANK = {
  name: '',
  category: '',
  size: '',
  condition: '',
  color: '',
  events: [], // everything it's best for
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

// Starting values for the form when modifying an existing rental.
function formFromItem(item) {
  return {
    name: item.name || '',
    category: item.category || '',
    size: item.size || '',
    condition: item.condition || '',
    color: item.color || '',
    events: eventList(item.eventType),
    description: item.description || '',
    image: '', // only set when staff pick a new photo
  };
}

// `editing` is the rental being modified, or null/undefined to add a new one.
// The parent gives this component a fresh `key` each time it opens.
export default function AddRentalDialog({ open, onClose, passcode, editing, onSaved, onAuthFailed }) {
  const isEdit = Boolean(editing);
  const [form, setForm] = useState(() => (editing ? formFromItem(editing) : BLANK));
  const [removeImage, setRemoveImage] = useState(false); // edit: delete the current photo
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [processingPhoto, setProcessingPhoto] = useState(false);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const sizes = rentalSizesForCategory(form.category);

  // What the photo box shows: a newly chosen photo, else the current one.
  const preview = form.image || (removeImage ? '' : editing?.imageUrl || '');

  const close = () => {
    if (busy) return;
    setError('');
    onClose();
  };

  const removePhoto = () => {
    set({ image: '' });
    setRemoveImage(true);
  };

  const onPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setProcessingPhoto(true);
    try {
      set({ image: await resizeImage(file) });
      setRemoveImage(false);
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
      if (form.events.length === 0) {
        setError('Pick at least one event this is best for.');
        setBusy(false);
        return;
      }
      const { events, ...rest } = form;
      const item = {
        ...rest,
        eventType: EVENT_TYPES.filter((t) => events.includes(t)).join(', '),
        name: form.name.trim(),
        description: form.description.trim(),
      };
      if (isEdit && !form.image && removeImage) item.removeImage = true;
      const saved = isEdit
        ? await updateItem(editing.id, item, passcode, 'rentals')
        : await addItem(item, passcode, 'rentals');
      onSaved(saved, isEdit);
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
    <Modal open={open} onClose={close} title={isEdit ? 'Modify rental' : 'Add a rental'} wide>
      <form className="form" onSubmit={submit}>
        <div className="photo-field">
          <span className="field__label" id="rental-photo-label">Photo</span>
          <div className="photo-field__row">
            <div className="photo-field__preview">
              {preview ? (
                <img src={preview} alt="Rental photo" />
              ) : (
                <span>{processingPhoto ? 'Loading…' : 'No photo yet'}</span>
              )}
            </div>
            <div className="photo-field__actions">
              <label className="btn btn--outline btn--small-plain">
                {preview ? 'Change photo' : 'Choose photo'}
                <input
                  type="file"
                  accept="image/*"
                  className="visually-hidden"
                  aria-labelledby="rental-photo-label"
                  onChange={onPhoto}
                />
              </label>
              {preview && (
                <button type="button" className="link-btn" onClick={removePhoto}>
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
          <Select
            label="Type"
            value={form.category}
            onChange={onCategory}
            options={RENTAL_CATEGORIES.map((c) => c.name)}
          />
        </div>

        <fieldset className="field">
          <legend className="field__label">Best for *</legend>
          <p className="form__hint">Pick everything that applies.</p>
          <div className="check-list check-list--cols">
            {EVENT_TYPES.map((t) => (
              <label key={t} className="check">
                <input
                  type="checkbox"
                  checked={form.events.includes(t)}
                  onChange={() =>
                    set({
                      events: form.events.includes(t)
                        ? form.events.filter((e) => e !== t)
                        : [...form.events, t],
                    })
                  }
                />
                <span>{t}</span>
              </label>
            ))}
          </div>
        </fieldset>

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
            {busy ? 'Saving…' : isEdit ? 'Save changes' : 'Add rental'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
