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

type BookDraft = {
  title: string;
  author: string;
  notes: string;
  fileName: string;
};
 


function App() {
  const [databaseMessage, setDatabaseMessage] = useState(JSON.stringify({"message":"No DB connection checked yet."}));
  const [loading, setLoading] = useState<CheckName | null>(null);

  const [books, setBooks] = useState<book[]>([]);
  const [filteredBooks, setFilteredBooks] = useState<book[]>(books);
  
  const [bookMessage, setBookMessage] = useState<string>("(no book(s) loaded)");

  const [searchFilter, setSearchFilter] = useState<string>("");

  const [draft, setDraft] = useState<BookDraft>({title: "",author: "",notes: "", fileName:""});
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [mainHeader, setMainHeader] = useState<string>("Booksing (offline)");
  const [mode, setMode] = useState<modes>("offline");

  const [selectedImage, setSelectedImage] = useState<string>("");
  const [previewUrl, setPreviewUrl] = useState<string>("");

  const sliderSize=8;
  
  const [sliderIdxFirst, setSliderIdxFirst] = useState<number>(0);

  const [iconMode, setIconMode] = useState<string>("bi bi-eye  me-2");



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

  async function setCurrentBook(index: number) {
    setCurrentIndex(index);
    updateMessage(undefined, index);
  }

  async function updateMessage(currentBooks?: book[], index?:number) {
    const arrBooks = currentBooks ?? books;
    const idx = index ?? currentIndex;
    const msg = arrBooks.length ? `Showing book ${idx+1}/${arrBooks.length}` : "(no books loaded)"
    setBookMessage(msg);
  }

  async function onModeView(currentBooks?: book[]) {
    setMode("view");
    setMainHeader("View Books");
    setSelectedImage("");
    setPreviewUrl("");

    await updateMessage(currentBooks, 0);

    setIconMode("bi bi-eye  me-2");
  }

  async function onLoadBooks() {
    const books: book[] = await getBooks();
    setBooks(books);
    setFilteredBooks(books);

    await onModeView(books);

    setSliderIdxFirst(0);

    setFilteredBooks(books);
    setSearchFilter("");
  }

  async function onModeAdd() {
    setDraft({
      title: "",
      author: "",
      notes: "",
      fileName: ""
    });

    setSelectedFile(null);
    setSelectedImage("");
    setPreviewUrl("");

    setMode("create");
    setMainHeader("Add Book");

    setBookMessage(`Add new book ${books.length+1}`);

    setIconMode("bi bi-plus-circle  me-2");
  }

  async function onModeEdit() {
    setMode("edit");
    setMainHeader("Edit Book");
    setSelectedFile(null);

    setDraft({
      title: books[currentIndex].title,
      author: books[currentIndex].author,
      notes: books[currentIndex].notes,
      fileName: books[currentIndex].imageFile
    });

    console.log("selectedFile=", selectedFile);

    setBookMessage(`Edit book ${currentIndex+1}/${books.length}`);

    setIconMode("bi bi-pencil-square  me-2");
  }

  async function onModeDelete() {
    setMode("delete");
    setMainHeader("Delete Book");
    setBookMessage(`Delete book ${currentIndex+1}/${books.length}`);

    setIconMode("bi bi-trash me-2");
  }

  async function onDelete() {
    if( mode != "delete") return;

    try {
        const response = await fetch(`/api/books/delete/${books[currentIndex].id}`, {
          method: "POST"
        });

        if (!response.ok) {
          throw new Error(await response.text() || "Could not delete book.");
        }

        // Reload books so imageUrl is populated using existing logic
        const updated = await getBooks();
        setBooks(updated);
        setFilteredBooks(updated);

        // Show the last book
        setCurrentBook(updated.length - 1);
        setMode("view");
        setMainHeader("Booksing (view)");

        setBookMessage('Book deleted succesfully');
      } 
      catch (error) {
        console.error(error);
        alert(error instanceof Error ? error.message : "Something went wrong.");
      }
  }


  async function onSave() {
    if (mode === "edit") {
      console.log('Edit will send:', draft );
      console.log('Edit will send File:', selectedFile );

      // Basic validation
      if (!draft.title.trim() || !draft.author.trim() || !draft.fileName.trim()) {
        alert("Please enter a title, author, and file name");
        return;
      }

      // Prepare the multipart form data
      const formData = new FormData();
      formData.append("title", draft.title.trim());
      formData.append("author", draft.author.trim());
      formData.append("notes", draft.notes);
      if( selectedFile )
        formData.append("image", selectedFile);
      formData.append("image_file", draft.fileName);

      try {
        const bookId = books[currentIndex].id;
        const response = await fetch(`/api/books/update/${bookId}`, {
          method: "POST",
          body: formData,
        });

        if (!response.ok) {
          throw new Error(await response.text() || "Could not save book.");
        }

        // Reload books so imageUrl is populated using existing logic
        const updated = await getBooks();
        setBooks(updated);
        setFilteredBooks(updated);

        // Show the updated book
        setCurrentBook(updated.findIndex(b=>b.id==bookId));
        setMode("view");
        setMainHeader("Booksing (view)");

        // Clear the create form state
        setDraft({ title: "", author: "", notes: "", fileName: "" });
        setSelectedFile(null);
        setSelectedImage("");
        setPreviewUrl("");

        setBookMessage('Book updated succesfully');

      } catch (error) {
        console.error(error);
        alert(error instanceof Error ? error.message : "Something went wrong.");
      }

    }
    else if (mode === "create") {
      // Basic validation
      if (!draft.title.trim() || !draft.author.trim() || !selectedFile) {
        alert("Please enter a title, author, and select a cover image.");
        return;
      }

      // Prepare the multipart form data
      const formData = new FormData();
      formData.append("title", draft.title.trim());
      formData.append("author", draft.author.trim());
      formData.append("notes", draft.notes);
      formData.append("image", selectedFile);
      formData.append("image_file", draft.fileName);

      try {
        const response = await fetch("/api/books/add", {
          method: "POST",
          body: formData,
        });

        if (!response.ok) {
          throw new Error(await response.text() || "Could not save book.");
        }

        // Reload books so imageUrl is populated using existing logic
        const books = await getBooks();
        setBooks(books);
        setFilteredBooks(books);

        // Show the newly added book
        setCurrentBook(books.length - 1);
        setMode("view");
        setMainHeader("Booksing (view)");

        // Clear the create form state
        setDraft({ title: "", author: "", notes: "", fileName: "" });
        setSelectedFile(null);
        setSelectedImage("");
        setPreviewUrl("");

        setBookMessage('Book created succesfully');

      } catch (error) {
        console.error(error);
        alert(error instanceof Error ? error.message : "Something went wrong.");
      }
    }
  }

   async function onBrowse() {
    const input: HTMLInputElement = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";

    input.onchange = () => {
      const file = input.files?.[0];
      if (file) {
        setSelectedFile(file);
        setSelectedImage(file.name);
        setPreviewUrl(URL.createObjectURL(file));
        console.log("onBrowse-selectedFile=", file);
      }
    };
    input.click();
  }

  async function sliderMove(step: number){
    setSliderIdxFirst((sliderIdxFirst + step + filteredBooks.length) % filteredBooks.length);
  }

  function filterBooks(pattern: string){
    setSliderIdxFirst(0);
    setFilteredBooks(books.filter(
      b=>b.author.toUpperCase().includes(pattern.toUpperCase()) ||
         b.title.toUpperCase().includes(pattern.toUpperCase())
    ));
  }

  function sliderBooks(): book[]{
    let sliderWindow: book[] = filteredBooks;

    if( sliderSize > filteredBooks.length){

    }
    else { // - All filtered books visible, no Prev/Next buttons
      sliderWindow = filteredBooks.slice(sliderIdxFirst, sliderIdxFirst + sliderSize);
      let i = 0;
      while( sliderWindow.length < sliderSize ){
        const book: book = filteredBooks[i++];
        sliderWindow.push(book);  
      }
    }

    return sliderWindow;
  }

  return (
    <main>
      <section className="check">


        <h2>{mainHeader}</h2>
        <hr />

    <div className="d-flex align-items-center justify-content-between gap-3 mb-2">
      <p className="mb-0">
        {books.length
          ? `Showing ${Math.min(filteredBooks.length, sliderSize)} out of ${books.length} loaded book(s)`
          : "(no books loaded)"}
      </p>

      <button
        disabled={loading !== null}
        onClick={() => void onLoadBooks()}
        type="button"
        className="btn btn-outline-primary ms-2"
      >
        {"Load books"}
      </button>

      <div className="input-group" style={{ maxWidth: "250px" }}>
        <span className="input-group-text">
          <i className="bi bi-search"></i>
        </span>

        <input
          type="text"
          className="form-control"
          placeholder="Search..."
          value={searchFilter}
          onChange={(e) => {
            setSearchFilter(e.target.value);
            filterBooks(e.target.value);
          }}
        />
      </div>
    </div>

    <div className="d-flex flex-wrap gap-2">

    {filteredBooks.length > sliderSize && <button
      type="button"
      className="btn btn-outline-primary  ms-2 text-start"
      style={{ height: "100px", width: "16px", paddingLeft: "2px"}}
      onClick={() => sliderMove(-1)}
    >
      {"<"}
    </button>}

      {filteredBooks.length > 0 && sliderBooks().map((book) => (
        <div key={book.id}>
          <img
            className="bookcover-small"
            src={book.imageUrl}
            alt={book.title}
            onClick={() => setCurrentBook(books.findIndex(b=>b.id==book.id) )}
          />
        </div>
      ))}

    {filteredBooks.length > sliderSize && <button
      type="button"
      className="btn btn-outline-primary ms-0 text-start"
      style={{ height: "100px", width: "16px", paddingLeft: "2px"}}
      onClick={() => sliderMove(1)}
    >
      {">"}
    </button>}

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
            onClick={() => void onSave()}
          >
            {"Save"}
          </button>}

          { (mode == "delete" || mode=="offline")  && <button

            type="button"
            className="btn btn-danger ms-2"
            onClick={() => void onDelete()}
          >
            {"Confirm"}

          </button>}
          
          { (mode == "view" || mode=="offline")  && <button
            type="button"
            className="btn btn-outline-primary ms-2"
            onClick={() => setCurrentBook((currentIndex-1+books.length)%books.length)}
          >
            {"<<"}
          </button>}

          { (mode == "view" || mode=="offline")  && <button
            type="button"
            className="btn btn-outline-primary ms-2"
            onClick={() => setCurrentBook((currentIndex+1)%books.length)}
          >
            {">>"}
          </button>}

        </div>
        </div>

        <br />
         {(books.length > 0 || mode === "create") && (

          <div className="book-display">

            <img
              className="book-cover"
              src={
                previewUrl ||
                (mode !== "create" && books.length > 0
                  ? books[currentIndex].imageUrl
                  : "")
              }
              alt="Book cover"
            />

            <div className="book-details">
              <h5>
                <i className={iconMode}></i>
                {bookMessage}
              </h5>

              <p>Author:</p>
              <input
                type="text"
                value={mode === "create" || mode == "edit" ? draft.author : books[currentIndex].author}
                readOnly={mode === "view"}
                onChange={(e) => setDraft({
                  ...draft,
                  author: e.target.value
                })}
              />


              <br /> <br />
              <p>Title:</p>
              <input 
                type="text"
                value={mode === "create" || mode == "edit" ? draft.title : books[currentIndex].title}
                readOnly={mode=="view"}
                onChange={(e) => setDraft({
                  ...draft,
                  title: e.target.value
                })}
              />
              <br /> <br />

              <p>Notes:</p>
              <input 
                type="text"
                value={mode === "create" || mode == "edit"  ? draft.notes : books[currentIndex].notes}
                readOnly={mode=="view"}
                onChange={(e) => setDraft({
                  ...draft,
                  notes: e.target.value
                })}
              />
              <br /> <br />

              <p>Image:</p>
              <input 
                type="text"
                value={mode === "create" || mode == "edit" ? draft.fileName : books[currentIndex].imageFile}
                readOnly={mode=="view"}
                onChange={(e) => setDraft({
                  ...draft,
                  fileName: e.target.value
                })}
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
