import { useEffect, useState } from "react";
import { formatResponse, getBooks, type book  } from "./books";
import { LoginCredentials, fetchProtected, refreshCheck } from "./restService";
import { LoginDialog } from "./LoginDialog";
import { Collapse } from "bootstrap";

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
  imageFile: string;
};

type EngCroWord = {
  id: string;
  eng: string;
  cro: string;
  count: number;
}

 type Gadget = {
    id: string;
    title: string;
    image_file: string;
    content: string;
    image_url: string;
  }
 
function App() {
  const [databaseMessage, setDatabaseMessage] = useState(JSON.stringify({"message":"No DB connection checked yet."}));
  const [loading, setLoading] = useState<CheckName | null>(null);

  const [books, setBooks] = useState<book[]>([]);
  const [filteredBooks, setFilteredBooks] = useState<book[]>(books);

  const [gadgets, setGadgets] = useState<Gadget[]>([]);
  const [gadgetDraft, setGadgetDraft] = useState<Gadget | null>(null);
  const [gadgetImage, setGadgetImage] = useState<File | null>(null);


  const [words, setWords] = useState<EngCroWord[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editEng, setEditEng] = useState("");
  const [editCro, setEditCro] = useState("");

  const [newEng, setNewEng] = useState("");
  const [newCro, setNewCro] = useState("");
  
  const [bookMessage, setBookMessage] = useState<string>("(no book(s) loaded)");

  const [searchFilter, setSearchFilter] = useState<string>("");

  const [draft, setDraft] = useState<BookDraft>({title: "",author: "",notes: "", imageFile:""});
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [mainHeader, setMainHeader] = useState<string>("Booksing (offline)");
  const [mode, setMode] = useState<modes>("offline");

  const [previewUrl, setPreviewUrl] = useState<string>("");

  const sliderSize=8;
  
  const [sliderIdxFirst, setSliderIdxFirst] = useState<number>(0);

  const [iconMode, setIconMode] = useState<string>("bi bi-eye  me-2");

  const [content, setContent] = useState<'bookdetails' | 
  'dict' | 'notes' | 'gadgets' | 'layout' | 'settings'>('bookdetails');
  
  const matchingWords = newEng.trim().length > 0
    ? words.filter(w =>
        w.eng.toLowerCase().startsWith(newEng.trim().toLowerCase())
      )
    : [];


  const [showLoginDialog, setShowLoginDialog] = useState<boolean>(false);
  const [credentials, setCredentials] = useState({
    username: "Admin",
    password: ""
  });

  // Store the Promise's resolve function so the dialog can call it.
  const [resolveLogin, setResolveLogin] =
    useState<((credentials: LoginCredentials | null) => void) | null>(null);

  
  useEffect(() => { onBooks(); }, []); // execute initially whne component mounts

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
      imageFile: ""
    });

    setSelectedFile(null);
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
      imageFile: books[currentIndex].imageFile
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

  async function onDeleteBook() {
    if( mode != "delete") return;

    try {
        const response = await fetchProtected(`/api/books/delete/${books[currentIndex].id}`, {
          method: "POST"
        }, () => requestLogin());      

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


    
  async function onBrowseGadgetImg() {
    const input: HTMLInputElement = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";

    input.onchange = () => {
      const file: File | null = input.files?.[0] || null;
      if (file) {
        console.log('Selected gadget image file:', file.name);
        setGadgetImage(file);
        setGadgetDraft({ ...gadgetDraft!, image_file: file.name });
        setPreviewUrl(URL.createObjectURL(file));
      }
    };
    input.click();
  }

  async function onAddGadget() {
    setGadgetDraft({
      id: "",
      title: "",
      content: "",
      image_file: "",
      image_url:""
    });
  }


 

  async function editOrAddGadget(id: string, formData: FormData): Promise<Response> {
    let response: Response;
    if( id != "") { //Edit
      response = await fetchProtected(`/api/gadgets/update/${id}`, {
        method: "POST", body: formData, },
        () => requestLogin());
    }
    else{ // Add
      if( formData.get("image") == null ) 
        return new Response(
          JSON.stringify({ message: "Gadget image is required." }),
          {
            status: 400,
            statusText: "Bad Request",
            headers: {
              "Content-Type": "application/json"
            }
          }
        );
      response = await fetchProtected(`/api/gadgets/add`, {
        method: "POST", body: formData, },
        () => requestLogin());
    }
    return response;
  }

  
  async function onDeleteGadget() {
    const id: string = gadgetDraft!.id;
     try {
        const response = await fetchProtected(`/api/gadgets/delete/${id}`, {
          method: "POST"
        }, () => requestLogin());      

        if (!response.ok) {
          throw new Error(await response.text() || "Could not delete gadget.");
        }

        // Reload gadgets so imageUrl is populated using existing logic
        const updated = await getGadgets();
        setGadgets(updated);
    } 
    catch (error) {
      console.error(error);
      alert(error instanceof Error ? error.message : "Something went wrong.");
    }
    
  }

  async function onSaveGadget() {

    // Prepare the multipart form data
    const formData = new FormData();
    formData.append("title",    gadgetDraft?.title.trim() || "");
    formData.append("content", gadgetDraft?.content.trim() || "");
    formData.append("image_file", gadgetDraft?.image_file.trim() || "");
    if( gadgetImage )
      formData.append("image", gadgetImage);

    console.log('Save will send:', ...formData );
    const id: string = gadgetDraft!.id;
    try {
      const response = await editOrAddGadget(id, formData);
      if (!response.ok) {
        throw new Error(await response.text() || "Could not save gadget.");
      }

      // Reload gadgets so imageUrl is populated using existing logic
      const updated = await getGadgets();
      setGadgets(updated);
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
      if (!draft.title.trim() || !draft.author.trim() || !draft.imageFile.trim()) {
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
      formData.append("image_file", draft.imageFile);

      try {
        const bookId = books[currentIndex].id;
        
        const response = await fetchProtected(`/api/books/update/${bookId}`, {
          method: "POST", body: formData, },
          () => requestLogin());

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
        setDraft({ title: "", author: "", notes: "", imageFile: "" });
        setSelectedFile(null);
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
      formData.append("image_file", draft.imageFile);

      try {
        const response = await fetchProtected("/api/books/add", {
          method: "POST", body: formData, }, 
          () => requestLogin());      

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
        setDraft({ title: "", author: "", notes: "", imageFile: "" });
        setSelectedFile(null);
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
      const file: File | null = input.files?.[0] || null;
      if (file) {
        setSelectedFile(file);
        setDraft({ ...draft, imageFile: file.name });
        setPreviewUrl(URL.createObjectURL(file));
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

  async function onPreview() {
    window.open("/preview/index.html", "_blank");
  }

  async function onUpdateWord(id: string, cro: string, eng: string){
     const response = await fetchProtected(`/api/dict/update/${id}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ cro, eng })  },
        () => requestLogin() );

      if (!response.ok) {
        throw new Error(await response.text() || "Could not update word.");
      }

      setEditingId(null);

      const words: EngCroWord[] = await getWords();
      setWords(words);   
  }

    async function onDeleteWord(id: string){
     const response = await fetchProtected(`/api/dict/delete/${id}`, {
        method: "POST" },
        () => requestLogin() );

      if (!response.ok) {
        throw new Error(await response.text() || "Could not delete word.");
      }

      const words: EngCroWord[] = await getWords();
      setWords(words);   
  }

  async function getWords() {
    const response: Response = await fetch('/api/dict/ec');
    const body: string = await response.text();
    const jsonWords = JSON.parse(body);
    const words: EngCroWord[] = [];
    const wordCount: Map<string, number> = new Map();
    const compareByPrefix = 4;
    for( let word of jsonWords.words ) {
      const prefix = word.eng.slice(0,compareByPrefix);
      const n = wordCount.get(prefix) ?? 0;
      wordCount.set(prefix, n+1);
      words.push({cro: word.cro, eng: word.eng, id: word.id, count: 0});
    };
    for( let word of words ) {
      const prefix = word.eng.slice(0,compareByPrefix);
      word.count= wordCount.get(prefix) ?? 0;
    };
    return words;
  }

  async function onDictionary() {
    setContent('dict');

    const words: EngCroWord[] = await getWords();
    setWords(words);   
  }

  async function getGadgetImage(gadgetId: string, imgFile: string): Promise<string> {
    console.log('getGadgetImage: gadgetId=', gadgetId, 'imgFile=', imgFile);
    // Development: use local dummy images
    if (import.meta.env.DEV) {
      return `/images/${imgFile}`;
    }

    const response = await fetch(`/api/gadgets/${gadgetId}/image`);
    if (!response.ok) {
      throw new Error(`Could not retrieve image for gadget ${gadgetId}`);
    }
    const imageBlob: Blob = await response.blob();
    return URL.createObjectURL(imageBlob);
  }

  async function getGadgets(): Promise<Gadget[]> {
    const response: Response = await fetch('/api/gadgets');
    const body: string = await response.text();
    const jsonGadgets = JSON.parse(body);
    const gadgets: Gadget[] = [];
    for( let gadget of jsonGadgets.gadgets ) {
      const url: string = await getGadgetImage(gadget.id, gadget.image_file);
      gadgets.push({...gadget, image_url: url});
    };
    return gadgets;
  }

  async function onGadgets() {
    const gadgets = await getGadgets();
    setGadgets(gadgets);
    setGadgetDraft(null);

    console.log('Gadgets loaded:', gadgets);
    
    setContent('gadgets'); 
    closeMobileMenu(); 

  }


  async function onBooks() {
    setContent('bookdetails');

    await onLoadBooks();  
  }

  //This function opens the dialog and waits until the user clicks OK or Cancel.
  function requestLogin(): Promise<LoginCredentials | null> {
   return new Promise((resolve) => {
      setResolveLogin(() => resolve);
      setShowLoginDialog(true);
    });
  }  

  async function onAddWord() {
    const response = await fetchProtected("/api/dict/add", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        eng: newEng.trim(),
        cro: newCro.trim()
      })},
      () => requestLogin()
    );

    if (!response.ok) {
      alert("Could not add word.");
      return;
    }

    setNewEng("");
    setNewCro("");

    const updatedWords = await getWords();
    setWords(updatedWords);
  }

  const closeMobileMenu = () => {
    const menu = document.getElementById('mainNavigation');
    if( !menu ) return;

    const bsCollapse = Collapse.getOrCreateInstance(menu);

    bsCollapse?.hide();
  };

  const toggleMobileMenu = () => {
    const menu = document.getElementById('mainNavigation');
    if (!menu) return;

    Collapse.getOrCreateInstance(menu).toggle();
  };


  return (
   
    <main>

      <nav className="navbar navbar-expand-lg p-0">
        <div className="d-flex align-items-center gap-3 mb-2">
        <button
          className="navbar-toggler"
          type="button"
          onClick={toggleMobileMenu}
          aria-controls="mainNavigation"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

  <span className="fw-semibold d-lg-none">
    {content === 'bookdetails' && 'Books'}
    {content === 'dict' && 'Dictionary'}
    {content === 'notes' && 'Notes'}
    {content === 'gadgets' && 'Gadgets'}
    {content === 'layout' && 'Layout'}
    {content === 'settings' && 'Settings'}
  </span>
</div>

        <div className="collapse navbar-collapse" id="mainNavigation">
          <ul className="nav nav-tabs w-100 flex-column flex-lg-row">
            <li className="nav-item">
              <button
                type="button"
                className={`nav-link ${content === 'bookdetails' ? 'active bg-dark text-white' : 'text-secondary'}`}
                onClick={() => { onBooks(); closeMobileMenu(); } }
              >
                <i className="bi bi-book me-2"></i>
                Books
              </button>
            </li>

            <li className="nav-item">
              <button
                type="button"
                className={`nav-link ${content === 'dict' ? 'active bg-dark text-white' : 'text-secondary'}`}
                onClick={() => { onDictionary(); closeMobileMenu(); }}
              >
                <i className="bi bi-card-text me-2"></i>
                Dictionary
              </button>
            </li>

            <li className="nav-item">
              <button
                type="button"
                className={`nav-link ${content === 'notes' ? 'active bg-dark text-white' : 'text-secondary'}`}
                onClick={() => { setContent('notes'); closeMobileMenu(); } }
              >
                <i className="bi bi-journal-text me-2"></i>
                Notes
              </button>
            </li>

            <li className="nav-item">
              <button
                type="button"
                className={`nav-link ${content === 'gadgets' ? 'active bg-dark text-white' : 'text-secondary'}`}
                onClick={() => onGadgets()}
              >
                <i className="bi bi-tools me-2"></i>
                Gadgets
              </button>
            </li>

            <li className="nav-item">
              <button
                type="button"
                className={`nav-link ${content === 'layout' ? 'active bg-dark text-white' : 'text-secondary'}`}
                onClick={() => { setContent('layout'); closeMobileMenu(); } }
              >
                <i className="bi bi-grid-3x3-gap me-2"></i>
                Layout
              </button>
            </li>

            <li className="nav-item">
              <button
                type="button"
                className={`nav-link ${content === 'settings' ? 'active bg-dark text-white' : 'text-secondary'}`}
                onClick={() => { setContent('settings'); closeMobileMenu(); } }
              >
                <i className="bi bi-gear me-2"></i>
                Settings
              </button>
            </li>

          </ul>
        </div>
      </nav>
  
    

      {showLoginDialog && (
      <LoginDialog
        onOK={(credentials) => {
          resolveLogin?.(credentials);
          setShowLoginDialog(false);
        }}
        onCancel={() => {
          resolveLogin?.(null);
          setShowLoginDialog(false);
        }}
      />
     )}

      {content=='bookdetails' && <section className="check">


        <h2>{mainHeader}</h2>

        {false && books.length > 0 && <button
          disabled={loading !== null}
          onClick={() => void onPreview()}
          type="button"
          className="btn btn-outline-primary ms-2"
        >
          {"Preview"}
        </button>}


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
        {"Load"}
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

      </section>}

      {content=='bookdetails' && <section className="check">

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
            onClick={() => void onDeleteBook()}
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
                value={mode === "create" || mode == "edit" ? draft.imageFile : books[currentIndex].imageFile}
                readOnly={mode=="view"}
                onChange={(e) => setDraft({
                  ...draft,
                  imageFile: e.target.value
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

      </section>}

      {content=='dict' && <section className="check">
        <h5>
          Dictionary ({words.length} words)
        </h5>
        <div className="mb-3">

          { (
            <div className="card p-3">
              <div className="mb-2">
                <label className="form-label">English</label>
                <input
                  className="form-control"
                  value={newEng}
                  onChange={e => setNewEng(e.target.value)}
                  placeholder="Type English word..."
                  autoFocus
                />
              </div>

              {matchingWords.length > 0 && (
                <div className="list-group mb-3">
                  {matchingWords.map(w => (
                    <div key={w.id} className="list-group-item">
                      <strong>{w.eng}</strong> — {w.cro}
                    </div>
                  ))}
                </div>
              )}

              <div className="mb-2">
                <label className="form-label">Croatian</label>
                <input
                  className="form-control"
                  value={newCro}
                  onChange={e => setNewCro(e.target.value)}
                  placeholder="Croatian translation..."
                />
              </div>

              <button
                className="btn btn-success"
                disabled={!newEng.trim() || !newCro.trim()}
                onClick={onAddWord}
              >
                <i className="bi bi-plus-lg me-2"></i>
                Add word
              </button>
            </div>
          )}
        </div>
         <table className="table table-striped table-hover">
          <thead>
            <tr>
              <th>Nr</th>
              <th>English</th>
              <th>Croatian</th>
            </tr>
          </thead>

          <tbody>
            {words.map((item, index) => (
              <tr
                key={item.id}
                className={item.count > 1 ? "table-warning" : ""}
              >
                <td>{index + 1}</td>

                <td>
                  {editingId === item.id ? (
                    <input
                      className="form-control form-control-sm"
                      value={editEng}
                      onChange={e => setEditEng(e.target.value)}
                    />
                  ) : item.eng}
                </td>

                <td>
                  {editingId === item.id ? (
                    <input
                      className="form-control form-control-sm"
                      value={editCro}
                      onChange={e => setEditCro(e.target.value)}
                    />
                  ) : item.cro}
                </td>

                <td>
                  {editingId === item.id ? (
                    <>
                      <button
                        className="btn btn-sm btn-success me-2"
                        onClick={() => onUpdateWord(item.id, editCro, editEng)}
                        title="Save"
                      >
                        <i className="bi bi-check-lg"></i>
                      </button>

                      <button
                        className="btn btn-sm btn-secondary"
                        onClick={() => setEditingId(null)}
                        title="Cancel"
                      >
                        <i className="bi bi-x-lg"></i>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        className="btn btn-sm btn-primary me-2"
                        onClick={async() => {                          
                          setEditingId(item.id);
                          setEditEng(item.eng);
                          setEditCro(item.cro);
                        }}
                        title="Edit"
                      >
                        <i className="bi bi-pencil-square"></i>
                      </button>

                      <button
                        className="btn btn-sm btn-danger"
                        onClick={() => onDeleteWord(item.id)}
                        title="Delete"
                      >
                        <i className="bi bi-trash"></i>
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>

        </table>
      </section>}

      {content === 'gadgets' && gadgetDraft === null &&
        (
            <section className="check">
             <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="mb-0">
                  Gadgets [{gadgets.length} item(s)]
                </h5>

                <button
                  type="button"
                  className="btn btn-success"
                  onClick={() => void onAddGadget()}
                >
                  <i className="bi bi-plus-circle me-2"></i>
                  Add 
                </button>
              </div>

              {gadgets.map((gadget, index) => (
                <div className="card mb-3" 
                  key={gadget.id || index}
                  onDoubleClick={async() => {
                    //alert(`Gadget "${gadget.title}" double-clicked!`);
                    const response = await refreshCheck(); 
                    if ( response.ok )
                      setGadgetDraft(gadget);
                  }}
                >
                  <div className="d-flex align-items-start">
                    <img
                      src={gadget.image_url}
                      className="img-gadget"
                      alt={gadget.title}
                    />

                  <div className="card-body">
                      <h4 className="card-title">
                        {gadget.title}
                      </h4>

                      <p className="card-text">
                        {gadget.content.slice(0,50) + '...'}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </section>
        )
      }  

     
{content === 'gadgets' && gadgetDraft !== null && (
  <section className="gadget-editor">

    {/* Header */}
    <div className="d-flex justify-content-between align-items-center mb-4">
      <div>
        <h4 className="mb-1">Edit Gadget</h4>
        <small className="text-muted">
          Update the gadget details and image
        </small>
      </div>

      <button
        type="button"
        className="btn btn-primary px-4"
        onClick={() => void onSaveGadget()}
      >
        <i className="bi bi-save me-2"></i>
        Save Gadget
      </button>

      <button
          type="button"
          className="btn btn-danger ms-2"
          onClick={() => void onDeleteGadget()}
        >
          Delete
      </button>

    </div>

    {/* Editor Card */}
    <div className="card border-0 shadow-sm">
      <div className="card-body p-4">

        <div className="row g-4">

          {/* Left: Image */}
          <div className="col-md-4">
            <label className="form-label fw-semibold">
              Gadget Image
            </label>

            <div className="gadget-image-preview">
              <img
                src={previewUrl || gadgetDraft.image_url}
                alt={gadgetDraft.title || "Gadget"}
                className="img-fluid"
              />
            </div>

            
            <label className="form-label fw-semibold mt-3">
              Image File
            </label>

            <input
              type="text"
              className="form-control"
              value={gadgetDraft.image_file ?? ""}
              onChange={(e) =>
                setGadgetDraft({
                  ...gadgetDraft,
                  image_file: e.target.value
                })
              }
            />

            <div className="d-flex justify-content-start mt-2">
              <button
                type="button"
                className="btn btn-outline-primary"
                onClick={() => void onBrowseGadgetImg()}
              >
                <i className="bi bi-folder2-open me-2"></i>
                Browse...
              </button>
            </div>



          </div>

          {/* Right: Details */}
          <div className="col-md-8">

            <div className="mb-4">
              <label className="form-label fw-semibold">
                Gadget Title
              </label>

              <input
                type="text"
                className="form-control form-control-lg"
                value={gadgetDraft.title ?? ""}
                onChange={(e) =>
                  setGadgetDraft({
                    ...gadgetDraft,
                    title: e.target.value
                  })
                }
                placeholder="Enter gadget title"
              />
            </div>

            <div>
              <label className="form-label fw-semibold">
                Description / Content
              </label>

              <textarea
                className="form-control"
                rows={14}
                value={gadgetDraft.content ?? ""}
                onChange={(e) =>
                  setGadgetDraft({
                    ...gadgetDraft,
                    content: e.target.value
                  })
                }
                placeholder="Enter gadget content..."
              />
            </div>

          </div>
        </div>
      </div>
    </div>

  </section>
)}


    </main>
  );
}

export default App;
