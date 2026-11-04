import { createContext } from "react-router";

/** Carries the Worker's `env` (bindings) and `ctx` into loaders/actions via React Router's context provider. Set once per request in workers/app.ts. */
export const cloudflareContext = createContext<{ env: Env; ctx: ExecutionContext }>();
