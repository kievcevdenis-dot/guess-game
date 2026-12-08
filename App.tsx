import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import type { Prediction, Status } from "./types";
import Login from "./Login";
import "./App.css";

const SERVER = "http://localhost:8000";

export default function App() {
  const [telegramId, setTelegramId] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  // При загрузке страницы проверяем, не входил ли пользователь раньше
  useEffect(() => {
    const saved = localStorage.getItem("telegramId");
    if (saved) setTelegramId(saved);
    setChecking(false);
  }, []);

  function handleLogin(id: string) {
    localStorage.setItem("telegramId", id); // запомнили — в следующий раз пустим сразу
    setTelegramId(id);
  }

  if (checking) return null;

  if (!telegramId) {
    return <Login onSuccess={handleLogin} />;
  }

  return <NeuralVisionApp />;
}

function NeuralVisionApp() {
  const [tab, setTab] = useState<"url" | "file">("url");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<Status>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- Предсказание по ссылке ---
  const predictByUrl = async (link: string): Promise<Prediction> => {
    const resp = await fetch(`${SERVER}/api/predict-by-url?url=${encodeURIComponent(link)}`);
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.detail ?? "Сервер вернул ошибку");
    return data;
  };

  // --- Предсказание по файлу ---
  const predictByFile = async (f: File): Promise<Prediction> => {
    const fd = new FormData();
    fd.append("image", f);
    const resp = await fetch(`${SERVER}/api/predict`, { method: "POST", body: fd });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.detail ?? "Сервер вернул ошибку");
    return data;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus(null);
    setPreview(null);

    if (tab === "url" && !url.trim()) {
      setStatus({ kind: "err", text: "Сначала вставь ссылку на картинку" });
      return;
    }
    if (tab === "file" && !file) {
      setStatus({ kind: "err", text: "Сначала выбери картинку" });
      return;
    }

    setLoading(true);
    try {
      let prediction: Prediction;

      if (tab === "url") {
        prediction = await predictByUrl(url.trim());
        setPreview(url.trim());
      } else {
        prediction = await predictByFile(file!);
        setPreview(URL.createObjectURL(file!));
      }

      const percent = Math.round(prediction.probability * 100);
      setStatus({ kind: "ok", text: `Я думаю, это: ${prediction.label} (уверенность ${percent}%)` });
    } catch (err) {
      setStatus({ kind: "err", text: `😕 ${(err as Error).message}` });
    } finally {
      setLoading(false);
    }
  };

  // --- Обработка файлов ---
  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setFile(e.target.files?.[0] ?? null);
  };

  const onDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (f) setFile(f);
  };

  return (
    <div className="card">
      <header>
        <h1>Neural Vision</h1>
        <p>Нейросеть скажет, что изображено: по ссылке или файлом</p>
      </header>

      <div className="tabs">
        <button
          className={tab === "url" ? "tab active" : "tab"}
          onClick={() => setTab("url")}
        >
          По ссылке
        </button>
        <button
          className={tab === "file" ? "tab active" : "tab"}
          onClick={() => setTab("file")}
        >
          Файлом
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        {tab === "url" ? (
          <input
            type="url"
            placeholder="https://example.com/apple.jpg"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
        ) : (
          <label
            className="dropzone"
            onDragOver={(e) => e.preventDefault()}
            onDrop={onDrop}
          >
            <div className="icon">🖼️</div>
            <div>{file ? `Выбран: ${file.name}` : "Перетащи картинку или нажми"}</div>
            <input
              type="file"
              accept="image/*"
              hidden
              ref={fileInputRef}
              onChange={onFileChange}
            />
          </label>
        )}

        <button className="submit" disabled={loading}>
          {loading ? "Думаю..." : "Узнать!"}
        </button>
      </form>

      {status && (
        <div className={status.kind === "ok" ? "status ok" : "status err"}>
          {status.text}
        </div>
      )}

      {preview && <img className="preview" src={preview} alt="Превью" />}

      <footer>ResNet18 · ImageNet · FastAPI + React</footer>
    </div>
  );
}
