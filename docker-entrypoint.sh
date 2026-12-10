#!/bin/sh
set -e

CONFIG_FILE=/usr/share/nginx/html/config.json

BASE_URL_VALUE="${OPENAI_BASE_URL:-${BASE_URL:-${NEXT_PUBLIC_OPENAI_BASE_URL:-}}}"
API_KEY_VALUE="${OPENAI_API_KEY:-${NEXT_PUBLIC_OPENAI_API_KEY:-}}"
PASSWORD_VALUE="${CODE:-${PAGE_PASSWORD:-${NEXT_PUBLIC_PAGE_PASSWORD:-}}}"
# Original NextChat allowed a comma-separated CODE list; use the first one.
PASSWORD_VALUE="${PASSWORD_VALUE%%,*}"
MODEL_VALUE="${DEFAULT_MODEL:-${NEXT_PUBLIC_DEFAULT_MODEL:-cn:deepseek-v4.1-flash}}"

escape_json() {
  printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g'
}

cat > "$CONFIG_FILE" <<EOF
{
  "openaiUrl": "$(escape_json "$BASE_URL_VALUE")",
  "openaiApiKey": "$(escape_json "$API_KEY_VALUE")",
  "pagePassword": "$(escape_json "$PASSWORD_VALUE")",
  "defaultModel": "$(escape_json "$MODEL_VALUE")"
}
EOF

echo "[entrypoint] runtime config written (api key: $([ -n "$API_KEY_VALUE" ] && echo set || echo empty), password: $([ -n "$PASSWORD_VALUE" ] && echo set || echo empty))"

exec nginx -g 'daemon off;'
