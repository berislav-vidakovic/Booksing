import { useState } from "react";
import { formatResponse, getBooks, type book  } from "./books";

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
  const [loading, setLoading] = useState<CheckName | null>(null);

  const [books, setBooks] = useState<book[]>([]);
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

  //const [books, setBooks] = useState<book[]>([]);
  //const [currentIndex, setCurrentIndex] = useState(0);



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
          onClick={() => void getBooks(setBooks)}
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
        <p>
          {books.length ? `Loaded ${books.length} book(s)- showing ${currentIndex+1} of ${books.length}` : "(no books loaded)"}
        </p>
        <br />

        <div>
          <img 
            style={{ height: "400px" }} 
            src={books.length ? `${books[currentIndex].imageUrl}`: ""}
            />
        <p> {books.length ? `Author ${books[currentIndex].author}` : ""} </p>          
        <p> {books.length ? `Title ${books[currentIndex].title}` : ""} </p>          
        </div>

      </section>

    </main>
  );
}

export default App;
