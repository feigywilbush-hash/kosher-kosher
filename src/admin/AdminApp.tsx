import { useMemo, useState } from "react";
import { NavLink, Route, Routes } from "react-router-dom";
import { Building2, ClipboardList, FileText, KeyRound, Hotel, Inbox, LayoutDashboard, Menu, MessageCircleQuestion, Newspaper, Package, ShieldCheck, ShoppingCart, Users, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { LogoMark } from "@/components/kasher/LogoMark";
import { AdminProvider, useAdmin } from "./context";
import { createStore } from "./backend";
import { CollectionPage, Dashboard, EditPage, LogPage, RequestPage, RequestsPage, UsersPage } from "./pages";
import type { CollectionId } from "./schema";
import { COLLECTIONS } from "./schema";
import { Login } from "./Login";
import { NewPassword } from "./NewPassword";
import { recovery } from "@/lib/supabase";
import { PageEdit, PagesList } from "./PagesAdmin";

const ICONS: Record<CollectionId, typeof Hotel> = {
  restaurants: Building2,
  hotels: Hotel,
  products: Package,
  supermarkets: ShoppingCart,
  updates: Newspaper,
  qa: MessageCircleQuestion,
  rabbis: Users,
  mashgichim: ShieldCheck,
  pages: FileText,
};

const ORDER: CollectionId[] = ["restaurants", "hotels", "products", "supermarkets", "updates", "qa", "rabbis", "mashgichim"];

function Nav({ onNav }: { onNav: () => void }) {
  const { requests, store } = useAdmin();
  const newCount = (requests ?? []).filter((r) => r.status === "new").length;
  const link = ({ isActive }: { isActive: boolean }) =>
    cn("flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] text-ink hover:bg-white hover:text-ink", isActive && "bg-white font-bold text-blue shadow-sm hover:text-blue");
  return (
    <nav aria-label="ניהול" className="flex flex-col gap-1">
      <NavLink to="/admin" end className={link} onClick={onNav}>
        <LayoutDashboard size={18} /> לוח ראשי
      </NavLink>
      <NavLink to="/admin/requests" className={link} onClick={onNav}>
        <Inbox size={18} /> בקשות
        {newCount > 0 && <span className="ms-auto grid h-6 min-w-6 place-items-center rounded-full bg-accent px-1.5 text-xs font-bold text-white">{newCount}</span>}
      </NavLink>
      <p className="mb-1 mt-5 px-3 text-xs font-bold text-muted">תוכן האתר</p>
      <NavLink to="/admin/pages" className={link} onClick={onNav}>
        <FileText size={18} /> עמודים
      </NavLink>
      {ORDER.map((id) => {
        const c = COLLECTIONS.find((x) => x.id === id)!;
        const Icon = ICONS[id];
        return (
          <NavLink key={id} to={`/admin/c/${id}`} className={link} onClick={onNav}>
            <Icon size={18} /> {c.label}
          </NavLink>
        );
      })}
      <p className="mb-1 mt-5 px-3 text-xs font-bold text-muted">מערכת</p>
      <NavLink to="/admin/log" className={link} onClick={onNav}>
        <ClipboardList size={18} /> יומן שינויים
      </NavLink>
      <NavLink to="/admin/users" className={link} onClick={onNav}>
        <KeyRound size={18} /> משתמשים והרשאות
      </NavLink>
      {store.signOut && (
        <button type="button" onClick={store.signOut} className="flex h-11 cursor-pointer items-center gap-3 rounded-xl border-0 bg-transparent px-3 text-start text-[15px] text-muted hover:bg-white hover:text-ink">
          יציאה
        </button>
      )}
    </nav>
  );
}

function Shell() {
  const { store } = useAdmin();
  const [open, setOpen] = useState(false);
  return (
    <div dir="rtl" lang="he" className="min-h-screen bg-paper text-ink">
      <aside className={cn("fixed inset-y-0 start-0 z-50 w-[260px] overflow-y-auto border-e border-ink/[.08] bg-[#E6EBF7] p-4 transition-transform md:translate-x-0", open ? "translate-x-0" : "translate-x-full")}>
        <div className="mb-6 flex items-center gap-2 px-2 pt-1">
          <LogoMark className="h-9 w-9 text-deep" />
          <span className="flex flex-col leading-none">
            <span className="font-display text-[24px]">
              כשר <span className="text-blue">כשר</span>
            </span>
            <span className="mt-0.5 text-xs text-muted">ניהול האתר</span>
          </span>
          <button type="button" aria-label="סגירת התפריט" onClick={() => setOpen(false)} className="ms-auto grid h-10 w-10 cursor-pointer place-items-center rounded-full border-0 bg-transparent md:hidden">
            <X size={20} />
          </button>
        </div>
        <Nav onNav={() => setOpen(false)} />
      </aside>
      {open && <div className="fixed inset-0 z-40 bg-ink/30 md:hidden" onClick={() => setOpen(false)} />}

      <div className="md:ps-[260px]">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-ink/[.06] bg-paper/90 px-5 py-3 backdrop-blur">
          <button type="button" aria-label="תפריט" onClick={() => setOpen(true)} className="grid h-10 w-10 cursor-pointer place-items-center rounded-full border-0 bg-white md:hidden">
            <Menu size={20} />
          </button>
          <span className="text-[13px] text-muted">
            {store.label}
          </span>
          <span className="flex-1" />
          <a href={import.meta.env.BASE_URL} target="_blank" rel="noreferrer" className="text-sm font-bold">
            לצפייה באתר ←
          </a>
        </header>
        <main className="mx-auto max-w-[980px] px-5 py-8">
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="requests" element={<RequestsPage />} />
            <Route path="requests/:rid" element={<RequestPage />} />
            <Route path="c/:cid" element={<CollectionPage />} />
            <Route path="c/:cid/:iid" element={<EditPage />} />
            <Route path="pages" element={<PagesList />} />
            <Route path="pages/:pid" element={<PageEdit />} />
            <Route path="log" element={<LogPage />} />
            <Route path="users" element={<UsersPage />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function AdminApp() {
  const [session, setSession] = useState(0);
  const store = useMemo(() => createStore(() => setSession((n) => n + 1)), []);
  void session;
  if (recovery.active && (store as { isReady?: () => boolean }).isReady?.()) return <NewPassword onDone={() => setSession((n) => n + 1)} />;
  if (store.needsLogin?.()) {
    const s = store as { isReady?: () => boolean; isDenied?: () => boolean; email?: string };
    if (s.isReady?.() === false) return null;
    return <Login store={store} denied={s.isDenied?.() ? s.email : undefined} />;
  }
  return (
    <AdminProvider store={store}>
      <Shell />
    </AdminProvider>
  );
}
