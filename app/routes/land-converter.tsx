import { useState } from "react";
import { Link } from "react-router";
import { Container } from "~/components/ui/Container";
import { CTABanner } from "~/components/home/CTABanner";
import { SQFT_PER_DECIMAL } from "~/data/properties";
import { breadcrumbJsonLd, pageMeta } from "~/lib/seo";
import { siteConfig } from "~/config";
import type { Route } from "./+types/land-converter";

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta(matches, {
    title: `Decimal to Sq Ft Converter (West Bengal) — ${siteConfig.name}`,
    description:
      "Convert decimal to square feet, katha, bigha, acre and square metres with West Bengal land units, as used for plots in Kalimpong. 1 decimal = 435.6 sq ft.",
    path: "/decimal-to-sq-ft",
    jsonLd: [
      breadcrumbJsonLd(matches, [
        { name: "Home", path: "/" },
        { name: "Decimal to sq ft converter", path: "/decimal-to-sq-ft" },
      ]),
    ],
  });
}

// Standard West Bengal measures. Katha and bigha differ between states; these are the ones used here.
const UNITS = [
  { id: "decimal", label: "Decimal", short: "decimal", sqft: SQFT_PER_DECIMAL },
  { id: "sqft", label: "Square feet", short: "sq ft", sqft: 1 },
  { id: "sqm", label: "Square metres", short: "m²", sqft: 10.7639104 },
  { id: "katha", label: "Katha", short: "katha", sqft: 720 },
  { id: "bigha", label: "Bigha", short: "bigha", sqft: 14400 },
  { id: "chhatak", label: "Chhatak", short: "chhatak", sqft: 45 },
  { id: "acre", label: "Acre", short: "acre", sqft: 43560 },
  { id: "hectare", label: "Hectare", short: "hectare", sqft: 107639.104 },
] as const;

type UnitId = (typeof UNITS)[number]["id"];

const unit = (id: UnitId) => UNITS.find((u) => u.id === id)!;

function format(n: number): string {
  if (!Number.isFinite(n)) return "—";
  const digits = n === 0 ? 0 : n < 0.01 ? 6 : n < 1 ? 4 : n < 100 ? 2 : 1;
  return n.toLocaleString("en-IN", { maximumFractionDigits: digits });
}

const CHART = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 50, 100];

const DEFINITIONS: { term: string; body: string }[] = [
  {
    term: "Decimal",
    body: "One hundredth of an acre: 435.6 sq ft or about 40.5 m². Most plots around Kalimpong are sold in decimal, so a 6-decimal plot is about 2,614 sq ft.",
  },
  { term: "Katha", body: "720 sq ft in West Bengal, about 1.65 decimal. Twenty katha make a bigha." },
  { term: "Bigha", body: "14,400 sq ft in West Bengal (20 katha), about 33 decimal or a third of an acre." },
  { term: "Chhatak", body: "45 sq ft, one sixteenth of a katha. Used for small differences in a plot's size." },
  { term: "Acre", body: "43,560 sq ft, which is 100 decimal or about 3 bigha." },
];

export default function LandConverter() {
  const [value, setValue] = useState("6");
  const [from, setFrom] = useState<UnitId>("decimal");
  const amount = Number(value.replace(/,/g, ""));
  const sqft = value.trim() && Number.isFinite(amount) ? amount * unit(from).sqft : NaN;

  return (
    <div className="bg-white">
      <section className="bg-mist-50 pb-14 pt-32 sm:pb-20 sm:pt-36">
        <Container>
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.22em] text-ice-600">Land Unit Converter</p>
          <h1 className="max-w-3xl font-display text-3xl text-navy-950 sm:text-4xl">
            Decimal to Sq Ft, Katha and Bigha
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-500">
            Plots in Kalimpong are sold in decimal, while building plans use square feet and older papers often say
            katha or bigha. Type a size in any unit to see it in all the others, using West Bengal measures.
          </p>

          <div className="mt-8 max-w-4xl rounded-2xl bg-white p-6 shadow-card ring-1 ring-navy-950/[0.04] sm:p-8">
            <div className="flex flex-col gap-3 sm:flex-row">
              <label className="flex-1">
                <span className="mb-2 block text-xs font-medium uppercase tracking-[0.1em] text-ink-500">Size</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  className="w-full rounded-lg border border-mist-200 px-3.5 py-2.5 text-lg text-navy-950 focus:border-ice-400 focus:outline-none"
                />
              </label>
              <label className="sm:w-56">
                <span className="mb-2 block text-xs font-medium uppercase tracking-[0.1em] text-ink-500">Unit</span>
                <select
                  value={from}
                  onChange={(e) => setFrom(e.target.value as UnitId)}
                  className="w-full rounded-lg border border-mist-200 bg-white px-3.5 py-3 text-sm text-navy-950 focus:border-ice-400 focus:outline-none"
                >
                  {UNITS.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-mist-200 pt-6 sm:grid-cols-4" aria-live="polite">
              {UNITS.filter((u) => u.id !== from).map((u) => (
                <div key={u.id}>
                  <dt className="text-xs uppercase tracking-[0.1em] text-ink-500">{u.label}</dt>
                  <dd className="mt-1 text-lg font-semibold text-navy-950">{format(sqft / u.sqft)}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Container>
      </section>

      <section className="py-14 sm:py-20">
        <Container className="grid gap-14 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-2xl text-navy-950">Decimal to sq ft chart</h2>
            <div className="mt-6 overflow-hidden rounded-2xl ring-1 ring-mist-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-mist-50 text-xs uppercase tracking-[0.08em] text-ink-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">Decimal</th>
                    <th className="px-4 py-3 font-medium">Sq ft</th>
                    <th className="px-4 py-3 font-medium">Katha</th>
                    <th className="px-4 py-3 font-medium">m²</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-mist-200 text-ink-700">
                  {CHART.map((d) => (
                    <tr key={d}>
                      <td className="px-4 py-2.5 font-medium text-navy-950">{d}</td>
                      <td className="px-4 py-2.5">{format(d * SQFT_PER_DECIMAL)}</td>
                      <td className="px-4 py-2.5">{format((d * SQFT_PER_DECIMAL) / 720)}</td>
                      <td className="px-4 py-2.5">{format((d * SQFT_PER_DECIMAL) / 10.7639104)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h2 className="font-display text-2xl text-navy-950">What the units mean</h2>
            <dl className="mt-6 space-y-5">
              {DEFINITIONS.map((d) => (
                <div key={d.term}>
                  <dt className="font-display text-lg text-navy-950">{d.term}</dt>
                  <dd className="mt-1 text-sm leading-relaxed text-ink-500">{d.body}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-8 text-sm leading-relaxed text-ink-500">
              Katha and bigha are different sizes in different states; the figures here are West Bengal&rsquo;s. When
              you buy, the size written on the land record is the one that counts, and we check it with you before
              any payment.
            </p>
            <ul className="mt-6 space-y-2 text-sm">
              <li>
                <Link to="/land-price-in-kalimpong" className="text-ice-600 hover:text-ice-500">
                  Land prices in Kalimpong, per decimal →
                </Link>
              </li>
              <li>
                <Link to="/find-your-plot" className="text-ice-600 hover:text-ice-500">
                  Plots for sale in Kalimpong →
                </Link>
              </li>
            </ul>
          </div>
        </Container>
      </section>

      <CTABanner />
    </div>
  );
}
