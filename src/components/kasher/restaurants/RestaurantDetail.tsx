import { sendRequest, SEND_ERROR } from "@/lib/send-request";
import { Consent } from "../Consent";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, Clock, FileCheck2, Flag, Globe, MapPin, Phone, Share2, ShoppingBag, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { useKasherMotion } from "@/hooks/use-kasher-motion";
import type { Restaurant } from "@/data/restaurants";
import { WhatsAppIcon } from "../icons/WhatsAppIcon";
import { SiteLink } from "../SiteLink";
import { RestaurantMap } from "./RestaurantMap";
import { restaurantPoint } from "./geo";
import { RestaurantImage } from "./RestaurantImage";
import { RestaurantCard } from "./RestaurantCard";
import { AUTHORITY_LABEL, TypeTag } from "./tags";
import { nearbyRestaurants, restaurantPath } from "./paths";
import { presetDirectoryCountry } from "./Directory";
import { t, tf } from "@/i18n";

const fmtDate = (iso: string) => {
  const d = new Date(iso);
  return isNaN(+d) ? iso : d.toLocaleDateString("he-IL", { day: "numeric", month: "numeric", year: "numeric" });
};
const isPast = (iso: string) => {
  const d = new Date(iso);
  return !isNaN(+d) && d.getTime() < Date.now() - 864e5;
};

/** The admin stores a phone number; older items hold a full wa.me link. */
const waLink = (v: string) => (/^https?:/.test(v) ? v : `https://wa.me/${v.replace(/\D/g, "").replace(/^0/, "972")}`);

type Action = { href: string; label: string; Icon: typeof MapPin; primary?: boolean; ltr?: boolean; brand?: string };
const actionsFor = (r: Restaurant) =>
  [
    r.maps && { href: r.maps, label: "ניווט למסעדה", Icon: MapPin, primary: true },
    r.whatsapp && { href: waLink(r.whatsapp), label: "וואטסאפ", Icon: WhatsAppIcon as unknown as typeof MapPin },
    r.wolt && { href: r.wolt, label: "הזמנה בוולט", Icon: ShoppingBag, brand: "border-[#009DE0] bg-[#009DE0] text-white hover:border-[#0089C4] hover:bg-[#0089C4] hover:text-white" },
    r.phone && { href: `tel:${r.phone.replace(/[^\d+]/g, "")}`, label: r.phone, Icon: Phone, ltr: true },
    r.website && { href: r.website, label: "אתר המסעדה", Icon: Globe },
  ].filter(Boolean) as Action[];

const digits = (p: string) => p.replace(/[^\d]/g, "");

/**
 * The mashgiach on site. Names and direct lines are being collected, so until they arrive
 * the card keeps their place and says the details are coming (fill mashgiach / mashgiachPhone in the data).
 */
function MashgiachContact({ r }: { r: Restaurant }) {
  const phone = r.mashgiachPhone ? digits(r.mashgiachPhone) : "";
  const [open, setOpen] = useState(false);
  const btn = "inline-flex h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-[15px] font-bold transition-[background,color] duration-[250ms]";
  return (
    <div className="relative mt-6 rounded-[20px] bg-white p-4 cmp:p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3.5">
          <span aria-hidden="true" className="grid h-12 w-12 flex-none place-items-center rounded-full bg-paper text-blue">
            <UserRound size={22} strokeWidth={1.8} />
          </span>
          <div className="min-w-0">
            <div className="text-[13px] text-muted">{t("משגיח אחראי")}</div>
            <div className={cn("mt-1.5 truncate text-[17px]", r.mashgiach ? "font-bold" : "text-muted")}>{r.mashgiach || t("הפרטים יעודכנו בקרוב")}</div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {phone && (
            <>
              <a href={`https://wa.me/${phone}`} target="_blank" rel="noopener noreferrer" className={cn(btn, "bg-ink text-white hover:bg-blue hover:text-white")}>
                <WhatsAppIcon size={17} aria-hidden="true" />
                {t("וואטסאפ למשגיח")}
              </a>
              <a href={`tel:+${phone}`} className={cn(btn, "border-[1.5px] border-ink text-ink hover:bg-ink hover:text-white")}>
                <Phone size={17} strokeWidth={2} aria-hidden="true" />
                <span className="[direction:ltr]">{t(r.mashgiachPhone)}</span>
              </a>
            </>
          )}
          {r.mashgiach ? (
            <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={cn(btn, "border-[1.5px] border-ink bg-transparent text-ink hover:bg-ink hover:text-white")}>
              {open ? t("סגירה") : t("הודעה למשגיח")}
            </button>
          ) : (
            !phone && (
              <SiteLink to="/qa#ask" className={cn(btn, "border-[1.5px] border-ink text-ink hover:bg-ink hover:text-white")}>
                {t("שאלה למשגיח")}
              </SiteLink>
            )
          )}
        </div>
      </div>
      {open && <MessageMashgiach r={r} />}
    </div>
  );
}

/** A visitor's message to the restaurant's mashgiach. It reaches him in his own area (/mashgiach), where he answers. */
function MessageMashgiach({ r }: { r: Restaurant }) {
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");
  const input =
    "h-12 w-full rounded-[14px] border-[1.5px] border-ink/50 bg-white px-4 text-base text-ink outline-none transition-[border-color] hover:border-ink focus:border-blue";
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.reportValidity()) return;
    if (!(form.elements.namedItem("phone") as HTMLInputElement).value && !(form.elements.namedItem("email") as HTMLInputElement).value)
      return setErr("השאירו טלפון או אימייל, כדי שהמשגיח יוכל לענות");
    setErr("");
    setSending(true);
    try {
      await sendRequest("contact", form, "name");
      setSent(true);
    } catch {
      setErr(t(SEND_ERROR));
    } finally {
      setSending(false);
    }
  };
  if (sent)
    return (
      <p role="status" className="mb-0 mt-5 rounded-[14px] bg-paper px-5 py-4 text-base text-ink">
        {t("ההודעה נשלחה למשגיח. הוא יחזור אליכם בטלפון או במייל שהשארתם.")}
      </p>
    );
  return (
    <form onSubmit={submit} noValidate className="mt-5 grid grid-cols-1 gap-3 border-t border-ink/10 pt-5 cmp:grid-cols-3">
      <input type="hidden" name="restaurantId" value={r.id} />
      <input type="hidden" name="restaurant" value={r.name} />
      <input type="hidden" name="mashgiach" value={r.mashgiach} />
      <label className="flex flex-col gap-1.5 text-sm font-bold cmp:col-span-3">
        {t("ההודעה")} <span className="sr-only">{t("(חובה)")}</span>
        <textarea name="message" required rows={3} placeholder={t("מה תרצו לשאול או לעדכן?")} className={cn(input, "h-auto resize-y py-3 font-normal leading-[1.6]")} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        {t("שם")}
        <input name="name" autoComplete="name" className={cn(input, "font-normal")} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        {t("טלפון / וואטסאפ")}
        <input name="phone" type="tel" autoComplete="tel" dir="ltr" className={cn(input, "text-right font-normal")} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        {t("אימייל")}
        <input name="email" type="email" autoComplete="email" dir="ltr" className={cn(input, "text-right font-normal")} />
      </label>
      <Consent />
      <div className="flex flex-wrap items-center gap-4 cmp:col-span-3">
        <button type="submit" disabled={sending} className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-full border-0 bg-accent px-6 text-base text-white hover:bg-accent-hover disabled:opacity-60">
          {sending ? t("שולח…") : t("שליחה למשגיח")} <span aria-hidden="true">{t("←")}</span>
        </button>
        {err && <p role="alert" className="m-0 text-sm font-bold text-accent">{t(err)}</p>}
      </div>
    </form>
  );
}

function ActionLink({ a, className }: { a: Action; className?: string }) {
  return (
    <a
      href={a.href}
      target={a.href.startsWith("http") ? "_blank" : undefined}
      rel="noopener noreferrer"
      className={cn(
        "inline-flex h-[52px] items-center justify-center gap-2.5 rounded-full px-[22px] text-base font-bold transition-[background,color,border-color] duration-[250ms]",
        a.primary
          ? "bg-accent text-white hover:bg-accent-hover hover:text-white"
          : a.brand
            ? cn("border-[1.5px]", a.brand)
            : "border-[1.5px] border-ink text-ink hover:bg-ink hover:text-white",
        className,
      )}
    >
      <a.Icon size={18} strokeWidth={2} aria-hidden="true" />
      <span className={a.ltr ? "[direction:ltr]" : undefined}>{t(a.label)}</span>
    </a>
  );
}

/** Native share sheet on phones; copies the link elsewhere. */
function ShareButton({ r }: { r: Restaurant }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: r.name, text: tf("{a}, {b}: מסעדה כשרה באתר כשר כשר", { a: t(r.name), b: t(r.city) }), url });
      } catch {
        /* dismissed */
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      window.prompt("העתיקו את הקישור:", url);
    }
  };
  return (
    <button
      type="button"
      onClick={share}
      className="inline-flex h-[52px] cursor-pointer items-center justify-center gap-2.5 rounded-full border-[1.5px] border-[#137A3E] bg-[#137A3E] px-[22px] text-base font-bold text-white transition-[background,border-color] duration-[250ms] hover:border-[#0F6632] hover:bg-[#0F6632]"
    >
      {copied ? <Check size={18} strokeWidth={2} aria-hidden="true" /> : <Share2 size={18} strokeWidth={2} aria-hidden="true" />}
      <span aria-live="polite">{copied ? t("הקישור הועתק") : t("שיתוף")}</span>
    </button>
  );
}

/** A dotted "label .... value" line, as on the kashrut certificate. */
function Row({ k, v, tone }: { k: string; v: string; tone?: "warn" }) {
  return (
    <div className="flex items-baseline gap-2 py-[14px] text-base">
      <dt className="flex-none text-muted">{t(k)}</dt>
      <span aria-hidden="true" className="min-w-[24px] flex-1 -translate-y-1 border-b-[1.5px] border-dotted border-ink/25" />
      <dd className={cn("m-0 text-end font-bold", tone === "warn" && "text-meat")}>{t(v)}</dd>
    </div>
  );
}

export function RestaurantDetail({ r }: { r: Restaurant }) {
  useKasherMotion();
  const navigate = useNavigate();
  const vaad = r.authority === "vaad";
  const reviewing = r.status === "בבדיקה";
  const expired = !!r.certValidUntil && isPast(r.certValidUntil);
  const actions = actionsFor(r);
  const nearby = nearbyRestaurants(r);
  const sameCity = nearby.length > 0 && nearby.every((x) => x.city === r.city);

  const certRows = [
    { k: "סטטוס", v: reviewing ? "בבדיקה" : "פעיל", tone: reviewing ? ("warn" as const) : undefined },
    { k: "רמת כשרות", v: r.level },
    { k: "סוג", v: r.type },
    { k: "גוף מפקח", v: r.supervisor },
    { k: "הרב האחראי", v: r.rabbi },
    // The mashgiach has his own contact card below the list.
    { k: "סוג פיקוח", v: r.supervisionType },
    { k: "תעודה בתוקף עד", v: r.certValidUntil && fmtDate(r.certValidUntil) + (expired ? " (פג תוקף)" : ""), tone: expired ? ("warn" as const) : undefined },
  ].filter((x) => x.v);

  const visit = [
    { Icon: MapPin, k: "כתובת", v: r.address || `${t(r.city)}, ${t(r.country)}` },
    r.hours && { Icon: Clock, k: "שעות פתיחה", v: r.hours },
    r.phone && { Icon: Phone, k: "טלפון", v: r.phone, ltr: true },
  ].filter(Boolean) as { Icon: typeof MapPin; k: string; v: string; ltr?: boolean }[];

  const toCountry = () => {
    presetDirectoryCountry(r.country);
    navigate("/restaurants");
  };

  return (
    <>
      <section data-screen-label="Restaurant" className="relative bg-white pt-24 cmp:bg-transparent cmp:px-[2.5vw]">
        <div className="bg-white px-[clamp(20px,4.6vw,80px)] pb-[clamp(48px,6vw,96px)] pt-[clamp(28px,3.6vw,56px)] cmp:rounded-[32px]">
          <nav aria-label={t("פירורי לחם")} data-hero-in="0" className="flex min-w-0 items-center gap-2 text-sm text-muted">
            <SiteLink to="/" className="flex-none text-muted hover:text-blue">
              {t("דף הבית")}
            </SiteLink>
            <span aria-hidden="true">/</span>
            <SiteLink to="/restaurants" className="flex-none text-muted hover:text-blue">
              {t("מסעדות כשרות")}
            </SiteLink>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="truncate text-ink">
              {t(r.name)}
            </span>
          </nav>

          {/* Hero: name, what kind of place, and the next step */}
          <div className="mt-[clamp(24px,3.4vw,56px)] grid items-center gap-x-[clamp(32px,4.4vw,80px)] gap-y-8 dsk:grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)]">
            <div className="min-w-0">
              <div data-hero-in="0" className="inline-flex items-center gap-2 text-[15px] text-muted">
                <MapPin size={16} strokeWidth={2} aria-hidden="true" className="text-accent" />
                {t(r.city)}, {t(r.country)}
              </div>
              <h1 className="mb-0 mt-4 font-display text-[clamp(52px,6.6vw,116px)] font-normal leading-[.92] [text-wrap:balance]">
                <span className="block overflow-hidden pb-[.08em]">
                  <span data-line className="block">
                    {t(r.name)}
                  </span>
                </span>
              </h1>

              <div data-hero-in="100" className="mt-6 flex flex-wrap items-center gap-2">
                <TypeTag type={r.type} />
                <span className={cn("inline-flex h-8 items-center gap-2 rounded-full px-3.5 text-sm", vaad ? "bg-tint text-ink" : "bg-paper text-ink")}>
                  <span className={cn("h-[7px] w-[7px] rounded-full", vaad ? "bg-accent" : "bg-blue")} />
                  {t(AUTHORITY_LABEL[r.authority])}
                </span>
                {r.level === "מהדרין" && <span className="inline-flex h-8 items-center rounded-full bg-dairy-bg px-3.5 text-sm font-bold text-blue">{t("מהדרין")}</span>}
                {reviewing && <span className="inline-flex h-8 items-center rounded-full bg-meat-bg px-3.5 text-sm font-bold text-meat">{t("בבדיקה")}</span>}
              </div>

              {reviewing && (
                <p data-hero-in="150" role="note" className="mb-0 mt-5 max-w-[560px] rounded-2xl bg-meat-bg px-4 py-3 text-base leading-[1.55] text-meat">
                  {t("העסק נמצא כרגע בבדיקה. מומלץ לוודא את סטטוס הכשרות לפני הביקור.")}
                </p>
              )}
              {r.description && (
                <p data-hero-in="200" className="mb-0 mt-6 max-w-[600px] text-[clamp(17px,1.3vw,20px)] leading-[1.65] text-muted [text-wrap:pretty]">
                  {t(r.description)}
                </p>
              )}

              <div data-hero-in="300" className="mt-8 flex flex-wrap gap-2.5">
                {actions.map((a) => (
                  <ActionLink key={a.label} a={a} />
                ))}
                <ShareButton r={r} />
              </div>
            </div>

            <div data-hero-in="150" className="relative order-first dsk:order-none">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[28px] dsk:aspect-[5/4]">
                <RestaurantImage r={r} />
              </div>
              {vaad && (
                <span className="absolute start-4 top-4 inline-flex h-8 items-center gap-2 rounded-full bg-white px-3.5 text-[13px] text-ink shadow-[0_8px_24px_-10px_rgba(12,23,51,.45)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                  {t("בפיקוח פעיל של ועד רבני אירופה")}
                </span>
              )}
            </div>
          </div>

          {/* Certificate + how to get there */}
          <div className="mt-[clamp(48px,6vw,96px)] grid gap-[clamp(14px,1.6vw,24px)] dsk:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)]">
            <div data-reveal className="relative overflow-hidden rounded-[28px] bg-paper p-[clamp(22px,3vw,48px)]">
              {/* Faint seal in the corner, like the stamp on a paper certificate. */}
              <div className="relative flex items-start justify-between gap-6">
                <div>
                  <div className="text-sm text-muted">{vaad ? t("תעודת הכשרות") : t("פרטי ההמלצה")}</div>
                  <h2 className="m-0 mt-2 font-display text-[clamp(34px,3vw,48px)] font-normal leading-none">{t("פרטי הכשרות")}</h2>
                </div>
                {/* Same "כשר" stamp as the dish card in the home page hero. */}
                <span
                  aria-hidden="true"
                  className="relative flex h-[88px] w-[88px] flex-none -rotate-12 flex-col items-center justify-center rounded-full bg-accent text-white shadow-[0_16px_30px_-10px_rgba(208,65,40,.7)]"
                >
                  <span className="absolute inset-1.5 rounded-full border border-dashed border-white/75" />
                  <span className="font-display text-[32px] leading-none">{t("כשר")}</span>
                </span>
              </div>
              <dl className="relative m-0 mt-6">
                {certRows.map((row) => (
                  <Row key={row.k} {...row} />
                ))}
              </dl>
              <MashgiachContact r={r} />
              {r.certImg && (
                <a
                  href={r.certImg}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative mt-5 inline-flex items-center gap-2 text-base font-bold text-blue hover:text-accent"
                >
                  <FileCheck2 size={18} strokeWidth={2} aria-hidden="true" />
                  {t("צפייה בתעודת הכשרות")}
                </a>
              )}
              <p className="relative mb-0 mt-5 text-[15px] leading-[1.6] text-muted [text-wrap:pretty]">
                {vaad
                  ? t("המסעדה בפיקוח ועד רבני אירופה. בכל ביקור אפשר לבקש לראות את תעודת הכשרות המקורית.")
                  : t("המסעדה בהשגחת גוף כשרות מקומי ומופיעה כאן בהמלצת ועד רבני אירופה. בכל ביקור אפשר לבקש לראות את תעודת הכשרות.")}
              </p>
            </div>

            <div data-reveal="120" className="flex flex-col overflow-hidden rounded-[28px] bg-ink text-white">
              {restaurantPoint(r) ? (
                <RestaurantMap r={r} className="relative aspect-[4/3] cmp:aspect-[16/10] dsk:aspect-auto dsk:min-h-[340px] dsk:flex-1" />
              ) : (
                <div className="relative aspect-[16/9] dsk:aspect-auto dsk:min-h-[220px] dsk:flex-1">
                  <RestaurantImage r={r} map />
                </div>
              )}
              <div className="p-[clamp(22px,2.6vw,40px)]">
                <h2 className="m-0 font-display text-[clamp(30px,2.6vw,40px)] font-normal leading-none">{t("איך מגיעים")}</h2>
                <ul className="m-0 mt-5 list-none space-y-3.5 p-0">
                  {visit.map(({ Icon, k, v, ltr }) => (
                    <li key={k} className="flex items-start gap-3">
                      <Icon size={18} strokeWidth={2} aria-hidden="true" className="mt-0.5 flex-none text-sky" />
                      <span>
                        <span className="sr-only">{t(k)}: </span>
                        <span className={cn("text-base leading-[1.5] text-white", ltr && "[direction:ltr] [unicode-bidi:isolate]")}>{t(v)}</span>
                      </span>
                    </li>
                  ))}
                </ul>
                {r.maps && (
                  <a
                    href={r.maps}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-6 inline-flex h-12 items-center gap-2.5 rounded-full bg-white px-5 text-[15px] font-bold text-ink transition-colors duration-[250ms] hover:bg-sky hover:text-ink"
                  >
                    <MapPin size={17} strokeWidth={2} aria-hidden="true" />
                    {t("פתיחה במפות Google")}
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Report: anything about this place's kashrut, on a form that comes with its details filled in */}
          <div data-reveal className="mt-[clamp(14px,1.6vw,24px)] flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-[24px] border-[1.5px] border-dashed border-ink/20 px-[clamp(20px,2.6vw,40px)] py-5">
            <p className="m-0 text-base leading-[1.55] text-muted [text-wrap:pretty]">{t("ראיתם משהו במסעדה שנוגע לכשרות, או פרט שלא מעודכן? דווחו לנו ונבדוק מול המשגיח.")}</p>
            <SiteLink to={`${restaurantPath(r)}/report`} className="inline-flex flex-none items-center gap-2 text-base font-bold text-blue hover:text-accent">
              <Flag size={16} strokeWidth={2} aria-hidden="true" />
              {t("דיווח כשרות")}
            </SiteLink>
          </div>
        </div>
      </section>

      <MashgiachUpdates r={r} />

      {nearby.length > 0 && (
        <section aria-labelledby="nearby-title" className="relative bg-white cmp:mt-[2.5vw] cmp:bg-transparent cmp:px-[2.5vw]">
          <div className="bg-white px-[clamp(20px,4.6vw,80px)] pb-[clamp(48px,6vw,96px)] pt-[clamp(8px,4.4vw,72px)] cmp:rounded-[32px]">
            <div data-reveal className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
              <h2 id="nearby-title" className="m-0 font-display text-[clamp(40px,4.4vw,72px)] font-normal leading-[.95]">
                {t("עוד מסעדות")} <span className="text-blue">{t("ב")}{sameCity ? r.city : r.country}</span>
              </h2>
              <button
                type="button"
                onClick={toCountry}
                className="inline-flex h-12 cursor-pointer items-center gap-2.5 rounded-full border-[1.5px] border-ink bg-transparent px-[22px] text-[15px] font-bold text-ink transition-colors duration-[250ms] hover:bg-ink hover:text-white"
              >
                {t("לכל המסעדות ב")}{t(r.country)} <span aria-hidden="true">{t("←")}</span>
              </button>
            </div>
            <div className="mt-[clamp(24px,2.6vw,40px)] grid grid-cols-[repeat(auto-fill,minmax(min(100%,260px),1fr))] gap-[clamp(14px,1.6vw,24px)] dsk:grid-cols-4">
              {nearby.map((x, i) => (
                <div key={x.id} data-reveal={i * 80}>
                  <RestaurantCard r={x} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Phones: the main action stays in reach while reading. */}
      {actions.length > 0 && (
        <div className="kk-bottom-bar fixed inset-x-0 bottom-0 z-[60] flex gap-2 border-t border-ink/10 bg-white/95 p-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur-md cmp:hidden">
          {actions.slice(0, 2).map((a) => (
            <ActionLink key={a.label} a={a} className="h-12 flex-1 px-4 text-[15px]" />
          ))}
        </div>
      )}
    </>
  );
}

export function RestaurantNotFound() {
  useKasherMotion();
  return (
    <section className="relative bg-white pt-24 cmp:bg-transparent cmp:px-[2.5vw]">
      <div className="bg-white px-[clamp(20px,4.6vw,80px)] py-[clamp(64px,9vw,140px)] text-center cmp:rounded-[32px]">
        <h1 className="m-0 font-display text-[clamp(48px,6vw,96px)] font-normal leading-[.95]">
          <span className="block overflow-hidden pb-[.06em]">
            <span data-line className="block">
              {t("המסעדה")} <span className="text-blue">{t("לא נמצאה")}</span>
            </span>
          </span>
        </h1>
        <p data-hero-in="100" className="mx-auto mb-0 mt-5 max-w-[460px] text-lg leading-[1.6] text-muted">
          {t("ייתכן שהקישור שגוי או שהמסעדה הוסרה מהרשימה. כל המסעדות המעודכנות מחכות ברשימה.")}
        </p>
        <Link
          data-hero-in="200"
          to="/restaurants"
          className="mt-8 inline-flex h-[52px] items-center gap-2.5 rounded-full bg-ink px-[26px] text-base text-white hover:bg-blue hover:text-white"
        >
          {t("לרשימת המסעדות")} <span aria-hidden="true">{t("←")}</span>
        </Link>
      </div>
    </section>
  );
}

/** Notices the mashgiach posts about this restaurant: hours, closures, holiday arrangements, kashrut changes. */
function MashgiachUpdates({ r }: { r: Restaurant }) {
  const updates = [...(r.updates ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <section aria-labelledby="updates-title" className="relative bg-white cmp:mt-[2.5vw] cmp:bg-transparent cmp:px-[2.5vw]">
      <div className="bg-white px-[clamp(20px,4.6vw,80px)] pb-[clamp(40px,5vw,80px)] pt-[clamp(8px,4.4vw,72px)] cmp:rounded-[32px]">
        <div data-reveal className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <h2 id="updates-title" className="m-0 font-display text-[clamp(40px,4.4vw,72px)] font-normal leading-[.95]">
            {t("עדכוני")} <span className="text-blue">{t("משגיח")}</span>
          </h2>
          <p className="m-0 max-w-[460px] text-[17px] leading-[1.6] text-muted [text-wrap:pretty]">
            {t("הודעות מהמשגיח האחראי על")} {t(r.name)}{t(": שינויים בשעות, סגירות, הסדרי חגים ועדכוני כשרות.")}
          </p>
        </div>
        {updates.length > 0 ? (
          <ol className="m-0 mt-[clamp(24px,3vw,40px)] grid list-none gap-3 p-0">
            {updates.map((u, i) => (
              <li
                key={`${u.date}-${i}`}
                data-reveal
                className="grid grid-cols-1 gap-x-8 gap-y-1.5 rounded-[20px] bg-paper px-[clamp(20px,2.4vw,36px)] py-5 cmp:grid-cols-[140px_minmax(0,1fr)] cmp:items-baseline"
              >
                <time dateTime={u.date} className="text-sm font-bold tabular-nums text-blue">
                  {fmtDate(u.date)}
                </time>
                <p className="m-0 text-[17px] leading-[1.65] text-ink [text-wrap:pretty]">{t(u.text)}</p>
              </li>
            ))}
          </ol>
        ) : (
          <div
            data-reveal
            className="mt-[clamp(24px,3vw,40px)] flex items-center gap-3 rounded-[20px] bg-paper px-[clamp(20px,2.4vw,36px)] py-6 text-[17px] text-muted"
          >
            <span aria-hidden="true" className="h-2 w-2 flex-none rounded-full bg-blue" />
            {t("אין עדכונים חדשים כרגע. הכשרות במסעדה בתוקף כרגיל.")}
          </div>
        )}
      </div>
    </section>
  );
}
