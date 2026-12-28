import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { loadLook } from "./lib/look";
import "./styles/motion.css";

// The chosen look's stylesheet first (lib/look.js), then the app.
loadLook().finally(() => {
  createRoot(document.getElementById("root")).render(<App />);
});
