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

  const [books, setBooks] = useState<string[]>(["images/flinch.png", "images/dracula.png", "images/evelyn.png"]);
  const [currentIndex, setCurrentIndex] = useState(0);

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

  const currentBook = books.length ? books[currentIndex] : {};
  const currentImageSrc = books[currentIndex];
  //src={`http://localhost:3000/api/books/${currentBook.id}/image`}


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
        <button
          type="button"
          style={{ marginLeft: "8px" }} 
          onClick={() => setCurrentIndex((currentIndex-1+books.length)%3)}
        >
          {"Previous"}
        </button>
        <button
          type="button"
          style={{ marginLeft: "8px" }} 
          onClick={() => setCurrentIndex((currentIndex+1)%3)}
        >
          {"Next"}
        </button>

        <br />
        <br />
        <div>
          <img 
            style={{ height: "400px" }} 
            src={currentImageSrc}
            />
        </div>

      </section>

    </main>
  );
}

export default App;
