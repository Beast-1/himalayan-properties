import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";

import type { ReactNode } from "react";
import type { Route } from "./+types/root";
import { siteConfig } from "~/config";
import { siteBase } from "~/lib/seo";
import "./app.css";

export const links: Route.LinksFunction = () => [
  { rel: "icon", href: "/favicon.ico", sizes: "any" },
  { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
];

// Every public page sets its own tags with pageMeta (app/lib/seo.ts); this is only the fallback for
// pages without their own, such as errors. Pages read `siteUrl` to build absolute canonical and image URLs.
export function loader({ request }: Route.LoaderArgs) {
  return { siteUrl: siteBase(request) };
}

export const meta: Route.MetaFunction = () => [
  { title: `${siteConfig.name} — ${siteConfig.tagline}` },
  { name: "description", content: siteConfig.description },
];

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#03060c" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let title = "Something went wrong";
  let details = "An unexpected error occurred. Please try again.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    title = error.status === 404 ? "Page not found" : `Error ${error.status}`;
    details =
      error.status === 404
        ? "The page you're looking for doesn't exist or may have moved."
        : error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-mist-50 px-6 text-center">
      <p className="font-display text-7xl text-navy-950/15">
        {isRouteErrorResponse(error) ? error.status : "Error"}
      </p>
      <h1 className="mt-4 font-display text-3xl text-navy-950">{title}</h1>
      <p className="mt-3 max-w-md text-ink-500">{details}</p>
      {stack && (
        <pre className="mt-6 max-w-2xl overflow-x-auto rounded-xl bg-mist-100 p-4 text-left text-xs text-ink-700">
          <code>{stack}</code>
        </pre>
      )}
      <a
        href="/"
        className="mt-8 inline-flex items-center gap-2 rounded-lg bg-ice-500 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-ice-600"
      >
        Back to Home
      </a>
    </main>
  );
}
