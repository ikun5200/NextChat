export type RuntimeConfig = {
  openaiUrl?: string;
  openaiApiKey?: string;
  pagePassword?: string;
  defaultModel?: string;
};

let cached: Promise<RuntimeConfig> | null = null;

// Loaded by the Docker entrypoint from environment variables. In a static
// Vercel build this file is `{}` and the build-time NEXT_PUBLIC_* values are
// used instead.
export function loadRuntimeConfig(): Promise<RuntimeConfig> {
  if (cached) return cached;
  cached = fetch("/config.json", { cache: "no-store" })
    .then((res) => (res.ok ? res.json() : ({} as RuntimeConfig)))
    .catch(() => ({} as RuntimeConfig));
  return cached;
}
