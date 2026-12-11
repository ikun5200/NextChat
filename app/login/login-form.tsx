"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import BotIcon from "../icons/nextchat-bot.svg";
import EyeIcon from "../icons/eye.svg";
import EyeOffIcon from "../icons/eye-off.svg";
import styles from "./login.module.scss";

export function LoginForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [from, setFrom] = useState("/");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const target = params.get("from");
    if (target && target.startsWith("/") && !target.startsWith("//")) {
      setFrom(target);
    }
    if (params.get("error") === "not-configured") {
      setError("服务端尚未配置访问密码，请设置 CODE 环境变量后重启容器。");
    }
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;
    if (!password.trim()) {
      setError("请输入访问密码");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(data?.error?.message || "密码错误，请重试");
        return;
      }

      router.replace(from);
      router.refresh();
    } catch {
      setError("网络错误，请稍后重试");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.orbOne} aria-hidden="true" />
      <div className={styles.orbTwo} aria-hidden="true" />
      <div className={styles.grid} aria-hidden="true" />

      <main className={styles.card}>
        <div className={styles.brand}>
          <div className={styles.logo} aria-hidden="true">
            <BotIcon />
          </div>
          <div>
            <h1 className={styles.title}>NextChat</h1>
            <p className={styles.subtitle}>轻后端 · 安全访问</p>
          </div>
        </div>

        <div className={styles.divider} />

        <form className={styles.form} onSubmit={submit}>
          <label className={styles.label} htmlFor="access-password">
            访问密码
          </label>
          <div className={styles.inputWrap}>
            <input
              id="access-password"
              className={styles.input}
              type={showPassword ? "text" : "password"}
              value={password}
              autoFocus
              autoComplete="current-password"
              placeholder="请输入访问密码"
              onChange={(event) => {
                setPassword(event.currentTarget.value);
                if (error) setError("");
              }}
            />
            <button
              type="button"
              className={styles.eyeButton}
              aria-label={showPassword ? "隐藏密码" : "显示密码"}
              onClick={() => setShowPassword((value) => !value)}
            >
              {showPassword ? <EyeOffIcon /> : <EyeIcon />}
            </button>
          </div>

          {error && (
            <div className={styles.error} role="alert">
              {error}
            </div>
          )}

          <button
            className={styles.submit}
            type="submit"
            disabled={loading}
          >
            {loading ? <span className={styles.spinner} /> : null}
            {loading ? "验证中…" : "进入 NextChat"}
          </button>
        </form>

        <div className={styles.footer}>
          <span className={styles.lockDot} />
          接口地址与密钥由服务端托管，不会发送到浏览器
        </div>
      </main>
    </div>
  );
}
