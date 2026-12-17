import { useEffect, useRef } from "react";
import { useEditor, useEditorState, EditorContent } from "@tiptap/react";
import { Extension } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import HardBreak from "@tiptap/extension-hard-break";
import { TaskList, TaskItem } from "@tiptap/extension-list";
import { TableKit } from "@tiptap/extension-table";
import { Placeholder } from "@tiptap/extensions";
import { Markdown } from "@tiptap/markdown";
import Icon from "./Icon";

// The formatted ("what you see is what you get") side of MarkdownField,
// with a formatting toolbar (undo/redo, bold, lists, checklists…).
// Loaded on demand: it's the largest part of the app.

// A single newline is a line break when shown (remark-breaks), so write
// Shift+Enter breaks as a plain newline rather than "two spaces + newline".
const LineBreak = HardBreak.extend({ renderMarkdown: () => "\n" });

// Asks for a link address for the selection ("" removes the link).
function editLink(editor) {
  const current = editor.getAttributes("link").href ?? "";
  const href = window.prompt("Link address", current || "https://");
  if (href === null) return true;
  const chain = editor.chain().focus().extendMarkRange("link");
  if (!href.trim() || href.trim() === "https://") chain.unsetLink().run();
  else chain.setLink({ href: href.trim() }).run();
  return true;
}

// Same shortcuts as the raw box (lib/mdShortcuts.js).
const Shortcuts = Extension.create({
  name: "appShortcuts",
  addKeyboardShortcuts() {
    return {
      "Mod-Enter": () => {
        this.editor.view.dom.closest("form")?.requestSubmit();
        return true;
      },
      "Mod-Shift-x": () => this.editor.commands.toggleStrike(),
      "Mod-k": () => editLink(this.editor),
    };
  },
});

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
const key = (k) => (isMac ? `⌘${k}` : `Ctrl+${k}`);

// The formatting buttons. Each: [icon, label, run, isActive?]; null is a gap.
const TOOLS = [
  ["undo", `Undo (${key("Z")})`, (c) => c.undo(), null, (e) => e.can().undo()],
  ["redo", `Redo (${isMac ? "⌘⇧Z" : "Ctrl+Y"})`, (c) => c.redo(), null, (e) => e.can().redo()],
  null,
  ["bold", `Bold (${key("B")})`, (c) => c.toggleBold(), (e) => e.isActive("bold")],
  ["italic", `Italic (${key("I")})`, (c) => c.toggleItalic(), (e) => e.isActive("italic")],
  ["strike", `Strikethrough (${isMac ? "⌘⇧X" : "Ctrl+Shift+X"})`, (c) => c.toggleStrike(), (e) => e.isActive("strike")],
  ["code", `Code (${key("E")})`, (c) => c.toggleCode(), (e) => e.isActive("code")],
  ["link", `Link (${key("K")})`, "link", (e) => e.isActive("link")],
  null,
  ["heading", "Heading", (c) => c.toggleHeading({ level: 3 }), (e) => e.isActive("heading")],
  ["list", "Bulleted list", (c) => c.toggleBulletList(), (e) => e.isActive("bulletList")],
  ["listOrdered", "Numbered list", (c) => c.toggleOrderedList(), (e) => e.isActive("orderedList")],
  ["checklist", "Checklist", (c) => c.toggleTaskList(), (e) => e.isActive("taskList")],
  ["quote", "Quote", (c) => c.toggleBlockquote(), (e) => e.isActive("blockquote")],
  ["codeBlock", "Code block", (c) => c.toggleCodeBlock(), (e) => e.isActive("codeBlock")],
];

function Toolbar({ editor }) {
  // Which buttons are on / usable, updated as the selection moves.
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => TOOLS.map((t) => (t ? [t[3]?.(e) ?? false, t[4]?.(e) ?? true] : null)),
    equalityFn: (a, b) => JSON.stringify(a) === JSON.stringify(b),
  });
  return (
    <div className="rich-toolbar" role="toolbar" aria-label="Formatting"
      // Keep the cursor in the text while clicking buttons.
      onMouseDown={(e) => e.preventDefault()}>
      {TOOLS.map((t, i) => {
        if (!t) return <span key={i} className="rich-sep" aria-hidden="true" />;
        const [icon, label, run] = t;
        const [active, enabled] = state?.[i] ?? [false, true];
        return (
          <button key={icon} type="button" className={`rich-btn ${active ? "on" : ""}`} title={label} aria-label={label}
            aria-pressed={t[3] ? active : undefined} disabled={!enabled}
            onClick={() => (run === "link" ? editLink(editor) : run(editor.chain().focus()).run())}>
            <Icon name={icon} size={16} />
          </button>
        );
      })}
    </div>
  );
}

// Markdown out, trimmed. An empty editor gives "".
const toMarkdown = (editor) => (editor.isEmpty ? "" : editor.getMarkdown().replace(/^\n+/, "").replace(/\s+$/, ""));

export default function RichEditor({ value, onChange, placeholder, ariaLabel, autoFocus }) {
  // The text this editor last produced (or was given), to tell our own
  // changes from new text set by the form (e.g. cleared after adding).
  const last = useRef(value);
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        hardBreak: false,
        link: { openOnClick: false, protocols: ["file"] },
      }),
      LineBreak,
      TaskList,
      TaskItem.configure({ nested: true }),
      TableKit,
      Placeholder.configure({ placeholder: placeholder ?? "" }),
      Markdown.configure({ markedOptions: { gfm: true, breaks: true } }),
      Shortcuts,
    ],
    content: value ?? "",
    contentType: "markdown",
    autofocus: autoFocus ? "end" : false,
    editorProps: {
      attributes: {
        class: "md",
        role: "textbox",
        "aria-multiline": "true",
        ...(ariaLabel ? { "aria-label": ariaLabel } : {}),
      },
    },
    onUpdate: ({ editor: ed }) => {
      const md = toMarkdown(ed);
      last.current = md;
      onChange(md);
    },
  });

  useEffect(() => {
    if (!editor || (value ?? "") === (last.current ?? "")) return;
    last.current = value ?? "";
    editor.commands.setContent(value ?? "", { contentType: "markdown", emitUpdate: false });
  }, [editor, value]);

  return (
    <div className="rich-input has-toolbar">
      {editor && <Toolbar editor={editor} />}
      <EditorContent editor={editor} />
    </div>
  );
}
