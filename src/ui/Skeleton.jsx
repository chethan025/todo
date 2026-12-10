export default function Skeleton({ rows = 3 }) {
  return (
    <ul className="list" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => <li key={i} className="skeleton" />)}
    </ul>
  );
}
