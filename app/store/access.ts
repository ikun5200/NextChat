import {
  GoogleSafetySettingsThreshold,
  ServiceProvider,
  StoreKey,
  OPENAI_BASE_URL,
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

const DEFAULT_OPENAI_URL =
  process.env.NEXT_PUBLIC_OPENAI_BASE_URL || OPENAI_BASE_URL;
const DEFAULT_OPENAI_API_KEY =
  process.env.NEXT_PUBLIC_OPENAI_API_KEY || "";
const DEFAULT_MODEL =
  process.env.NEXT_PUBLIC_DEFAULT_MODEL || "cn:deepseek-v4.1-flash";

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
  hideUserApiKey: false,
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
      return ensure(get(), ["openaiApiKey"]);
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

    // The static build has no access-code gate; API keys are checked by the
    // providers themselves. Keep this helper so callers don't need branching.
    isAuthorized() {
      return true;
    },
  }),
  {
    name: StoreKey.Access,
    version: 3,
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

      return state as any;
    },
  },
);
