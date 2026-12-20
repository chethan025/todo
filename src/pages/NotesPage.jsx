import ProjectNotes from "../ui/ProjectNotes";

// Every note, with or without a project (not those of hidden projects):
// a title, rich-text details, tags and an optional project; pinned notes
// first, drag to reorder, filter by tag or project. #/notes/<id> opens one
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
      <ProjectNotes focusId={param} />
    </div>
  );
}
