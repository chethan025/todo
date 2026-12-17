// A todo's workflow status. null/"" = none. Each has its own colour
// (.st-<value> in app.css).
export const STATUSES = [
  { value: "overview", label: "Overview" },
  { value: "discussion", label: "Discussion" },
  { value: "build", label: "Build" },
  { value: "test", label: "Test" },
  { value: "debug", label: "Debug" },
  { value: "review", label: "Review" },
  { value: "approved", label: "Approved" },
  { value: "ongoing", label: "Ongoing" },
  { value: "completed", label: "Completed" },
  { value: "launched", label: "Launched" },
];

export const statusLabel = (value) => STATUSES.find((s) => s.value === value)?.label ?? "";
