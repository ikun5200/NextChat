import {
  GoogleSafetySettingsThreshold,
  ServiceProvider,
  StoreKey,
  ANTHROPIC_BASE_URL,
  GEMINI_BASE_URL,
  BAIDU_BASE_URL,
  BYTEDANCE_BASE_URL,
  ALIBABA_BASE_URL,
  TENCENT_BASE_URL,
  MOONSHOT_BASE_URL,
  IFLYTEK_BASE_URL,
  DEEPSEEK_BASE_URL,
  XAI_BASE_URL,
  CHATGLM_BASE_URL,
  SILICONFLOW_BASE_URL,
  AI302_BASE_URL,
} from "../constant";
import { createPersistStore } from "../utils/store";
import { ensure } from "../utils/clone";

// The browser never receives the upstream URL or key. All OpenAI-compatible
// requests go through the server-side proxy at /api/openai.
const DEFAULT_OPENAI_URL = "/api/openai";
const DEFAULT_OPENAI_API_KEY = "";
const DEFAULT_MODEL = "cn:deepseek-v4.1-flash";

const DEFAULT_ACCESS_STATE = {
  useCustomConfig: true,

  provider: ServiceProvider.OpenAI,

  // openai
  openaiUrl: DEFAULT_OPENAI_URL,
  openaiApiKey: DEFAULT_OPENAI_API_KEY,

  // azure
  azureUrl: "",
  azureApiKey: "",
  azureApiVersion: "2023-08-01-preview",

  // google ai studio
  googleUrl: GEMINI_BASE_URL,
  googleApiKey: "",
  googleApiVersion: "v1",
  googleSafetySettings: GoogleSafetySettingsThreshold.BLOCK_ONLY_HIGH,

  // anthropic
  anthropicUrl: ANTHROPIC_BASE_URL,
  anthropicApiKey: "",
  anthropicApiVersion: "2023-06-01",

  // baidu
  baiduUrl: BAIDU_BASE_URL,
  baiduApiKey: "",
  baiduSecretKey: "",

  // bytedance
  bytedanceUrl: BYTEDANCE_BASE_URL,
  bytedanceApiKey: "",

  // alibaba
  alibabaUrl: ALIBABA_BASE_URL,
  alibabaApiKey: "",

  // moonshot
  moonshotUrl: MOONSHOT_BASE_URL,
  moonshotApiKey: "",

  // tencent
  tencentUrl: TENCENT_BASE_URL,
  tencentSecretKey: "",
  tencentSecretId: "",

  // iflytek
  iflytekUrl: IFLYTEK_BASE_URL,
  iflytekApiKey: "",
  iflytekApiSecret: "",

  // deepseek
  deepseekUrl: DEEPSEEK_BASE_URL,
  deepseekApiKey: "",

  // xai
  xaiUrl: XAI_BASE_URL,
  xaiApiKey: "",

  // chatglm
  chatglmUrl: CHATGLM_BASE_URL,
  chatglmApiKey: "",

  // siliconflow
  siliconflowUrl: SILICONFLOW_BASE_URL,
  siliconflowApiKey: "",

  // 302.AI
  ai302Url: AI302_BASE_URL,
  ai302ApiKey: "",

  // model list controls (formerly server-provided)
  hideUserApiKey: true,
  hideBalanceQuery: false,
  disableGPT4: false,
  disableFastLink: false,
  customModels: "",
  defaultModel: DEFAULT_MODEL,
  visionModels: "",
};

export const useAccessStore = createPersistStore(
  { ...DEFAULT_ACCESS_STATE },

  (set, get) => ({
    getVisionModels() {
      return get().visionModels;
    },

    isValidOpenAI() {
      // The API key lives on the server, so the browser-side config is always
      // considered valid once the session cookie has been accepted.
      return true;
    },

    isValidAzure() {
      return ensure(get(), ["azureUrl", "azureApiKey", "azureApiVersion"]);
    },

    isValidGoogle() {
      return ensure(get(), ["googleApiKey"]);
    },

    isValidAnthropic() {
      return ensure(get(), ["anthropicApiKey"]);
    },

    isValidBaidu() {
      return ensure(get(), ["baiduApiKey", "baiduSecretKey"]);
    },

    isValidByteDance() {
      return ensure(get(), ["bytedanceApiKey"]);
    },

    isValidAlibaba() {
      return ensure(get(), ["alibabaApiKey"]);
    },

    isValidTencent() {
      return ensure(get(), ["tencentSecretKey", "tencentSecretId"]);
    },

    isValidMoonshot() {
      return ensure(get(), ["moonshotApiKey"]);
    },
    isValidIflytek() {
      return ensure(get(), ["iflytekApiKey"]);
    },
    isValidDeepSeek() {
      return ensure(get(), ["deepseekApiKey"]);
    },

    isValidXAI() {
      return ensure(get(), ["xaiApiKey"]);
    },

    isValidChatGLM() {
      return ensure(get(), ["chatglmApiKey"]);
    },

    isValidSiliconFlow() {
      return ensure(get(), ["siliconflowApiKey"]);
    },

    // The server session is the source of truth for access control; the
    // browser-side API key no longer exists.
    isAuthorized() {
      return true;
    },
  }),
  {
    name: StoreKey.Access,
    version: 4,
    migrate(persistedState, version) {
      const state = persistedState as Record<string, any>;

      if (version < 2) {
        state.openaiApiKey = state.token;
        state.azureApiVersion = "2023-08-01-preview";
      }

      if (version < 3) {
        // Older builds stored relative proxy endpoints such as `/api/openai`.
        // They no longer exist, so fall back to the direct provider URLs.
        const defaults = DEFAULT_ACCESS_STATE as Record<string, any>;
        for (const key of Object.keys(defaults)) {
          if (!key.endsWith("Url")) continue;
          if (!state[key] || String(state[key]).startsWith("/api/")) {
            state[key] = defaults[key];
          }
        }
        delete state.accessCode;
        delete state.needCode;
        delete state.stabilityUrl;
        delete state.stabilityApiKey;
        delete state.edgeTTSVoiceName;
        if (state.provider === "Stability") {
          state.provider = ServiceProvider.OpenAI;
        }
      }

      if (version < 4) {
        // Light-backend migration: the upstream URL/key moved to server-side
        // environment variables and must never be persisted in the browser.
        state.useCustomConfig = true;
        state.provider = ServiceProvider.OpenAI;
        state.openaiUrl = DEFAULT_OPENAI_URL;
        state.openaiApiKey = "";
        state.hideUserApiKey = true;
        state.customModels = "";
        state.visionModels = "";
        state.defaultModel = DEFAULT_MODEL;
      }

      return state as any;
    },
  },
);
