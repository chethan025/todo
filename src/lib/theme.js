// Light or dark theme, remembered in localStorage. index.html applies the
// saved theme before the app loads, so the page doesn't flash.
const KEY = "theme";

export function currentTheme() {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

export function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "light" ? "#f4f4f7" : "#0a0a0c");
  try { localStorage.setItem(KEY, theme); } catch { /* private mode */ }
  window.dispatchEvent(new Event("app:theme"));
}
