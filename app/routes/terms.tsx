import type { ReactNode } from "react";
import { Link } from "react-router";
import { Container } from "~/components/ui/Container";
import { siteConfig } from "~/config";
import { pageMeta } from "~/lib/seo";
import type { Route } from "./+types/terms";

const LAST_UPDATED = "4 November 2026";

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta(matches, {
    title: `Terms & Conditions — ${siteConfig.name}`,
    description: `The terms for using the ${siteConfig.name} website and services: listings, site visits, payments, fees and liability.`,
    path: "/terms",
    // Legal pages are kept out of search results.
    noindex: true,
  });
}

/** A clause that opens with a sentence and goes on as a lettered list. */
interface ListClause {
  kind: "list";
  lead: ReactNode;
  items: ReactNode[];
}
type Clause = ReactNode | ListClause;

interface Section {
  id: string;
  title: string;
  clauses: Clause[];
}

function list(lead: ReactNode, items: ReactNode[]): ListClause {
  return { kind: "list", lead, items };
}

function isList(clause: Clause): clause is ListClause {
  return typeof clause === "object" && clause !== null && "kind" in clause && clause.kind === "list";
}

const { name, contact } = siteConfig;
const site = new URL(siteConfig.url).host;
const courts = `${contact.address.locality}, ${contact.address.region}`;
const tel = `tel:${contact.phone.replace(/\s/g, "")}`;

// The order sections appear in; cross-references ("section 18") are worked out from it.
const order = [
  "about",
  "role",
  "eligibility",
  "listings",
  "checks",
  "visits",
  "payments",
  "fees",
  "owners",
  "construction",
  "returns",
  "rera",
  "messages",
  "use",
  "content",
  "others",
  "warranties",
  "liability",
  "indemnity",
  "beyond-control",
  "changes",
  "law",
  "general",
  "contact",
] as const;

type SectionId = (typeof order)[number];

function Ref({ to }: { to: SectionId }) {
  return (
    <a href={`#${to}`} className="text-ice-600 underline decoration-ice-300 underline-offset-2 hover:text-ice-500">
      section {order.indexOf(to) + 1}
    </a>
  );
}

const privacyLink = (
  <Link to="/privacy" className="text-ice-600 underline decoration-ice-300 underline-offset-2 hover:text-ice-500">
    Privacy Policy
  </Link>
);

const sections: Record<SectionId, Omit<Section, "id">> = {
  about: {
    title: "About these terms",
    clauses: [
      <>
        These terms apply when you use {site} (the &ldquo;website&rdquo;) or any service we offer through it, or
        by phone, WhatsApp, email or in person. &ldquo;We&rdquo;, &ldquo;us&rdquo; and &ldquo;our&rdquo; mean{" "}
        {name}. &ldquo;You&rdquo; means anyone who uses the website or our services, whether as a buyer, seller,
        owner, tenant or visitor.
      </>,
      <>
        By using the website or our services you agree to these terms and to our {privacyLink}. If you do not
        agree, please do not use them.
      </>,
      <>
        Some services, such as a purchase, a booking, a brokerage mandate or a construction contract, are covered
        by a separate written agreement signed by the parties (a &ldquo;transaction agreement&rdquo;). If a
        transaction agreement and these terms disagree, the transaction agreement applies to that transaction.
      </>,
    ],
  },

  role: {
    title: "Our role",
    clauses: [
      "We are a real estate agency. We bring buyers and owners together, arrange site visits, share the information we have about a property, and help with paperwork when asked.",
      "Unless a listing clearly says that we own or are developing the property, we are not its owner or seller. The sale is between the buyer and the owner. We are not a party to it and are not responsible for either of them paying, performing their side of the deal or handing over possession.",
      "Nothing on the website is an offer to sell or a promise to hold a property for you. An enquiry, a site visit, a WhatsApp message or a saved favourite does not create a contract or reserve a property.",
      "We may act for the owner of a property we show you, and may be paid by the owner, the buyer or both. Ask us and we will tell you who we act for.",
    ],
  },

  eligibility: {
    title: "Who can use the website",
    clauses: [
      "You must be at least 18 and able to enter into a binding contract under Indian law. If you act for a company, a firm or another person, you confirm that you have their authority.",
      "Whether you may buy a particular property depends on the law and on you. For example, non-resident Indians, overseas citizens of India and foreign nationals face limits on buying agricultural land, plantations and farmhouses, and some land in the hills has its own rules on who may hold or transfer it. It is your responsibility to confirm that you are eligible before you commit to anything.",
    ],
  },

  listings: {
    title: "Listings and other information",
    clauses: [
      "Information on the website comes from owners, sellers, developers, public records and our own visits. We try to keep it accurate and up to date, but we do not guarantee that it is complete, correct or current.",
      "Prices are asking or starting prices. They can change at any time and do not include stamp duty, registration fees, GST or other taxes, mutation or conversion charges, legal fees or our fee, unless the listing says so.",
      "Areas and measurements are approximate. The area that counts is the one in the title documents and in a survey of the land. The land unit converter and price-per-decimal figures are a guide only.",
      "Photos, videos, drawings, layouts and artist's impressions, especially of homes marked “Coming Soon” or still in design, show the intended look. The finished property can differ in layout, materials, finishes and views.",
      "What a listing says about road access, water and electricity reflects what we saw or were told. Connections, capacity, approvals and their costs must be confirmed before you buy.",
      "A property may be sold, reserved or withdrawn before the website is updated.",
      "When we describe a property as verified, walked or title-checked, we mean that we visited it and looked at the documents shown to us. That is a first check. It is not a legal opinion, a guarantee of title or a substitute for your own checks.",
      "Area pages, price guides and other market information are drawn from our own listings. They are not a valuation and not investment advice.",
    ],
  },

  checks: {
    title: "Your own checks",
    clauses: [
      list(
        "Before you pay any money or sign anything, check the property yourself with an independent lawyer and, where useful, a surveyor. Depending on the property, that usually covers:",
        [
          "the owner's identity, their right to sell, and the chain of title;",
          "the record of rights (khatian or parcha), and that the land has been mutated in the seller's name;",
          "mortgages, liens, other claims, court cases and unpaid dues or taxes;",
          "the land's recorded class and use, and whether permission to change its use (conversion) is needed for what you plan;",
          "whether the land is held on a lease from the government, such as Khasmahal land, and what permission its transfer or use needs;",
          "boundaries, area and access, confirmed by a survey on the ground;",
          "building plan approval and any other permission needed to build;",
          "for commercial property, whether your intended business is allowed there and which licences it needs;",
          <>registration under the Real Estate (Regulation and Development) Act, 2016, where the property is part of a project that needs it (see <Ref to="rera" />).</>,
        ]
      ),
      "Nothing on the website, and nothing our team tells you, is legal, tax, financial or investment advice. The decision to buy, sell, lease or build is yours.",
      "We are not responsible for any loss that arises because you relied on our information without making your own checks.",
    ],
  },

  visits: {
    title: "Site visits",
    clauses: [
      "Site visits are by appointment. Unless we agree otherwise in writing, you arrange and pay for your own travel and stay.",
      "Properties in the hills can involve steep slopes, unpaved paths, loose ground, sudden changes in weather and wild animals. You visit at your own risk. Please wear suitable footwear, follow our team's directions and keep any children with you under supervision.",
      "We may move or cancel a visit because of weather, road conditions, landslides, strikes or the owner's availability, and are not responsible for costs you incur as a result.",
    ],
  },

  payments: {
    title: "Payments and fraud",
    clauses: [
      "We do not take payments through this website.",
      "Pay a token, advance or booking amount only under a signed transaction agreement, into the account named in it, and keep the receipt. Whether any amount is refundable depends on that agreement.",
      <>
        We will never ask for your card details, OTPs or passwords, or ask you to pay into a personal account on
        the strength of a call or a message alone. If anyone claiming to be from {name} asks you for money, call us
        on{" "}
        <a href={tel} className="text-ice-600 underline decoration-ice-300 underline-offset-2">
          {contact.phone}
        </a>{" "}
        before you pay.
      </>,
      "We are not responsible for money paid other than as set out in a signed agreement with us, or for loss caused by anyone pretending to be us.",
    ],
  },

  fees: {
    title: "Our fees",
    clauses: [
      "Our brokerage, commission or service fee is agreed in writing before we start. It may be paid by the buyer, the owner or both, and GST is added where it applies.",
      "If you buy, sell or lease a property we introduced you to, or deal with an owner or buyer we introduced you to, within 12 months of that introduction, our agreed fee is payable even if the deal is completed directly or through someone else. If no fee was agreed, our usual fee for that kind of transaction applies.",
    ],
  },

  owners: {
    title: "Listing your property with us",
    clauses: [
      "Sending us a property, through the List Property form, WhatsApp or any other way, is a request to list it. We may accept, decline, edit or remove a listing at any time, and publish it only after our own checks.",
      list("By sending us a property you confirm that:", [
        "you own it, or the owner has authorised you to market it;",
        "the information and photos you give us are true, complete and not misleading;",
        "you have told us of any dispute, lease, mortgage, claim or restriction affecting it;",
        "you have the right to share the photos and documents you send us;",
        "you will follow the law that applies to selling or leasing it, including registration under the Real Estate (Regulation and Development) Act, 2016 where it is needed.",
      ]),
      "You allow us, free of charge, to use, edit, crop and publish the property's photos, videos and description on this website, on social media, on property portals and in adverts in order to market it, and to keep a record of it after it is sold or withdrawn.",
      "Tell us straight away if the property is sold or withdrawn, or if its details change. We are not responsible for a listing being out of date because we were not told.",
      "A listing with us is not exclusive unless we agree that in writing.",
    ],
  },

  construction: {
    title: "Design, construction and second homes",
    clauses: [
      "Design, construction, project management and looking after a property in your absence are provided only under a separate written agreement.",
      "Drawings, cost estimates and timelines shared before that agreement are indicative. Building depends on approvals, site and soil conditions, the availability of materials and labour, and the weather, including the monsoon, and can take longer or cost more than first estimated.",
      "Features such as solar power, rainwater harvesting and natural ventilation describe what we aim for. Whether they suit a particular home depends on its site, budget and approvals.",
      "We may work with independent architects, engineers and contractors. Their responsibilities are set out in the relevant agreement.",
    ],
  },

  returns: {
    title: "Rental income and returns",
    clauses: [
      "Any mention of rental potential, income, occupancy or rising values is an illustration, not a promise. We do not guarantee any return, rent, resale price or increase in value.",
      "Running a property as a rental or a homestay may need registration, licences and taxes. Those are your responsibility.",
    ],
  },

  rera: {
    title: "RERA and other laws",
    clauses: [
      `Individual plots and homes sold by their owners are not always part of a project that must be registered under the Real Estate (Regulation and Development) Act, 2016. Where a listing is part of a project that must be, ask us for its registration number and check it with the ${contact.address.region} Real Estate Regulatory Authority before you pay anything.`,
      "Where the law requires us to be registered as a real estate agent for a transaction, our registration details are given in the transaction agreement and are available on request.",
    ],
  },

  messages: {
    title: "Calls, messages and your details",
    clauses: [
      "When you send us an enquiry, a form or a message, you agree that we may contact you about it, and about similar properties, by phone, WhatsApp, SMS or email, even if your number is registered on the National Customer Preference Register. You can ask us to stop at any time.",
      "Messages sent through WhatsApp or other apps are also covered by those apps' own terms.",
      "Only what we confirm in writing binds us. Please ask us to confirm anything important in writing.",
      <>How we collect, use and protect personal information is set out in our {privacyLink}.</>,
      "Properties you save as favourites are stored only in your own browser. Clearing its data removes them.",
    ],
  },

  use: {
    title: "Using the website",
    clauses: [
      list("You agree not to:", [
        "use the website for anything unlawful, fraudulent or misleading;",
        "give false information or pretend to be someone else;",
        "copy, scrape or harvest listings, photos or contact details, by hand or with automated tools, or republish them elsewhere without our written permission;",
        "send spam or unsolicited offers to owners or buyers you found through us;",
        "upload viruses or anything harmful, or try to reach parts of the website that are not public;",
        "interfere with how the website works or how others use it.",
      ]),
      "We may block or limit your access to the website, or remove anything you have sent us, if we believe you have broken these terms.",
    ],
  },

  content: {
    title: "Our content",
    clauses: [
      "The website's text, design, layout, name, logo, photos and code belong to us or to those who licensed them to us. You may view and share pages for your own personal use. Any other use, including copying for a commercial purpose, needs our written permission.",
      <>Owners keep the rights to the photos they send us, subject to the permission in <Ref to="owners" />.</>,
    ],
  },

  others: {
    title: "Other websites and services",
    clauses: [
      "The website links to and uses services run by others, such as Google Maps, Google reviews and WhatsApp. We do not control them and are not responsible for their content, accuracy, availability or how they handle your information.",
      "Map pins show the approximate area of a property, not its exact boundaries.",
    ],
  },

  warranties: {
    title: "No warranties",
    clauses: [
      "The website and its content are provided “as is” and “as available”. To the fullest extent the law allows, we make no promise, express or implied, that the website will be accurate, complete, uninterrupted, secure or free from errors or viruses.",
      "We give no warranty about any property's title, area, boundaries, condition, approvals, value, legality or suitability for your purpose, or that any transaction will be completed.",
    ],
  },

  liability: {
    title: "Limits on our liability",
    clauses: [
      list("To the fullest extent the law allows, neither we nor our partners, staff or agents are liable for:", [
        "any indirect, special or consequential loss, or any loss of profit, rent, opportunity, goodwill or data;",
        "anything done or not done by an owner, seller, buyer, tenant, developer, contractor, bank, government office or anyone else who is not us, including anything they told you;",
        "any defect in a property's title, area, boundaries, access, approvals, permitted use or condition;",
        "changes in law, government policy, land records or approvals;",
        "decisions you make on the strength of the website without making your own checks;",
        "the website being unavailable or slow, or being affected by errors, viruses or unauthorised access;",
        "money paid other than under a signed agreement with us, or fraud by anyone pretending to be us.",
      ]),
      "If we are found liable to you despite these terms, our total liability for all claims about the website and our services is limited to the fees you actually paid us, in the 12 months before the claim, for the service the claim is about, or ₹1,000 if you paid us nothing.",
      "Nothing in these terms limits any liability that the law does not allow to be limited, such as liability for fraud.",
    ],
  },

  indemnity: {
    title: "Indemnity",
    clauses: [
      "You agree to compensate us, and our partners, staff and agents, for any claim, loss, penalty or cost, including reasonable legal fees, that arises from your breaking these terms or the law, from information or material you give us, from a property you list with us, or from your dealings with buyers, owners or anyone else you meet through us.",
    ],
  },

  "beyond-control": {
    title: "Events beyond our control",
    clauses: [
      "We are not responsible for any delay or failure caused by events beyond our reasonable control, including landslides, earthquakes, floods, heavy rain, road closures, strikes and bandhs, epidemics, lockdowns, government action, war, civil unrest, power cuts and failures of the internet or of services we depend on.",
    ],
  },

  changes: {
    title: "Changes",
    clauses: [
      "We may change, suspend or stop any part of the website, and change, mark as sold or remove any listing, at any time and without notice.",
      "We may update these terms. The date at the top shows when they last changed, and they apply from that date. If you keep using the website, you accept them. Changes do not affect a transaction agreement that has already been signed.",
    ],
  },

  law: {
    title: "Law and disputes",
    clauses: [
      "These terms are governed by the laws of India.",
      <>
        If you have a complaint, please contact us first (<Ref to="contact" />) so that we can try to put it right.
        If it is not settled within 30 days, the courts at {courts} have exclusive jurisdiction, subject to any
        right you have under the Consumer Protection Act, 2019 to go to a consumer commission.
      </>,
    ],
  },

  general: {
    title: "General",
    clauses: [
      "These terms, our Privacy Policy and any transaction agreement are the whole agreement between you and us about the website and our services.",
      "If any part of these terms is found to be invalid, the rest still applies.",
      "If we do not enforce a right straight away, we have not given it up.",
      "You may not transfer your rights under these terms without our written consent. We may transfer ours to a business that takes over our services.",
      "If these terms are translated, the English version prevails.",
    ],
  },

  contact: {
    title: "Complaints and contact",
    clauses: [
      list(
        <>
          For questions or complaints about the website, a listing or our services, contact{" "}
          {siteConfig.grievanceOfficer ? `${siteConfig.grievanceOfficer}, who handles complaints for ${name}` : name}:
        </>,
        [
          <>
            Phone and WhatsApp:{" "}
            <a href={tel} className="text-ice-600 underline decoration-ice-300 underline-offset-2">
              {contact.phone}
            </a>
          </>,
          ...(contact.email
            ? [
                <>
                  Email:{" "}
                  <a href={`mailto:${contact.email}`} className="text-ice-600 underline decoration-ice-300 underline-offset-2">
                    {contact.email}
                  </a>
                </>,
              ]
            : []),
          <>Office: {contact.addressLine}</>,
        ]
      ),
      "We acknowledge a complaint within 24 hours and aim to resolve it within 15 days of receiving it.",
      "To report a listing you believe is false, unlawful or posted without the owner's permission, contact us the same way and we will review it promptly.",
    ],
  },
};

const summary = [
  "We are a property agent. Most properties on this site belong to their owners, not to us, and we are not a party to your purchase.",
  "Listings, prices, sizes and photos are information only. They are not an offer, and they can change.",
  "Check every property yourself, with your own lawyer, before you pay anything. Our checks do not replace yours.",
  "We never take payments through this website. Pay only under a signed agreement, into the account it names.",
];

export default function Terms() {
  return (
    <div className="bg-white pb-24 pt-32 sm:pt-36">
      <Container className="max-w-3xl">
        <p className="mb-3 text-xs font-medium uppercase tracking-[0.22em] text-ice-600">Legal</p>
        <h1 className="font-display text-[1.75rem] leading-[1.14] text-navy-950 sm:text-4xl">Terms &amp; Conditions</h1>
        <p className="mt-3 text-sm text-ink-500">Last updated {LAST_UPDATED}</p>

        <div className="mt-8 rounded-2xl bg-mist-100 p-5 sm:p-6">
          <h2 className="font-display text-lg text-navy-950">The short version</h2>
          <ul className="mt-3 space-y-2.5 text-[0.9375rem] leading-relaxed text-ink-700">
            {summary.map((point) => (
              <li key={point} className="flex gap-3">
                <span aria-hidden className="mt-[0.6rem] h-1 w-3 shrink-0 bg-brass-400" />
                {point}
              </li>
            ))}
            <li className="flex gap-3">
              <span aria-hidden className="mt-[0.6rem] h-1 w-3 shrink-0 bg-brass-400" />
              <span>
                Our liability is limited as set out in <Ref to="liability" />. The full terms below are what apply.
              </span>
            </li>
          </ul>
        </div>

        <nav aria-label="Contents" className="mt-10 border-y border-mist-200 py-6">
          <h2 className="text-xs font-medium uppercase tracking-[0.18em] text-ink-500">Contents</h2>
          <ol className="mt-4 grid grid-cols-1 gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
            {order.map((id, i) => (
              <li key={id}>
                <a href={`#${id}`} className="flex gap-2 py-1 text-ink-700 transition-colors hover:text-ice-600">
                  <span className="w-6 shrink-0 tabular-nums text-ink-500">{i + 1}.</span>
                  {sections[id].title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-10 space-y-12">
          {order.map((id, i) => (
            <section key={id} id={id} className="scroll-mt-28">
              <h2 className="font-display text-xl text-navy-950">
                <span className="mr-2 text-ice-600">{i + 1}.</span>
                {sections[id].title}
              </h2>
              <ol className="mt-4 space-y-3.5 text-[0.9375rem] leading-relaxed text-ink-700">
                {sections[id].clauses.map((clause, j) => (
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
