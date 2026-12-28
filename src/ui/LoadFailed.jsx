// In place of a list whose first load didn't work. An empty list would say
// there is nothing.
// loader: what useLoader returned
export default function LoadFailed({ loader }) {
  return (
    <p className="muted small load-failed" role="alert">
      Couldn't load this. <button type="button" className="link-btn" onClick={loader.reload}>Try again</button>
    </p>
  );
}
