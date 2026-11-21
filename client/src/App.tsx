import { useState } from "react";
import { formatResponse, getBooks, type book  } from "./books";

type CheckName = "health" | "database";

type modes = "offline" | "view" | "edit" | "create" | "delete";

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
  const [mainHeader, setMainHeader] = useState<string>("Booksing (offline)");
  const [mode, setMode] = useState<modes>("offline");

  const [selectedImage, setSelectedImage] = useState<string>("");
  const [previewUrl, setPreviewUrl] = useState<string>("");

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

  async function onModeView() {
    await getBooks(setBooks);
    setMode("view");
    setMainHeader("View Books");
    setSelectedImage("");
    setPreviewUrl("");
  }

  async function onModeAdd() {
    setMode("create");
    setMainHeader("Add Book");
  }

   async function onModeEdit() {
    setMode("edit");
    setMainHeader("Edit Book");
  }

   async function onModeDelete() {
    setMode("delete");
    setMainHeader("Delete Book");
  }

   async function onBrowse() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";

    input.onchange = () => {
      const file = input.files?.[0];
      if (file) {
        setSelectedImage(file.name);
        setPreviewUrl(URL.createObjectURL(file));
      }
    };
    input.click();
  }


  return (
    <main>
      <section className="check">


        <h2>{mainHeader}</h2>
        <hr />

    <div className="d-flex flex-wrap gap-2">

    <button
      type="button"
      className="btn btn-primary ms-2 text-start"
      style={{ height: "100px", width: "16px", paddingLeft: "2px"}}
      onClick={() => setCurrentIndex((currentIndex-1+books.length)%3)}
    >
      {"<"}
    </button>

      {books.map((book) => (
        <div key={book.id}>
          <img
            className="bookcover-small"
            src={book.imageUrl}
            alt={book.title}
          />
        </div>
      ))}

    <button
      type="button"
      className="btn btn-primary ms-2 text-start"
      style={{ height: "100px", width: "16px", paddingLeft: "2px"}}
      onClick={() => setCurrentIndex((currentIndex-1+books.length)%3)}
    >
      {">"}
    </button>
    </div>

      </section>

      <section className="check">

         <div className="d-flex align-items-center">
        {/* Left-side buttons */}
        <div>
          <button
            disabled={loading !== null}
            onClick={() => void onModeView()}
            type="button"
            className="btn btn-primary ms-2"
          >
            {"View"}
          </button>
        

          <button
            type="button"
            className="btn btn-success ms-2"
            onClick={() => void onModeAdd()}

          >
            {"Add"}
          </button>

          <button
            type="button"
            className="btn btn-warning ms-2"
            onClick={() => void onModeEdit()}

          >
            {"Edit"}
          </button>

          <button          
            type="button"
            className="btn btn-danger ms-2"
            onClick={() => void onModeDelete()}

          >
            {"Delete"}
          </button>
        </div>
        <div className="ms-auto">
          
          { (mode == "edit" || mode=="create" || mode=="offline")  && <button

            type="button"
            className="btn btn-primary ms-2"
          >
            {"Save"}
          </button>}

          { (mode == "delete" || mode=="offline")  && <button

            type="button"
            className="btn btn-danger ms-2"
          >
            {"Confirm"}
          </button>}
          
          { (mode == "view" || mode=="offline")  && <button
            type="button"
            className="btn btn-primary ms-2"
            onClick={() => setCurrentIndex((currentIndex-1+books.length)%3)}
          >
            {"<<"}
          </button>}

          { (mode == "view" || mode=="offline")  && <button
            type="button"
            className="btn btn-primary ms-2"
            onClick={() => setCurrentIndex((currentIndex+1)%3)}
          >
            {">>"}
          </button>}

        </div>
        </div>

        <br />
         {books.length > 0 && (
          <div className="book-display">
            <img
              className="book-cover"
              src={previewUrl || books[currentIndex].imageUrl}
              alt={books[currentIndex].title}
            />

            <div className="book-details">
              <p>
                {books.length ? `Loaded book(s) - showing ${currentIndex+1} of ${books.length}` : "(no books loaded)"}
              </p>
              <p>Author:</p>
              <input 
                type="text"
                value={books[currentIndex].author}
                readOnly={mode=="view"}
              />
              <br /> <br />
              <p>Title:</p>
              <input 
                type="text"
                value={books[currentIndex].title}
                readOnly={mode=="view"}
              />
              <br /> <br />

              <p>Notes:</p>
              <input 
                type="text"
                value={books[currentIndex].notes}
                readOnly={mode=="view"}
              />
              <br /> <br />

              <p>Image:</p>
              <input 
                type="text"
                value={selectedImage || books[currentIndex].imageUrl.split('/').at(-1)}
                readOnly={mode=="view"}
              />

              { (mode == "create" || mode=="edit")  && <button
                disabled={loading !== null}
                onClick={() => void onBrowse()}
                type="button"
                className="btn btn-primary ms-2"
              >
                {"Browse..."}
          </button>}
            </div>
          </div>
        )}

      </section>

    </main>
  );
}

export default App;
