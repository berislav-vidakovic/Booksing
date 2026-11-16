import { useState } from "react";
import { formatResponse, getBooks  } from "./books";

type CheckName = "health" | "database";

const healthEndpoint: Record<CheckName, string> = {
  health: "/api/health",
  database: "/api/health/db",
};

function prettyPrint(message: string): string {
  try {
    return JSON.stringify(JSON.parse(message), null, 2);
  } catch {
    return message;
  }
}

function App() {
  const [databaseMessage, setDatabaseMessage] = useState(JSON.stringify({"message":"No DB connection checked yet."}));
  const [booksMessage, setBooksMessage] = useState(JSON.stringify({"message":"No books loaded yet."}));
  const [loading, setLoading] = useState<CheckName | null>(null);

  async function check(name: CheckName) {
    setLoading(name);
    const setMessage = setDatabaseMessage;

    try {
      const response: Response = await fetch(healthEndpoint[name]);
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
          onClick={() => void check("database")}
          type="button"
        >
          {loading === "database" ? "Checking…" : "Health check"}
        </button>
        <pre aria-live="polite">
          {prettyPrint(databaseMessage)}
        </pre>
      </section>

      <section className="check">
        <button
          disabled={loading !== null}
          onClick={() => void getBooks(setBooksMessage)}
          type="button"
        >
          {"View Books"}
        </button>
       <pre aria-live="polite">
        {prettyPrint(booksMessage)}
      </pre>
      </section>

    </main>
  );
}

export default App;
