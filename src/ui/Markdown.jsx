import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";

// Inline spots (titles, one-line previews) keep only inline formatting;
// block structure such as lists or headings is flattened to its text.
const INLINE = ["strong", "em", "del", "code", "a", "br"];
const INLINE_NO_LINKS = INLINE.filter((t) => t !== "a");

// Links open in a new tab, and clicking one doesn't also open or close the row.
// (react-markdown also passes `node`, which mustn't reach the DOM.)
const withoutNode = (props) => {
  const rest = { ...props };
  delete rest.node;
  return rest;
};
const components = {
  a: (props) => (
    <a {...withoutNode(props)} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} />
  ),
  input: (props) => <input {...withoutNode(props)} disabled />,
};

// Renders user text as Markdown (GitHub style: lists, task lists, tables,
// links, **bold**, `code`…). A single newline is a line break, as typed.
// Raw HTML is never rendered.
// inline: for titles and previews. noLinks: when already inside a link.
export default function Markdown({ text, inline = false, noLinks = false, className = "" }) {
  if (!text) return null;
  if (inline) {
    // One line: newlines become spaces, so a list or heading reads as text.
    const line = text.replace(/\s*\n\s*/g, " ");
    return (
      <span className={`md md-inline ${className}`}>
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={components} unwrapDisallowed
          allowedElements={noLinks ? INLINE_NO_LINKS : INLINE}>
          {line}
        </ReactMarkdown>
      </span>
    );
  }
  return (
    <div className={`md ${className}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]} components={components}>{text}</ReactMarkdown>
    </div>
  );
}
