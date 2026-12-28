// Brim's bento grids (Settings → Brim → Layout): the parts of Today as tiles.
// Each layout is rows of columns, and a column is a stack of tiles that
// stretches to its neighbours' height, so the grid has no holes whatever is
// in it. On phones it's one stack, in this order.
const LAYOUTS = {
  bento: [
    [["glass", "countdowns"], ["today"]],
    [["soon"], ["reminders"], ["events"]],
  ],
  mosaic: [
    [["glass", "countdowns"], ["today", "events"], ["soon", "reminders"]],
  ],
  banner: [
    [["glass"], ["countdowns"]],
    [["today"], ["soon", "events"], ["reminders"]],
  ],
};

export default function BrimGrid({ layout, parts, starred }) {
  return (
    <div className={`brim brim-grid is-${layout}`}>
      {LAYOUTS[layout].map((row, i) => (
        <div key={i} className="brim-row">
          {row.map((stack) => (
            <div key={stack[0]} className="brim-stack">
              {stack.map((name) => <div key={name} className={`brim-tile is-${name}`}>{parts[name]}</div>)}
            </div>
          ))}
        </div>
      ))}
      {starred}
    </div>
  );
}
