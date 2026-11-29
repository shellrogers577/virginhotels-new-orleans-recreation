export default function DatePicker({ label, value, min, onChange, error }) {
  return (
    <label className={`date-field${error ? ' has-error' : ''}`}>
      <span className="field-label">{label}</span>
      <input
        type="date"
        value={value}
        min={min}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${label.toLowerCase()}-error` : undefined}
        required
      />
      {error && <span className="field-error" id={`${label.toLowerCase()}-error`}>{error}</span>}
    </label>
  )
}
