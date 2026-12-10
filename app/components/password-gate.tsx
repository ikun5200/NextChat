"use client";

import {
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";

const STORAGE_KEY = "nextchat-page-auth";
const PASSWORD = process.env.NEXT_PUBLIC_PAGE_PASSWORD || "";

export function PasswordGate({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      setAuthed(sessionStorage.getItem(STORAGE_KEY) === "1");
    } catch {
      // ignore storage errors
    }
    setReady(true);
  }, []);

  if (!ready) return null;
  if (authed) return <>{children}</>;

  if (!PASSWORD) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
          fontSize: 14,
          color: "#d93025",
        }}
      >
        未配置访问密码，请设置 NEXT_PUBLIC_PAGE_PASSWORD
      </div>
    );
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (value === PASSWORD) {
      try {
        sessionStorage.setItem(STORAGE_KEY, "1");
      } catch {
        // ignore storage errors
      }
      setAuthed(true);
    } else {
      setError("密码错误，请重试");
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f5f5f5",
        padding: 24,
        boxSizing: "border-box",
      }}
    >
      <form
        onSubmit={submit}
        style={{
          width: "100%",
          maxWidth: 360,
          background: "#ffffff",
          borderRadius: 12,
          padding: 28,
          boxShadow: "0 12px 40px rgba(0, 0, 0, 0.08)",
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        <div style={{ fontSize: 22, fontWeight: 700, color: "#111" }}>
          NextChat
        </div>
        <div style={{ fontSize: 16, fontWeight: 600, color: "#333" }}>
          访问密码
        </div>
        <div style={{ fontSize: 13, color: "#888" }}>
          请输入访问密码后继续
        </div>
        <input
          aria-label="访问密码"
          type="password"
          value={value}
          autoFocus
          autoComplete="current-password"
          placeholder="请输入密码"
          onChange={(e) => {
            setValue(e.currentTarget.value);
            setError("");
          }}
          style={{
            width: "100%",
            boxSizing: "border-box",
            padding: "10px 12px",
            borderRadius: 8,
            border: "1px solid #ddd",
            fontSize: 14,
            outline: "none",
          }}
        />
        {error && (
          <div style={{ fontSize: 12, color: "#d93025" }}>{error}</div>
        )}
        <button
          type="submit"
          style={{
            width: "100%",
            padding: "10px 12px",
            borderRadius: 8,
            border: "none",
            background: "#111",
            color: "#fff",
            fontSize: 14,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          进入
        </button>
      </form>
    </div>
  );
}
