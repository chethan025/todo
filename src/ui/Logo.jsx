// The "#todo" mark from public/todo.png, drawn in CSS so it stays sharp
// and sits cleanly on the dark header.
export default function Logo() {
  return (
    <a className="logo" href="#/dashboard" aria-label="todo — dashboard">
      <span className="logo-mark" aria-hidden="true">
        <span className="logo-hash">#</span>todo
      </span>
    </a>
  );
}
