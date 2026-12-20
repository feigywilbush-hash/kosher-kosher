import { createRoot } from "react-dom/client";
import "./index.css";
import { loadContent } from "./lib/live-content";
import { loadLang } from "./i18n";
import { applyA11y } from "./lib/a11y";

// The visitor's accessibility choices apply before the page draws, so it does not jump.
applyA11y();

// The app shell downloads while the admin's content (and, outside Hebrew, the language's dictionary)
// loads. Each page's own code (which builds its search indexes from the data lists) is imported only
// when it renders, after the content is in.
const app = import("./App.tsx");
Promise.allSettled([loadContent(), loadLang()]).finally(async () => {
  const { default: App } = await app;
  createRoot(document.getElementById("root")!).render(<App />);
});
