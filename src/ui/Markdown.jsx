import { Children, cloneElement, isValidElement, useState } from "react";
import ReactMarkdown, { defaultUrlTransform } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";
import { toggleTaskAt } from "../lib/markdown";

// Inline spots (titles, one-line previews) keep only inline formatting;
// block structure such as lists or headings is flattened to its text.
const INLINE = ["strong", "em", "del", "code", "a", "br"];
const INLINE_NO_LINKS = INLINE.filter((t) => t !== "a");

// react-markdown also passes `node`, which mustn't reach the DOM.
const withoutNode = (props) => {
  const rest = { ...props };
  delete rest.node;
  return rest;
};

const stop = (e) => e.stopPropagation();

// Keep file:// links (normally stripped) so they can be copied; anything
// else unsafe (javascript: …) is still removed.
const urlTransform = (url) => (/^file:/i.test(url) ? url : defaultUrlTransform(url));

// Bare file:///… paths become links, like bare https:// ones do.
const linkFilePaths = (text) => text.replace(/(^|[\s(])(file:\/\/\/[^\s)<>]+)/gi, "$1<$2>");

const toast = (detail) => window.dispatchEvent(new CustomEvent("app:toast", { detail }));

// Browsers don't let a website open files on your computer, so a file://
// link copies itself instead, to paste into the address bar.
function FileLink({ href, children }) {
  return (
    <a href={href} className="file-link" title="Websites can't open files on your computer. Click to copy the link, then paste it into your browser's address bar."
      onClick={async (e) => {
        e.preventDefault();
        e.stopPropagation();
        try {
          await navigator.clipboard.writeText(href);
          toast("File link copied. Paste it into your browser's address bar to open it.");
        } catch {
          toast(`Websites can't open files on your computer. Copy this link: ${href}`);
        }
      }}>
      {children}
    </a>
  );
}

const baseComponents = {
  // Links open in a new tab, and clicking one doesn't also open or close the row.
  // A link whose address was removed as unsafe shows as plain text.
  a: (props) => {
    const { href, children } = props;
    if (!href) return <span className="dead-link">{children}</span>;
    if (/^file:/i.test(href)) return <FileLink href={href}>{children}</FileLink>;
    return <a {...withoutNode(props)} target="_blank" rel="noopener noreferrer" onClick={stop} />;
  },
  input: (props) => <input {...withoutNode(props)} disabled />,
};

// Renders user text as Markdown (GitHub style: lists, task lists, tables,
// links, **bold**, `code`…). A single newline is a line break, as typed.
// Raw HTML is never rendered.
// inline: for titles and previews. noLinks: when already inside a link.
// onChange(newText) → Promise<boolean>: makes "- [ ]" checkboxes tickable;
// the new text shows straight away and goes back if saving fails.
export default function Markdown({ text, inline = false, noLinks = false, className = "", onChange }) {
  const [local, setLocal] = useState(null);
  if (!text) return null;

  if (inline) {
    // One line: newlines become spaces, so a list or heading reads as text.
    const line = text.replace(/\s*\n\s*/g, " ");
    return (
      <span className={`md md-inline ${className}`}>
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={baseComponents} urlTransform={urlTransform} unwrapDisallowed
          allowedElements={noLinks ? INLINE_NO_LINKS : INLINE}>
          {linkFilePaths(line)}
        </ReactMarkdown>
      </span>
    );
  }

  const shown = local && local.base === text ? local.value : text;
  const toggle = async (offset) => {
    const next = toggleTaskAt(shown, offset);
    if (next == null) return;
    setLocal({ base: text, value: next });
    if (!(await onChange(next))) setLocal(null);
  };

  const components = !onChange ? baseComponents : {
    ...baseComponents,
    li: ({ node, className: liClass, children, ...props }) => {
      const offset = node?.position?.start?.offset;
      if (!liClass?.includes("task-list-item") || offset == null) {
        return <li className={liClass} {...props}>{children}</li>;
      }
      return (
        <li className={`${liClass} tickable`} {...props}>
          {Children.map(children, (c) =>
            isValidElement(c) && c.props.type === "checkbox"
              ? cloneElement(c, {
                disabled: false,
                readOnly: false,
                "aria-label": c.props.checked ? "Mark not done" : "Mark done",
                onClick: stop,
                onChange: () => toggle(offset),
              })
              : c)}
        </li>
      );
    },
    input: (props) => <input {...withoutNode(props)} />,
  };

  return (
    <div className={`md ${className}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]} components={components} urlTransform={urlTransform}>
        {linkFilePaths(shown)}
      </ReactMarkdown>
    </div>
  );
}
