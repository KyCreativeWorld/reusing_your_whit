import { useEffect, useState } from 'react';
import { colorSwatch, dressCodeList, RENTAL_EXTRA_ITEM_PRICE, SLOT_LABELS } from '../../shopOptions.js';
import { itemSlots } from '../../pricing.js';
import { formatPrice } from '../../api.js';

function PhotoPlaceholder() {
  return (
    <div className="item-card__placeholder" aria-hidden="true">
      <svg viewBox="0 0 64 64">
        <path
          d="M32 14a5 5 0 1 1 5 5c-2 0-5 1.5-5 4v3l21 13c2 1.2 1.2 4.5-1 4.5H12c-2.2 0-3-3.3-1-4.5l21-13"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export default function RentalCard({ item, inOutfit, extra, onToggle, onEdit }) {
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => setImgFailed(false), [item.imageUrl]);
  const meta = [item.size, item.condition].filter(Boolean).join(' · ');

  return (
    <article className="item-card">
      <div className="item-card__photo">
        {item.imageUrl && !imgFailed ? (
          <img src={item.imageUrl} alt={item.name} loading="lazy" onError={() => setImgFailed(true)} />
        ) : (
          <PhotoPlaceholder />
        )}
        <span className="item-card__category">{item.category}</span>
        {onEdit && (
          <button
            type="button"
            className="item-card__modify"
            onClick={() => onEdit(item)}
            aria-label={`Modify ${item.name}`}
          >
            ✎ Modify
          </button>
        )}
      </div>
      <div className="item-card__body">
        <h3 className="item-card__name">{item.name}</h3>
        <p className="rental-price">
          Counts as: <strong>{itemSlots(item.category).map((s) => SLOT_LABELS[s]).join(' + ')}</strong>
        </p>
        {inOutfit && extra && (
          <p className="rental-extra">Extra piece: +{formatPrice(RENTAL_EXTRA_ITEM_PRICE)}</p>
        )}
        {dressCodeList(item.dressCode).length > 0 && (
          <p className="rental-event">{dressCodeList(item.dressCode).join(' · ')}</p>
        )}
        {meta && <p className="item-card__meta">{meta}</p>}
        {item.color && (
          <p className="item-card__color">
            <span className="item-card__dot" style={{ background: colorSwatch(item.color) }} aria-hidden="true" />
            {item.color}
          </p>
        )}
        {item.description && <p className="item-card__desc">{item.description}</p>}
        <button
          type="button"
          className={`btn item-card__buy ${inOutfit ? 'btn--outline' : 'btn--blue'}`}
          aria-pressed={inOutfit}
          onClick={() => onToggle(item)}
          aria-label={`${inOutfit ? 'Remove' : 'Add'} ${item.name} ${inOutfit ? 'from' : 'to'} your outfit`}
        >
          {inOutfit ? '✓ In your outfit' : 'Add to outfit'}
        </button>
      </div>
    </article>
  );
}
