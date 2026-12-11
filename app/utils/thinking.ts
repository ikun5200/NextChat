import type { ThinkingMode } from "../store/config";

export type { ThinkingMode };

export type ThinkingLevelInfo = {
  value: number;
  key: string;
  label: string;
  effort: "none" | "minimal" | "low" | "medium" | "high" | "xhigh" | "max";
  budget: number;
  geminiLevel: "minimal" | "low" | "medium" | "high" | "xhigh";
};

export const THINKING_LEVELS: ThinkingLevelInfo[] = [
  {
    value: 0,
    key: "off",
    label: "关闭",
    effort: "none",
    budget: 0,
    geminiLevel: "minimal",
  },
  {
    value: 1,
    key: "minimal",
    label: "极简",
    effort: "minimal",
    budget: 1024,
    geminiLevel: "minimal",
  },
  {
    value: 2,
    key: "low",
    label: "低",
    effort: "low",
    budget: 2048,
    geminiLevel: "low",
  },
  {
    value: 3,
    key: "medium",
    label: "中",
    effort: "medium",
    budget: 4096,
    geminiLevel: "medium",
  },
  {
    value: 4,
    key: "high",
    label: "高",
    effort: "high",
    budget: 8192,
    geminiLevel: "high",
  },
  {
    value: 5,
    key: "xhigh",
    label: "极高",
    effort: "xhigh",
    budget: 16384,
    geminiLevel: "xhigh",
  },
  {
    value: 6,
    key: "max",
    label: "最大",
    effort: "max",
    budget: 32768,
    geminiLevel: "high",
  },
];

export type ThinkingModeInfo = {
  value: ThinkingMode;
  label: string;
  shortLabel: string;
  description: string;
};

export const THINKING_MODES: ThinkingModeInfo[] = [
  {
    value: "auto",
    label: "自动（模型默认）",
    shortLabel: "自动",
    description: "不发送思考参数，完全由上游模型决定是否思考。",
  },
  {
    value: "openai",
    label: "OpenAI · reasoning_effort",
    shortLabel: "OpenAI",
    description: "发送 reasoning_effort，适用于 GPT-5 / o 系列及兼容接口。",
  },
  {
    value: "deepseek",
    label: "DeepSeek · thinking",
    shortLabel: "DeepSeek",
    description: "发送 thinking 开关与 reasoning_effort，适用于 DeepSeek V4 等。",
  },
  {
    value: "anthropic",
    label: "Anthropic · adaptive",
    shortLabel: "Anthropic",
    description: "发送 thinking: adaptive 与 output_config.effort，适用于新 Claude。",
  },
  {
    value: "anthropic-budget",
    label: "Anthropic · budget_tokens",
    shortLabel: "Claude 预算",
    description: "发送 thinking.enabled 与 budget_tokens，适用于旧版 Claude。",
  },
  {
    value: "gemini",
    label: "Gemini · thinkingLevel",
    shortLabel: "Gemini",
    description: "发送 thinkingConfig.thinkingLevel，适用于 Gemini 3 / 4。",
  },
  {
    value: "gemini-budget",
    label: "Gemini · thinkingBudget",
    shortLabel: "Gemini 预算",
    description: "发送 thinkingConfig.thinkingBudget，适用于 Gemini 2.5。",
  },
  {
    value: "qwen",
    label: "Qwen / GLM · enable_thinking",
    shortLabel: "Qwen/GLM",
    description: "发送 enable_thinking 与 chat_template_kwargs，适用于通义/GLM/vLLM。",
  },
  {
    value: "compat",
    label: "全兼容 · 广播所有参数",
    shortLabel: "全兼容",
    description: "同时发送各厂商思考参数，适合不确定上游实现时使用。",
  },
];

export function normalizeThinkingLevel(level: unknown): number {
  const value = typeof level === "number" ? level : Number(level);
  if (!Number.isFinite(value)) return 3;
  return Math.max(0, Math.min(THINKING_LEVELS.length - 1, Math.round(value)));
}

export function getThinkingLevelInfo(level: unknown): ThinkingLevelInfo {
  return THINKING_LEVELS[normalizeThinkingLevel(level)];
}

export function getThinkingModeInfo(mode: unknown): ThinkingModeInfo {
  return (
    THINKING_MODES.find((item) => item.value === mode) ??
    THINKING_MODES[0]
  );
}

/**
 * Convert the unified thinking mode + level into the parameter names used by
 * the major providers. Unknown fields are ignored by most OpenAI-compatible
 * gateways; the "compat" mode intentionally broadcasts all of them.
 */
export function buildThinkingPayload(
  mode: ThinkingMode | string | undefined,
  level: unknown,
): Record<string, any> {
  if (!mode || mode === "auto") return {};

  const info = getThinkingLevelInfo(level);
  const enabled = info.value > 0;
  const payload: Record<string, any> = {};

  const anthropicEffort =
    info.effort === "minimal" ? "low" : info.effort;

  switch (mode) {
    case "openai":
      payload.reasoning_effort = info.effort;
      break;

    case "deepseek":
      payload.thinking = { type: enabled ? "enabled" : "disabled" };
      payload.reasoning_effort = info.effort;
      break;

    case "anthropic":
      payload.thinking = enabled
        ? { type: "adaptive" }
        : { type: "disabled" };
      if (enabled) {
        payload.output_config = { effort: anthropicEffort };
      }
      break;

    case "anthropic-budget":
      payload.thinking = enabled
        ? { type: "enabled", budget_tokens: info.budget }
        : { type: "disabled" };
      break;

    case "gemini":
      payload.thinkingConfig = enabled
        ? {
            thinkingLevel: info.geminiLevel,
            includeThoughts: true,
          }
        : {
            thinkingBudget: 0,
            includeThoughts: false,
          };
      break;

    case "gemini-budget":
      payload.thinkingConfig = {
        thinkingBudget: enabled ? info.budget : 0,
        includeThoughts: enabled,
      };
      break;

    case "qwen":
      payload.enable_thinking = enabled;
      payload.chat_template_kwargs = { enable_thinking: enabled };
      break;

    case "compat":
      payload.reasoning_effort = info.effort;
      payload.thinking = { type: enabled ? "enabled" : "disabled" };
      if (enabled) {
        payload.output_config = { effort: anthropicEffort };
      }
      payload.thinkingConfig = enabled
        ? {
            thinkingLevel: info.geminiLevel,
            thinkingBudget: info.budget,
            includeThoughts: true,
          }
        : {
            thinkingBudget: 0,
            includeThoughts: false,
          };
      payload.enable_thinking = enabled;
      payload.chat_template_kwargs = { enable_thinking: enabled };
      break;

    default:
      break;
  }

  return payload;
}
