// A project's colour and icon (projects.color / projects.icon), chosen in
// the project form so projects are easy to tell apart. Colours are
// mid-tones that read on both themes.
export const PROJECT_COLORS = [
  { value: "indigo", label: "Indigo", hex: "#6366f1" },
  { value: "blue", label: "Blue", hex: "#3b82f6" },
  { value: "teal", label: "Teal", hex: "#14b8a6" },
  { value: "green", label: "Green", hex: "#22c55e" },
  { value: "amber", label: "Amber", hex: "#f59e0b" },
  { value: "orange", label: "Orange", hex: "#f97316" },
  { value: "red", label: "Red", hex: "#ef4444" },
  { value: "pink", label: "Pink", hex: "#ec4899" },
  { value: "slate", label: "Slate", hex: "#64748b" },
];

export const PROJECT_ICONS = ["folder", "briefcase", "home", "book", "code", "rocket", "heart", "cart", "music", "bolt", "sparkle", "chart"];

export const projectColor = (p) => PROJECT_COLORS.find((c) => c.value === p?.color)?.hex ?? "var(--muted)";
export const projectIcon = (p) => (PROJECT_ICONS.includes(p?.icon) ? p.icon : "folder");
