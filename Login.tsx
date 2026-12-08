import { useState } from "react";
import "./Login.css";

interface LoginProps {
  onSuccess: (telegramId: string) => void;
}

export default function Login({ onSuccess }: LoginProps) {
  const [id, setId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!/^\d{5,10}$/.test(id.trim())) {
      setError("Telegram ID — это число, например 123456789");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ telegramId: id.trim() }),
      });
      const data = await res.json();

      if (data.ok === true) {
        onSuccess(id.trim());
      } else {
        setError("Этот ID не найден. Оплатите доступ звёздами в Telegram.");
      }
    } catch {
      setError("Сервер недоступен. Попробуйте позже.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-screen">
      <div className="login-card">
        <h1>Neural Vision</h1>
        <p className="login-subtitle">Введите ваш Telegram ID, чтобы войти</p>

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            inputMode="numeric"
            placeholder="Например: 123456789"
            value={id}
            onChange={(e) => setId(e.target.value.replace(/\D/g, ""))}
            disabled={loading}
            autoComplete="off"
          />
          <button className="submit" disabled={loading}>
            {loading ? "Проверяем..." : "Войти"}
          </button>
        </form>

        {error && <p className="login-error">{error}</p>}

        <p className="login-hint">
          Свой ID можно узнать у бота{" "}
          <a href="https://t.me/userinfobot" target="_blank" rel="noreferrer">@userinfobot</a>
        </p>
      </div>
    </div>
  );
}
