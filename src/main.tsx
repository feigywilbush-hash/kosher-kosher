import { createRoot } from "react-dom/client";
import "./index.css";
import { loadContent } from "./lib/live-content";

// The app shell downloads while the admin's content loads. Each page's own code (which builds its
// search indexes from the data lists) is imported only when it renders, after the content is in.
const app = import("./App.tsx");
loadContent().finally(async () => {
  const { default: App } = await app;
  createRoot(document.getElementById("root")!).render(<App />);
});
