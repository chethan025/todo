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

// HTML typed into a title or note shows as the text you typed. By default
// Markdown drops anything that looks like a tag, so "<b>Shop</b>" or
// "<script>…</script>" lost words or showed nothing at all. This turns
// every HTML node back into plain text (React escapes it); nothing is ever
// rendered as HTML.
function remarkHtmlAsText() {
  const walk = (node) => {
    if (!node.children) return;
    node.children = node.children.map((child) => {
      if (child.type !== "html") { walk(child); return child; }
      const text = { type: "text", value: child.value, position: child.position };
      // A block of HTML sits where paragraphs go, so it becomes one.
      return node.type === "root" || node.type === "listItem" || node.type === "blockquote"
        ? { type: "paragraph", children: [text], position: child.position }
        : text;
    });
  };
  return walk;
}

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

const isBox = (c) => isValidElement(c) && c.props.type === "checkbox";
const isList = (c) => isValidElement(c) && (c.type === "ul" || c.type === "ol");

// The checkbox of a checklist item, and its children without it. In a
// "loose" list (items separated by blank lines) the box is inside the
// item's first paragraph instead of directly in the item.
function splitBox(children) {
  const list = Children.toArray(children);
  const i = list.findIndex(isBox);
  if (i >= 0) return [list[i], list.filter((_, j) => j !== i)];
  const p = list.findIndex((c) => isValidElement(c) && c.type === "p");
  if (p >= 0) {
    const inner = Children.toArray(list[p].props.children);
    const k = inner.findIndex(isBox);
    if (k >= 0) {
      const rest = [...list];
      rest[p] = cloneElement(list[p], {}, inner.filter((_, j) => j !== k));
      return [inner[k], rest];
    }
  }
  return [null, list];
}

// A checklist item: the box, then its text, then any nested list below
// (not beside) it. The text is wrapped so that ticking strikes through
// only this item, not the sub-items under it.
function TaskItem({ className, box, children, ...props }) {
  const parts = [];
  let text = [];
  const flush = () => {
    if (text.some((c) => typeof c !== "string" || c.trim())) {
      parts.push(<div key={`t${parts.length}`} className="task-text">{text}</div>);
    }
    text = [];
  };
  Children.toArray(children).forEach((c) => {
    if (isList(c)) { flush(); parts.push(c); } else text.push(c);
  });
  flush();
  return (
    <li className={className} {...props}>
      {box}
      {parts}
    </li>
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
  li: ({ node, className, children, ...props }) => {
    void node;
    if (!className?.includes("task-list-item")) return <li className={className} {...props}>{children}</li>;
    const [box, rest] = splitBox(children);
    return <TaskItem className={className} box={box} {...props}>{rest}</TaskItem>;
  },
};

// Renders user text as Markdown (GitHub style: lists, task lists, tables,
// links, **bold**, `code`…). A single newline is a line break, as typed.
// Raw HTML is never rendered: it shows as the text that was typed.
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
        <ReactMarkdown remarkPlugins={[remarkGfm, remarkHtmlAsText]} components={baseComponents} urlTransform={urlTransform} unwrapDisallowed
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
      const [box, rest] = splitBox(children);
      return (
        <TaskItem className={`${liClass} tickable ${box?.props.checked ? "checked" : ""}`} {...props}
          box={box && cloneElement(box, {
            disabled: false,
            readOnly: false,
            "aria-label": box.props.checked ? "Mark not done" : "Mark done",
            onClick: stop,
            onChange: () => toggle(offset),
          })}>
          {rest}
        </TaskItem>
      );
    },
    input: (props) => <input {...withoutNode(props)} />,
  };

  return (
    <div className={`md ${className}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks, remarkHtmlAsText]} components={components} urlTransform={urlTransform}>
        {linkFilePaths(shown)}
      </ReactMarkdown>
    </div>
  );
}
