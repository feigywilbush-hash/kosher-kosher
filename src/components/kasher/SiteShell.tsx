import type { ReactNode } from "react";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { A11yWidget } from "./A11yWidget";
import { lang, langInfo } from "@/i18n";

export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div dir={langInfo.dir} lang={lang} className="relative min-h-[100dvh] overflow-x-clip bg-paper font-body text-ink">
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <A11yWidget />
    </div>
  );
}
