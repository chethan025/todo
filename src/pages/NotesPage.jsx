import { notes } from "../lib/api";
import ProjectNotes from "../ui/ProjectNotes";

// Notes that don't belong to a project: a title and optional details
// (rich text), pinned notes first, drag to reorder. #/notes/<id> opens one
// (e.g. from search).
export default function NotesPage({ param }) {
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">Anything</p>
          <h1>Notes</h1>
          <p className="muted">Ideas, meeting notes and anything else worth keeping.</p>
        </div>
      </div>
      <ProjectNotes api={notes} focusId={param} />
    </div>
  );
}
