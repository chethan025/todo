import Icon from "./Icon";

// The grip used to drag an item in a useSortable list.
export default function DragHandle({ start, keyDown, id, label }) {
  return (
    <button type="button" className="drag-handle" data-sort-id={id}
      aria-label={`Move ${label ? `"${label}"` : "item"} (drag, or use the arrow keys)`} title="Drag to reorder"
      onPointerDown={(e) => start(e, id)}
      onKeyDown={(e) => keyDown(e, id)}
      onClick={(e) => e.stopPropagation()}>
      <Icon name="grip" size={16} filled />
    </button>
  );
}
