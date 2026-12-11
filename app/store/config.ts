import { LLMModel } from "../client/api";
import { DalleQuality, DalleStyle, ModelSize } from "../typing";
import { getClientConfig } from "../config/client";
import {
  DEFAULT_INPUT_TEMPLATE,
  DEFAULT_MODELS,
  DEFAULT_SIDEBAR_WIDTH,
  StoreKey,
  ServiceProvider,
} from "../constant";
import { createPersistStore } from "../utils/store";
import { useAccessStore } from "./access";

export type ModelType = (typeof DEFAULT_MODELS)[number]["name"];

export enum SubmitKey {
  Enter = "Enter",
  CtrlEnter = "Ctrl + Enter",
  ShiftEnter = "Shift + Enter",
  AltEnter = "Alt + Enter",
  MetaEnter = "Meta + Enter",
}

export enum Theme {
  Auto = "auto",
  Dark = "dark",
  Light = "light",
}

export type ThinkingMode =
  | "auto"
  | "openai"
  | "deepseek"
  | "anthropic"
  | "anthropic-budget"
  | "gemini"
  | "gemini-budget"
  | "qwen"
  | "compat";

const config = getClientConfig();

export const DEFAULT_CONFIG = {
  lastUpdate: Date.now(), // timestamp, to merge state

  submitKey: SubmitKey.Enter,
  avatar: "1f603",
  fontSize: 14,
  fontFamily: "",
  theme: Theme.Auto as Theme,
  tightBorder: false,
  sendPreviewBubble: true,
  enableAutoGenerateTitle: true,
  sidebarWidth: DEFAULT_SIDEBAR_WIDTH,

  enableCodeFold: true, // code fold config

  disablePromptHint: false,

  dontShowMaskSplashScreen: false, // dont show splash screen when create chat
  hideBuiltinMasks: false, // dont add builtin masks

  customModels: "",
  models: [] as LLMModel[],

  modelConfig: {
    model: "cn:deepseek-v4.1-flash" as ModelType,
    providerName: "OpenAI" as ServiceProvider,
    temperature: 0.5,
    top_p: 1,
    max_tokens: 4000,
    presence_penalty: 0,
    frequency_penalty: 0,
    sendMemory: true,
    historyMessageCount: 4,
    compressMessageLengthThreshold: 1000,
    compressModel: "",
    compressProviderName: "",
    enableInjectSystemPrompts: true,
    template: config?.template ?? DEFAULT_INPUT_TEMPLATE,
    size: "1024x1024" as ModelSize,
    quality: "standard" as DalleQuality,
    style: "vivid" as DalleStyle,
    // 0 = off, 1 = minimal, 2 = low, 3 = medium, 4 = high, 5 = xhigh, 6 = max
    thinkingLevel: 3,
    thinkingMode: "auto" as ThinkingMode,
  },
};

export type ChatConfig = typeof DEFAULT_CONFIG;

export type ModelConfig = ChatConfig["modelConfig"];

export function limitNumber(
  x: number,
  min: number,
  max: number,
  defaultValue: number,
) {
  if (isNaN(x)) {
    return defaultValue;
  }

  return Math.min(max, Math.max(min, x));
}

export const ModalConfigValidator = {
  model(x: string) {
    return x as ModelType;
  },
  max_tokens(x: number) {
    return limitNumber(x, 0, 512000, 1024);
  },
  presence_penalty(x: number) {
    return limitNumber(x, -2, 2, 0);
  },
  frequency_penalty(x: number) {
    return limitNumber(x, -2, 2, 0);
  },
  temperature(x: number) {
    return limitNumber(x, 0, 2, 1);
  },
  top_p(x: number) {
    return limitNumber(x, 0, 1, 1);
  },
};

export const useAppConfig = createPersistStore(
  { ...DEFAULT_CONFIG },
  (set, get) => ({
    reset() {
      set(() => ({ ...DEFAULT_CONFIG }));
    },

    mergeModels(newModels: LLMModel[]) {
      if (!newModels || newModels.length === 0) {
        return;
      }

      const defaultModel = useAccessStore.getState().defaultModel;
      const seen = new Set<string>();
      const models = newModels
        .filter((model) => !!model?.name)
        .filter((model) => {
          const key = `${model.name}@${model?.provider?.id ?? ""}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .map((model, index) => ({
          ...model,
          available: true,
          sorted: index,
          isDefault: model.name === defaultModel,
        }));

      if (defaultModel && !models.some((model) => model.name === defaultModel)) {
        models.unshift({
          name: defaultModel,
          displayName: defaultModel,
          available: true,
          sorted: -1,
          isDefault: true,
          provider: {
            id: "openai",
            providerName: "OpenAI",
            providerType: "openai",
            sorted: 1,
          },
        });
      }

      set(() => ({ models }));
    },

    allModels() {},
  }),
  {
    name: StoreKey.Config,
    version: 5.0,

    merge(persistedState, currentState) {
      const state = persistedState as ChatConfig | undefined;
      if (!state) return { ...currentState };
      // The model list is always supplied by the server at runtime. Never
      // resurrect the old built-in list from localStorage.
      return { ...currentState, ...state, models: [] };
    },

    migrate(persistedState, version) {
      const state = persistedState as ChatConfig;

      if (version < 3.4) {
        state.modelConfig.sendMemory = true;
        state.modelConfig.historyMessageCount = 4;
        state.modelConfig.compressMessageLengthThreshold = 1000;
        state.modelConfig.frequency_penalty = 0;
        state.modelConfig.top_p = 1;
        state.modelConfig.template = DEFAULT_INPUT_TEMPLATE;
        state.dontShowMaskSplashScreen = false;
        state.hideBuiltinMasks = false;
      }

      if (version < 3.5) {
        state.customModels = "claude,claude-100k";
      }

      if (version < 3.6) {
        state.modelConfig.enableInjectSystemPrompts = true;
      }

      if (version < 3.7) {
        state.enableAutoGenerateTitle = true;
      }

      if (version < 3.8) {
        state.lastUpdate = Date.now();
      }

      if (version < 3.9) {
        state.modelConfig.template =
          state.modelConfig.template !== DEFAULT_INPUT_TEMPLATE
            ? state.modelConfig.template
            : config?.template ?? DEFAULT_INPUT_TEMPLATE;
      }

      if (version < 4.1) {
        state.modelConfig.compressModel =
          DEFAULT_CONFIG.modelConfig.compressModel;
        state.modelConfig.compressProviderName =
          DEFAULT_CONFIG.modelConfig.compressProviderName;
      }

      if (version < 4.2) {
        delete (state as any).ttsConfig;
        delete (state as any).realtimeConfig;
        delete (state as any).enableArtifacts;
      }

      if (version < 5) {
        state.models = [];
        state.customModels = "";
        state.modelConfig.model = "cn:deepseek-v4.1-flash";
        state.modelConfig.providerName = ServiceProvider.OpenAI;
        state.modelConfig.compressModel = "";
        state.modelConfig.compressProviderName = "";
        state.modelConfig.thinkingMode = "auto";
        state.modelConfig.thinkingLevel = 3;
      }

      return state as any;
    },
  },
);
