import { createRoot } from "react-dom/client";
import "./index.css";
import { loadContent } from "./lib/live-content";

// Content edited in the admin replaces the built-in lists first; the pages are imported after,
// because they build their search indexes from those lists when they load.
loadContent().finally(async () => {
  const { default: App } = await import("./App.tsx");
  createRoot(document.getElementById("root")!).render(<App />);
});
