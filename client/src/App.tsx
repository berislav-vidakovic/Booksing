import { useState } from "react";

type CheckName = "health" | "database";

const endpoint: Record<CheckName, string> = {
  health: "/api/health",
  database: "/api/health/db",
};

function formatResponse(body: string): string {
  try {
    return JSON.stringify(JSON.parse(body));
  } catch {
    return body || "The server returned an empty response.";
  }
}

function App() {
  const [healthMessage, setHealthMessage] = useState("Not checked yet.");
  const [databaseMessage, setDatabaseMessage] = useState("Not checked yet.");
  const [loading, setLoading] = useState<CheckName | null>(null);

  async function check(name: CheckName) {
    setLoading(name);
    const setMessage =
      name === "health" ? setHealthMessage : setDatabaseMessage;

    try {
      const response: Response = await fetch(endpoint[name]);
      const body: string = await response.text();
      const result = formatResponse(body);
      setMessage(
        response.ok
          ? result
          : `HTTP ${response.status}: ${result}`,
      );
    } catch (error) {
      setMessage(
        error instanceof Error ? `Request failed: ${error.message}` : "Request failed.",
      );
    } finally {
      setLoading(null);
    }
  }

  return (
    <main>
      <section className="check">
        <button
          disabled={loading !== null}
          onClick={() => void check("health")}
          type="button"
        >
          {loading === "health" ? "Checking…" : "Health check"}
        </button>
        <p aria-live="polite">{healthMessage}</p>
      </section>

      <section className="check">
        <button
          disabled={loading !== null}
          onClick={() => void check("database")}
          type="button"
        >
          {loading === "database" ? "Checking…" : "DB health check"}
        </button>
        <p aria-live="polite">{databaseMessage}</p>
      </section>
    </main>
  );
}

export default App;
