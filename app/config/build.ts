import packageJson from "../../package.json";
import { DEFAULT_INPUT_TEMPLATE } from "../constant";

// Light backend: the browser talks to the same-origin /api/openai proxy and
// never receives the upstream URL or key.
export const getBuildConfig = () => {
  return {
    version: "v" + packageJson.version,
    buildMode: "export" as const,
    isApp: true,
    template: DEFAULT_INPUT_TEMPLATE,
  };
};

export type BuildConfig = ReturnType<typeof getBuildConfig>;
