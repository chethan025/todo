// A failed load is logged and the current list is kept.
export function logLoadError(what, error) {
  console.error(`Failed to load ${what}:`, error);
}

// A failed change is logged and shown, so it doesn't look like it was saved.
export function reportSaveError(what, error) {
  console.error(`Failed to ${what}:`, error);
  window.alert(`Couldn't ${what}: ${error.message}`);
}
