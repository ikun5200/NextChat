import packageJson from "../../package.json";
import { DEFAULT_INPUT_TEMPLATE } from "../constant";

// This project is a pure static frontend. It always runs in "export" mode,
// which makes the client talk to model providers directly from the browser.
export const getBuildConfig = () => {
  return {
    version: "v" + packageJson.version,
    buildMode: "export" as const,
    isApp: true,
    template: DEFAULT_INPUT_TEMPLATE,
  };
};

export type BuildConfig = ReturnType<typeof getBuildConfig>;
