import { useState } from 'react'
import { FiChevronDown, FiMinus, FiPlus } from 'react-icons/fi'

const guestTypes = [
  { key: 'adults', label: 'Adults', detail: 'Ages 18+' },
  { key: 'children', label: 'Children', detail: 'Ages 0–17' },
  { key: 'rooms', label: 'Rooms', detail: 'Number of rooms' },
]

export default function GuestSelector({ value, onChange }) {
  const [open, setOpen] = useState(false)
  const total = value.adults + value.children
  const label = `${total} ${total === 1 ? 'Guest' : 'Guests'}, ${value.rooms} ${value.rooms === 1 ? 'Room' : 'Rooms'}`

  function update(key, direction) {
    const minimum = key === 'adults' || key === 'rooms' ? 1 : 0
    const maximum = key === 'rooms' ? 5 : 8
    onChange({ ...value, [key]: Math.min(maximum, Math.max(minimum, value[key] + direction)) })
  }

  return (
    <div className="guest-field">
      <span className="field-label">GUESTS & ROOMS</span>
      <button
        className="guest-trigger"
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((current) => !current)}
      >
        <span>{label}</span><FiChevronDown aria-hidden="true" />
      </button>
      {open && (
        <div className="guest-popover" role="dialog" aria-label="Select guests and rooms">
          {guestTypes.map(({ key, label: itemLabel, detail }) => (
            <div className="guest-stepper" key={key}>
              <div><strong>{itemLabel}</strong><span>{detail}</span></div>
              <div className="stepper-actions">
                <button
                  type="button"
                  aria-label={`Decrease ${itemLabel.toLowerCase()}`}
                  disabled={value[key] <= (key === 'adults' || key === 'rooms' ? 1 : 0)}
                  onClick={() => update(key, -1)}
                ><FiMinus aria-hidden="true" /></button>
                <span aria-live="polite">{value[key]}</span>
                <button
                  type="button"
                  aria-label={`Increase ${itemLabel.toLowerCase()}`}
                  disabled={value[key] >= (key === 'rooms' ? 5 : 8)}
                  onClick={() => update(key, 1)}
                ><FiPlus aria-hidden="true" /></button>
              </div>
            </div>
          ))}
          <button className="guest-done" type="button" onClick={() => setOpen(false)}>DONE</button>
        </div>
      )}
    </div>
  )
}
