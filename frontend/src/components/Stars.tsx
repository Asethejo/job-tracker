interface Props {
  value: number;
  onChange?: (value: number) => void;
}

// Read-only when no onChange is given; clicking the current value clears it
export default function Stars({ value, onChange }: Props) {
  if (!onChange) {
    return (
      <span className="stars" aria-label={`Priority ${value} of 5`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} className={`star ${n <= value ? "on" : ""}`}>★</span>
        ))}
      </span>
    );
  }
  return (
    <span className="stars">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          type="button"
          key={n}
          className={`star star-btn ${n <= value ? "on" : ""}`}
          aria-label={`Set priority to ${n}`}
          onClick={() => onChange(n === value ? 0 : n)}
        >
          ★
        </button>
      ))}
    </span>
  );
}
