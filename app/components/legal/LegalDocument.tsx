import type { ReactNode } from "react";
import { Container } from "~/components/ui/Container";

/** A clause that opens with a sentence and goes on as a lettered list. */
interface ListClause {
  kind: "list";
  lead: ReactNode;
  items: ReactNode[];
}

export type Clause = ReactNode | ListClause;

export interface LegalSection {
  id: string;
  title: string;
  clauses: Clause[];
}

export function list(lead: ReactNode, items: ReactNode[]): ListClause {
  return { kind: "list", lead, items };
}

function isList(clause: Clause): clause is ListClause {
  return typeof clause === "object" && clause !== null && "kind" in clause && clause.kind === "list";
}

export const legalLinkClass = "text-ice-600 underline decoration-ice-300 underline-offset-2 hover:text-ice-500";

/** Builds a "section 18" link for a page whose sections appear in the given order. */
export function sectionRef<Id extends string>(order: readonly Id[]) {
  return function Ref({ to }: { to: Id }) {
    return (
      <a href={`#${to}`} className={legalLinkClass}>
        section {order.indexOf(to) + 1}
      </a>
    );
  };
}

interface LegalDocumentProps {
  title: string;
  updated: string;
  /** Plain-English points shown in a box above the full text. */
  summary: ReactNode[];
  sections: LegalSection[];
}

/** The layout shared by the Terms and Privacy pages: summary, contents, then numbered clauses. */
export function LegalDocument({ title, updated, summary, sections }: LegalDocumentProps) {
  return (
    <div className="bg-white pb-24 pt-32 sm:pt-36">
      <Container className="max-w-3xl">
        <p className="mb-3 text-xs font-medium uppercase tracking-[0.22em] text-ice-600">Legal</p>
        <h1 className="font-display text-[1.75rem] leading-[1.14] text-navy-950 sm:text-4xl">{title}</h1>
        <p className="mt-3 text-sm text-ink-500">Last updated {updated}</p>

        <div className="mt-8 rounded-2xl bg-mist-100 p-5 sm:p-6">
          <h2 className="font-display text-lg text-navy-950">The short version</h2>
          <ul className="mt-3 space-y-2.5 text-[0.9375rem] leading-relaxed text-ink-700">
            {summary.map((point, i) => (
              <li key={i} className="flex gap-3">
                <span aria-hidden className="mt-[0.6rem] h-1 w-3 shrink-0 bg-brass-400" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        <nav aria-label="Contents" className="mt-10 border-y border-mist-200 py-6">
          <h2 className="text-xs font-medium uppercase tracking-[0.18em] text-ink-500">Contents</h2>
          <ol className="mt-4 grid grid-cols-1 gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
            {sections.map((section, i) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className="flex gap-2 py-1 text-ink-700 transition-colors hover:text-ice-600">
                  <span className="w-6 shrink-0 tabular-nums text-ink-500">{i + 1}.</span>
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-10 space-y-12">
          {sections.map((section, i) => (
            <section key={section.id} id={section.id} className="scroll-mt-28">
              <h2 className="font-display text-xl text-navy-950">
                <span className="mr-2 text-ice-600">{i + 1}.</span>
                {section.title}
              </h2>
              <ol className="mt-4 space-y-3.5 text-[0.9375rem] leading-relaxed text-ink-700">
                {section.clauses.map((clause, j) => (
                  <li key={j} className="flex gap-3">
                    <span className="w-9 shrink-0 tabular-nums text-ink-500">
                      {i + 1}.{j + 1}
                    </span>
                    <div className="min-w-0">
                      {isList(clause) ? (
                        <>
                          {clause.lead}
                          <ol className="mt-2.5 space-y-2">
                            {clause.items.map((item, k) => (
                              <li key={k} className="flex gap-2.5">
                                <span className="w-6 shrink-0 text-ink-500">({String.fromCharCode(97 + k)})</span>
                                <span className="min-w-0">{item}</span>
                              </li>
                            ))}
                          </ol>
                        </>
                      ) : (
                        clause
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      </Container>
    </div>
  );
}
