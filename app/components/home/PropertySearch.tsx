import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useFetcher, useNavigate } from "react-router";
import { purposeLabels } from "~/data/types";
import type { Purpose } from "~/data/types";
import { cn } from "~/lib/utils";
import type { HelloResult } from "~/routes/api.hello";

// A search that looks like a username or an email address is first checked against the staff
// accounts (routes/api.hello.tsx). Anything with a space, like "Nok Dara", is always a normal search.
const STAFF_ID = /^(?:@?[A-Za-z0-9][A-Za-z0-9._@-]{2,31}|[^\s@]+@[^\s@]+\.[^\s@]+)$/;

interface Staff {
  id: string;
  name: string | null;
}

async function lookUpStaff(id: string): Promise<HelloResult | null> {
  try {
    const res = await fetch("/api/hello", { method: "POST", body: new URLSearchParams({ id }) });
    return res.ok ? ((await res.json()) as HelloResult) : null;
  } catch {
    return null;
  }
}

// Labels short enough to show in full in a half-width dropdown on a phone (the filters on
// Find Your Plot use the full names from purposeLabels).
const purposeOptions: { value: Purpose; label: string }[] = [
  { value: "weekend-home", label: "Weekend" },
  { value: "family-second-home", label: "Family" },
  { value: "retirement", label: "Retirement" },
  { value: "rental-potential", label: "Rental" },
  { value: "farmhouse", label: "Farmhouse" },
];

const priceBands = [
  { value: "", label: "All Prices" },
  { value: "0-1500000", label: "Under ₹15L" },
  { value: "1500000-2500000", label: "₹15L – 25L" },
  { value: "2500000-4000000", label: "₹25L – 40L" },
  { value: "4000000-", label: "₹40L +" },
];

/** A solid dark panel over the hero photo, shared by the search panel and the staff sign-in bar. Square, not rounded — a deliberate edge, not a default. */
const glass =
  "rounded-none border border-white/15 bg-navy-950/60 shadow-[0_10px_28px_-16px_rgba(3,6,12,0.65)] backdrop-blur-sm";

// The native dropdown list is drawn by the browser on a white sheet, so its options get dark text.
const selectClass =
  "h-12 w-full min-w-0 cursor-pointer appearance-none truncate rounded-none bg-transparent pr-4 text-sm text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 max-[369px]:pl-1 sm:h-11 sm:w-auto sm:pl-10 sm:pr-9 [&_option]:bg-white [&_option]:text-navy-950";

/** The hero search: a frosted panel, then the popular areas. Lives only on the home page photo. */
export function PropertySearch() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [purpose, setPurpose] = useState("");
  const [price, setPrice] = useState("");
  const [checking, setChecking] = useState(false);
  const [staff, setStaff] = useState<Staff | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const q = query.trim();

    if (STAFF_ID.test(q)) {
      if (checking) return;
      setChecking(true);
      const found = await lookUpStaff(q);
      setChecking(false);
      if (found?.staff) {
        if (found.signedIn) navigate("/admin");
        else setStaff({ id: q, name: found.name });
        return;
      }
    }

    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (purpose) params.set("purpose", purpose);
    if (price) params.set("price", price);
    navigate(`/find-your-plot${params.toString() ? `?${params}` : ""}`);
  }

  function closeStaffLogin() {
    setStaff(null);
    setQuery("");
  }

  return (
    <div>
      {/* The navbar watches this wrapper to know when the hero search has scrolled away. */}
      <div data-hero-search="">
        {staff ? (
          <StaffLogin staff={staff} onClose={closeStaffLogin} />
        ) : (
          // Phones: a search row over a hairline, then Purpose | Budget | arrow button.
          // From `sm` up the row wrapper disappears and everything sits on one line.
          <form onSubmit={handleSubmit} className={cn(glass, "px-3 sm:flex sm:items-center sm:gap-1 sm:p-2")}>
            <label className="flex h-12 items-center gap-3 border-b border-white/15 px-1 sm:h-11 sm:flex-1 sm:border-0 sm:px-3">
              <SearchIcon className="h-[18px] w-[18px] shrink-0 text-white/85" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search properties"
                aria-label="Search by area or keyword"
                className="w-full min-w-0 bg-transparent text-sm text-white placeholder:text-white/70 focus:outline-none"
              />
            </label>

            <div className="flex h-[3.25rem] items-center sm:contents">
              <div className="hidden h-7 w-px shrink-0 bg-white/20 sm:block" />

              {/* Each dropdown starts at the width its default text needs; any spare room is shared. */}
              <div className="relative min-w-0 flex-[1_1_119px] sm:flex-none">
                <LayersIcon className="pointer-events-none absolute left-1 top-1/2 h-4 w-4 -translate-y-1/2 text-white/85 max-[369px]:hidden sm:left-3 sm:h-[18px] sm:w-[18px]" />
                <select
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className={cn(selectClass, "pl-6")}
                  aria-label="Purpose"
                >
                  <option value="">Purpose</option>
                  {purposeOptions.map((p) => (
                    <option key={p.value} value={p.value} title={purposeLabels[p.value]}>
                      {p.label}
                    </option>
                  ))}
                </select>
                <ChevronIcon className="pointer-events-none absolute right-0.5 top-1/2 h-3 w-3 -translate-y-1/2 text-white/80 sm:right-3 sm:h-3.5 sm:w-3.5" />
              </div>

              <div className="mx-0.5 h-6 w-px shrink-0 bg-white/20 sm:mx-0 sm:h-7" />

              <div className="relative min-w-0 flex-[1_1_122px] sm:flex-none">
                <TagIcon className="pointer-events-none absolute left-1 top-1/2 h-4 w-4 -translate-y-1/2 text-white/85 max-[369px]:hidden sm:left-3 sm:h-[18px] sm:w-[18px]" />
                <select
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className={cn(selectClass, "pl-6")}
                  aria-label="Budget"
                >
                  {priceBands.map((band) => (
                    <option key={band.value} value={band.value}>
                      {band.label}
                    </option>
                  ))}
                </select>
                <ChevronIcon className="pointer-events-none absolute right-0.5 top-1/2 h-3 w-3 -translate-y-1/2 text-white/80 sm:right-3 sm:h-3.5 sm:w-3.5" />
              </div>

              <button
                type="submit"
                disabled={checking}
                aria-label="Search"
                className="ml-1.5 inline-flex h-10 w-10 shrink-0 items-center justify-center gap-2 rounded-none bg-brass-400 text-navy-950 transition-colors hover:bg-brass-300 disabled:opacity-70 sm:ml-1 sm:h-11 sm:w-auto sm:px-5"
              >
                <span className="hidden text-sm font-medium sm:inline">Search</span>
                <ArrowIcon className="h-5 w-5 sm:h-4 sm:w-4" />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

/**
 * The search bar turned into a sign-in bar for one staff member. The password goes to the normal
 * /admin/login action, so the lockout and rate limit apply; on success it redirects into /admin.
 */
function StaffLogin({ staff, onClose }: { staff: Staff; onClose: () => void }) {
  const login = useFetcher<{ error?: string }>();
  const busy = login.state !== "idle";
  const password = useRef<HTMLInputElement>(null);

  // A wrong password is cleared so the next try starts fresh.
  useEffect(() => {
    if (login.state === "idle" && login.data?.error && password.current) {
      password.current.value = "";
      password.current.focus();
    }
  }, [login.state, login.data]);

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape") onClose();
  }

  return (
    <div>
      <login.Form
        method="post"
        action="/admin/login"
        onKeyDown={onKeyDown}
        className={cn(glass, "flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:gap-2")}
      >
        {/* Lets password managers know which account this password belongs to. */}
        <input type="text" name="username" value={staff.id} autoComplete="username" readOnly hidden />
        <input type="hidden" name="next" value="/admin" />

        <p className="px-2.5 pt-1.5 font-display text-base text-white sm:whitespace-nowrap sm:pt-0">
          Hello{staff.name ? `, ${staff.name}` : ""}
        </p>

        <div className="hidden h-8 w-px bg-white/20 sm:block" />

        <div className="flex flex-1 items-center gap-2.5 border-b border-white/15 px-2.5 pb-2 sm:border-0 sm:pb-0">
          <LockIcon className="h-4 w-4 shrink-0 text-white/80" />
          <input
            ref={password}
            required
            autoFocus
            type="password"
            name="password"
            autoComplete="current-password"
            maxLength={200}
            placeholder="Password"
            aria-label="Password"
            className="w-full bg-transparent py-2 text-sm text-white placeholder:text-white/65 focus:outline-none sm:py-0"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-none bg-brass-400 px-6 text-sm font-medium text-navy-950 transition-colors hover:bg-brass-300 disabled:opacity-60 sm:flex-none"
          >
            {busy ? "Signing in..." : "Log in"}
            <span aria-hidden>→</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to search"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-none text-white/70 transition-colors hover:bg-white/10 hover:text-white"
          >
            <span aria-hidden className="text-xl leading-none">×</span>
          </button>
        </div>
      </login.Form>

      {login.data?.error && !busy && (
        <p role="alert" className="mt-2 rounded-none bg-white/95 px-3 py-2 text-xs leading-relaxed text-red-600">
          {login.data.error}
        </p>
      )}
    </div>
  );
}

function LockIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className={className} aria-hidden>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path strokeLinecap="round" d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className={className} aria-hidden>
      <circle cx="11" cy="11" r="7" />
      <path strokeLinecap="round" d="m20 20-3.5-3.5" />
    </svg>
  );
}

function LayersIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className={className} aria-hidden>
      <path strokeLinejoin="round" d="m12 3.5 8.5 4.5-8.5 4.5L3.5 8 12 3.5Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="m3.5 12 8.5 4.5 8.5-4.5M3.5 16l8.5 4.5 8.5-4.5" />
    </svg>
  );
}

function TagIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className={className} aria-hidden>
      <path
        strokeLinejoin="round"
        d="M3.5 12.6V4.5a1 1 0 0 1 1-1h8.1a1 1 0 0 1 .7.3l7.4 7.4a1 1 0 0 1 0 1.4l-8.1 8.1a1 1 0 0 1-1.4 0l-7.4-7.4a1 1 0 0 1-.3-.7Z"
      />
      <circle cx="8.5" cy="8.5" r="1.5" />
    </svg>
  );
}

function ChevronIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className={className} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
    </svg>
  );
}

function ArrowIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className={className} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 12h16m-6-6 6 6-6 6" />
    </svg>
  );
}
