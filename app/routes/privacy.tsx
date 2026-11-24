import { Link } from "react-router";
import { LegalDocument, legalLinkClass, list, sectionRef, type LegalSection } from "~/components/legal/LegalDocument";
import { siteConfig } from "~/config";
import { pageMeta } from "~/lib/seo";
import type { Route } from "./+types/privacy";

const LAST_UPDATED = "5 November 2026";

export function meta({ matches }: Route.MetaArgs) {
  return pageMeta(matches, {
    title: `Privacy Policy — ${siteConfig.name}`,
    description: `How ${siteConfig.name} collects, uses, shares and protects your personal information, and how to see, correct or delete it.`,
    path: "/privacy",
    // Legal pages are kept out of search results.
    noindex: true,
  });
}

const { name, contact } = siteConfig;
const site = new URL(siteConfig.url).host;
const tel = `tel:${contact.phone.replace(/\s/g, "")}`;

// The order sections appear in; cross-references ("section 7") are worked out from it.
const order = [
  "about",
  "collect",
  "use",
  "share",
  "storage",
  "retention",
  "rights",
  "messages",
  "cookies",
  "security",
  "children",
  "others",
  "changes",
  "contact",
] as const;

type SectionId = (typeof order)[number];

const Ref = sectionRef(order);

const termsLink = (
  <Link to="/terms" className={legalLinkClass}>
    Terms &amp; Conditions
  </Link>
);

const sections: Record<SectionId, Omit<LegalSection, "id">> = {
  about: {
    title: "About this policy",
    clauses: [
      <>
        This policy explains how {name} (&ldquo;we&rdquo;, &ldquo;us&rdquo;, &ldquo;our&rdquo;) collects, uses,
        shares and protects personal information when you use {site} (the &ldquo;website&rdquo;) or contact us by
        phone, WhatsApp or email. Under the Digital Personal Data Protection Act, 2023, we are the data fiduciary
        responsible for your information.
      </>,
      <>
        By using the website or sending us your details you agree to this policy. Please read it together with our{" "}
        {termsLink}.
      </>,
    ],
  },

  collect: {
    title: "What we collect",
    clauses: [
      list(<>We collect only what we need for the purposes in <Ref to="use" />:</>, [
        "from the Contact form: your name, mobile number, email address if you give one, and your message;",
        "from the List Property form: your name, phone and WhatsApp numbers, email address if you give one, the type and location of the property, the details you add, and the photos and videos you upload;",
        "from WhatsApp messages, calls and emails: your number or address, your name and whatever you choose to tell us;",
        "when you go ahead with a purchase, sale or other service: the identity and property documents needed for that transaction, under the agreement for it;",
        "from your visit: technical details such as your IP address, browser and device type and the pages you open, which are handled by our hosting provider to deliver and protect the website;",
        "for our staff only: the name, username or email address, mobile number and Telegram account of each team member who signs in to manage the website, and their password (stored only in a scrambled, one-way form).",
      ]),
      "The public website does not ask for card or bank details, Aadhaar or other government ID numbers, or passwords.",
      "Photos can carry hidden details, such as where and when they were taken. Large photos are resized in your browser before they are uploaded, which removes those details; for small photos, remove them first if you would rather not share them.",
    ],
  },

  use: {
    title: "How we use it",
    clauses: [
      list("We use your information to:", [
        "reply to your enquiry and arrange site visits;",
        <>send you details of the property you asked about and of similar properties (see <Ref to="messages" />);</>,
        "check, list and market a property you send us, including publishing its photos and description;",
        "prepare and complete the agreements and paperwork for a transaction you are part of;",
        "keep the website safe and free of spam, fraud and misuse;",
        "keep records of our dealings with you and meet our legal obligations;",
        "understand, in total and without identifying anyone, how the website is used, so we can improve it.",
      ]),
      "We use your information on the basis of the consent you give when you send it to us, or where the law allows us to without consent, for example to meet a legal obligation or respond to a court order.",
      "We do not use your information for automated decisions about you.",
    ],
  },

  share: {
    title: "Who we share it with",
    clauses: [
      list("We share your information only with:", [
        "our own team, who sign in with individual accounts;",
        "the owner, buyer or tenant of a property you asked about, or their representative, only as far as needed to arrange the visit or deal you asked for;",
        "the services that run the website and our alerts: Cloudflare, which hosts the website and stores its data and uploads; Telegram, which delivers new-enquiry alerts to our team; and Google, whose maps appear on listing pages;",
        "WhatsApp (Meta), when you choose to message us on WhatsApp;",
        "lawyers, surveyors, banks and government offices, when needed to complete a transaction you are part of;",
        "the police, courts or other authorities, when the law requires it, or to protect people, property or our rights against fraud or harm.",
      ]),
      "We do not sell or rent your personal information, and we do not share it with anyone for their own advertising.",
      "When we publish a property, its photos and description become public. The owner's name and contact details are not published unless the owner agrees.",
    ],
  },

  storage: {
    title: "Where it is stored",
    clauses: [
      "Your information is stored with our hosting provider, Cloudflare. Cloudflare, Telegram and Google may process it on servers outside India. Where they do, we rely on transfers that Indian law allows and on these providers' own security and privacy commitments.",
    ],
  },

  retention: {
    title: "How long we keep it",
    clauses: [
      list("We keep information only as long as we need it:", [
        "enquiries and List Property submissions, for as long as we are dealing with you and for a reasonable period afterwards for our records, after which we delete them;",
        <>a listing's photos and description, while the listing is live and as a record after it is sold or withdrawn (see our {termsLink});</>,
        "the counters that stop spam, which are deleted automatically within minutes; the check that limits each phone number to one message an hour keeps only a scrambled code of the number, for one hour;",
        "transaction documents, for as long as the law requires us to keep them.",
      ]),
      <>You can ask us to delete your information sooner (see <Ref to="rights" />).</>,
    ],
  },

  rights: {
    title: "Your rights",
    clauses: [
      list("You have the right to:", [
        "ask what personal information we hold about you, how we use it and who we have shared it with;",
        "have it corrected, completed or brought up to date;",
        "have it deleted, unless the law requires us to keep it;",
        "withdraw your consent at any time; this does not affect what we did before, but we may then be unable to continue a service that needs the information;",
        "nominate someone to exercise these rights for you if you die or become unable to;",
        "have a complaint about how we handle your information dealt with by us.",
      ]),
      <>
        To use any of these rights, contact us as set out in <Ref to="contact" />. We may ask you to confirm your
        identity first, and we respond within 15 days.
      </>,
      "If you are not satisfied with how we have handled your complaint, you can take it to the Data Protection Board of India.",
    ],
  },

  messages: {
    title: "Messages from us",
    clauses: [
      "We may contact you about your enquiry, and about similar properties, by phone, WhatsApp, SMS or email. To stop receiving messages about other properties, reply “stop” or tell us. We will still reply to anything you ask us.",
    ],
  },

  cookies: {
    title: "Cookies and similar technology",
    clauses: [
      "The website uses no advertising cookies and does not track you across other websites.",
      list("It uses:", [
        "a sign-in cookie for our staff, set only when a team member signs in to manage the website, lasting up to 30 days;",
        "your browser's own storage to remember properties you save as favourites; this stays on your device and is never sent to us;",
        "security cookies that Cloudflare may set to tell people from automated traffic, and Cloudflare's visit counts, which work without cookies;",
        "Google Maps on listing pages, which may set its own cookies under Google's policy when the map loads.",
      ]),
      "You can block or delete cookies in your browser settings. The website still works without them; only staff sign-in needs the sign-in cookie.",
    ],
  },

  security: {
    title: "Keeping it safe",
    clauses: [
      "The website is served only over an encrypted connection. Only our team can see enquiries and submissions, through individual accounts protected by passwords that are stored in a scrambled form and locked after repeated wrong attempts. Forms are protected against automated spam.",
      "No system is completely secure. If a breach affects your information, we will tell you and the Data Protection Board of India as the law requires.",
    ],
  },

  children: {
    title: "Children",
    clauses: [
      "The website and our services are meant for adults. We do not knowingly collect information from anyone under 18. If you believe a child has sent us their details, contact us and we will delete them.",
    ],
  },

  others: {
    title: "Other websites and services",
    clauses: [
      "Links to WhatsApp, Google and other websites take you to services with their own privacy policies. We are not responsible for how they handle your information.",
    ],
  },

  changes: {
    title: "Changes to this policy",
    clauses: [
      "We may update this policy. The date at the top shows when it last changed. If a change significantly affects how we use your information, we will point it out on the website.",
    ],
  },

  contact: {
    title: "Contact and complaints",
    clauses: [
      list(
        <>
          For any question, request or complaint about your personal information, contact{" "}
          {siteConfig.grievanceOfficer ? `${siteConfig.grievanceOfficer}, who handles privacy requests for ${name}` : name}:
        </>,
        [
          <>
            Phone and WhatsApp:{" "}
            <a href={tel} className={legalLinkClass}>
              {contact.phone}
            </a>
          </>,
          ...(contact.email
            ? [
                <>
                  Email:{" "}
                  <a href={`mailto:${contact.email}`} className={legalLinkClass}>
                    {contact.email}
                  </a>
                </>,
              ]
            : []),
          <>Office: {contact.addressLine}</>,
        ]
      ),
      "We acknowledge a request or complaint within 24 hours and respond within 15 days of receiving it.",
    ],
  },
};

const summary = [
  "We collect only what you send us through the forms, WhatsApp or calls, plus what a website needs to run safely.",
  "We use it to answer you, arrange site visits, list and market your property, and keep the site free of spam.",
  "We never sell your details, and the website has no advertising trackers.",
  "We share your details only with the people needed for what you asked, and with the services that run the website.",
  <>
    You can ask to see, correct or delete your details at any time (<Ref to="rights" />).
  </>,
];

export default function Privacy() {
  return (
    <LegalDocument
      title="Privacy Policy"
      updated={LAST_UPDATED}
      summary={summary}
      sections={order.map((id) => ({ id, ...sections[id] }))}
    />
  );
}
