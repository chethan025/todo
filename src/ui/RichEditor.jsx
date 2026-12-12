import { useEffect, useRef } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import { Extension } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import HardBreak from "@tiptap/extension-hard-break";
import { TaskList, TaskItem } from "@tiptap/extension-list";
import { TableKit } from "@tiptap/extension-table";
import { Placeholder } from "@tiptap/extensions";
import { Markdown } from "@tiptap/markdown";

// The formatted ("what you see is what you get") side of MarkdownField.
// Loaded on demand: it's the largest part of the app.

// A single newline is a line break when shown (remark-breaks), so write
// Shift+Enter breaks as a plain newline rather than "two spaces + newline".
const LineBreak = HardBreak.extend({ renderMarkdown: () => "\n" });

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
      "Mod-k": () => {
        const current = this.editor.getAttributes("link").href ?? "";
        const href = window.prompt("Link address", current || "https://");
        if (href === null) return true;
        const chain = this.editor.chain().focus().extendMarkRange("link");
        if (!href.trim() || href.trim() === "https://") chain.unsetLink().run();
        else chain.setLink({ href: href.trim() }).run();
        return true;
      },
    };
  },
});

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

  return <EditorContent editor={editor} className="rich-input" />;
}
