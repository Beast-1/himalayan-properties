import { Link } from "react-router";

/** Links to the area pages (/areas/:slug), so visitors and Google can browse land by place. */
export function AreaLinks({ title, areas }: { title: string; areas: { name: string; slug: string }[] }) {
  if (!areas.length) return null;
  return (
    <div>
      <h2 className="font-display text-xl text-navy-950">{title}</h2>
      <ul className="mt-4 flex flex-wrap gap-2">
        {areas.map((a) => (
          <li key={a.slug}>
            <Link
              to={`/areas/${a.slug}`}
              className="inline-flex min-h-10 items-center rounded-lg border border-mist-200 bg-white px-4 text-sm text-ink-700 transition-colors hover:border-ice-300 hover:text-ice-600"
            >
              {a.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
