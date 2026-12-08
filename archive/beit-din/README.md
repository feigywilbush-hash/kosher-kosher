# עמוד בית הדין (שמור לשימוש עתידי)

העמוד הוסר מאתר כשר כשר ונשמר כאן כדי לשמש באתר אחר. הקבצים כאן לא נבנים ולא מופיעים באתר.

## איך מחזירים אותו לאתר (React + Tailwind, אותו מבנה תיקיות)
1. מעתיקים את `src/components/kasher/beit-din/` ואת `src/pages/BeitDin.tsx` לאותם מקומות ב-`src`.
2. מוסיפים ב-`App.tsx`:
   `import BeitDinPage from "./pages/BeitDin";`
   `<Route path="/beit-din" element={<BeitDinPage />} />`
3. מוסיפים קישור בתפריט (`NAV` ב-`src/components/kasher/data.ts`): `{ label: "בית הדין", href: "/beit-din" }`.

העמוד משתמש ברכיבים המשותפים של האתר: `SiteShell`, `SiteLink`, `useKasherMotion`, `cn`, וב-lucide-react.
