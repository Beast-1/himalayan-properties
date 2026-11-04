import type { ReactNode } from "react";
import { Link } from "react-router";
import { BrandMark } from "./BrandMark";
import { Container } from "~/components/ui/Container";
import { siteConfig, whyUsPath } from "~/config";

const exploreLinks = [
  { to: "/", label: "Home" },
  { to: "/properties", label: "Properties" },
  { to: "/find-your-plot", label: "Find Your Plot" },
  { to: "/second-homes", label: "Second Homes" },
  { to: "/find-your-plot?tier=commercial", label: "Commercial Property" },
  { to: "/build-your-home", label: "Build Your Home" },
  { to: "/land-price-in-kalimpong", label: "Land Prices" },
  { to: "/decimal-to-sq-ft", label: "Land Unit Converter" },
];

const companyLinks = [
  { to: whyUsPath, label: `Why ${siteConfig.name}` },
  { to: "/client-stories", label: "Client Stories" },
  { to: "/journal", label: "The Himalayan Journal" },
  { to: "/about", label: "About Us" },
  { to: "/list-property", label: "List Your Land" },
];

export function Footer() {
  return (
    <footer className="border-t border-white/5 bg-navy-950 pb-10 pt-14 text-white/70">
      <Container>
        <div className="flex items-center gap-6 pb-14 sm:gap-10">
          <div className="h-px flex-1 bg-white/10" />
          <BrandMark variant="full" className="shrink-0" />
          <div className="h-px flex-1 bg-white/10" />
        </div>

        {/* Phones: Explore and Company side by side, Contact across the bottom. */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 pb-12 sm:grid-cols-3 sm:gap-12 sm:pb-14">
          <FooterColumn title="Explore">
            {exploreLinks.map((link) => (
              <li key={link.to}>
                <Link to={link.to} className={footerLink}>
                  {link.label}
                </Link>
              </li>
            ))}
          </FooterColumn>

          <FooterColumn title="Company">
            {companyLinks.map((link) => (
              <li key={link.to}>
                <Link to={link.to} className={footerLink}>
                  {link.label}
                </Link>
              </li>
            ))}
          </FooterColumn>

          <FooterColumn title="Contact" className="col-span-2 sm:col-span-1">
            <li className="py-1.5 sm:py-0">{siteConfig.contact.addressLine}</li>
            <li>
              <a href={`tel:${siteConfig.contact.phone.replace(/\s/g, "")}`} className={footerLink}>
                {siteConfig.contact.phone}
              </a>
            </li>
            {siteConfig.contact.email && (
              <li>
                <a href={`mailto:${siteConfig.contact.email}`} className={footerLink}>
                  {siteConfig.contact.email}
                </a>
              </li>
            )}
            <li>
              <Link to="/contact" className={footerLink}>
                Contact Page
              </Link>
            </li>
          </FooterColumn>
        </div>

        <div className="flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-8 text-xs text-white/50 sm:flex-row sm:gap-4">
          <p>
            © {new Date().getFullYear()} {siteConfig.name}. All rights reserved.
          </p>

          <div className="flex items-center gap-6">
            <Link to="/privacy" className="py-3 transition-colors hover:text-white sm:py-0">
              Privacy Policy
            </Link>
            <Link to="/terms" className="py-3 transition-colors hover:text-white sm:py-0">
              Terms &amp; Conditions
            </Link>
          </div>
        </div>
      </Container>
    </footer>
  );
}

// 40px rows on phones (a long label may wrap inside its row); plain inline text links from `sm` up, as before.
const footerLink =
  "flex min-h-10 items-center py-1.5 transition-colors hover:text-white sm:inline sm:min-h-0 sm:py-0";

function FooterColumn({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <h3 className="text-xs font-medium uppercase tracking-[0.18em] text-white/50">{title}</h3>
      <ul className="mt-3 space-y-0 text-sm max-sm:leading-snug sm:mt-5 sm:space-y-3">{children}</ul>
    </div>
  );
}
