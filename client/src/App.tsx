import { useEffect, useState } from "react";
import { formatResponse, getBooks, type book  } from "./books";
import { LoginCredentials, fetchProtected, refreshCheck } from "./restService";
import { LoginDialog } from "./components/LoginDialog";
import { BookHeader } from "./components/BookHeader";
import { BookBody, type modes, type BookDraft } from "./components/BookBody";
import { Collapse } from "bootstrap";
import { Dict, EngCroWord } from "./components/Dict";
import { type Gadget, GagdetComponent } from "./components/Gadget";
import { Settings } from "./components/Settings";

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

  const [books, setBooks] = useState<book[]>([]);
  const [filteredBooks, setFilteredBooks] = useState<book[]>(books);

  const [gadgets, setGadgets] = useState<Gadget[]>([]);
  const [gadgetDraft, setGadgetDraft] = useState<Gadget | null>(null);
  const [gadgetImage, setGadgetImage] = useState<File | null>(null);

  const [words, setWords] = useState<EngCroWord[]>([]);

  const [editingId, setEditingId] = useState<string | null>(null);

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

  
  const [sliderIdxFirst, setSliderIdxFirst] = useState<number>(0);

  const [iconMode, setIconMode] = useState<string>("bi bi-eye  me-2");

  const [content, setContent] = useState<'bookdetails' | 
  'dict' | 'notes' | 'gadgets' | 'layout' | 'settings'>('bookdetails');
  


  const [showLoginDialog, setShowLoginDialog] = useState<boolean>(false);
  const [credentials, setCredentials] = useState({
    username: "(none)", password: "" });
  const [resolveLogin, setResolveLogin] =
    useState<((credentials: LoginCredentials | null) => void) | null>(null);

  
  useEffect(() => { onBooks(); }, []); // execute initially when component mounts

  async function check(name: CheckName) {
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

      {content=='bookdetails' && <BookHeader
        mainHeader={mainHeader}
        books={books}
        filteredBooks={filteredBooks}
        onLoadBooks={onLoadBooks}
        searchFilter={searchFilter}
        setSearchFilter={setSearchFilter}
        filterBooks={filterBooks}
        sliderMove={sliderMove}
        sliderIdxFirst={sliderIdxFirst}
        setCurrentBook={setCurrentBook}
      />}

      {content=='bookdetails' && <BookBody 
        onModeView={onModeView}
        onModeAdd={onModeAdd}
        onModeDelete={onModeDelete}
        onModeEdit={onModeEdit}
        mode={mode}
        onSave={onSave}
        onDeleteBook={onDeleteBook}
        setCurrentBook={setCurrentBook}
        currentIndex={currentIndex}
        books={books}
        previewUrl={previewUrl}
        iconMode={iconMode}
        bookMessage={bookMessage}
        draft={draft}
        setDraft={setDraft}
        onBrowse={onBrowse}
      />}

      {content=='dict' && <Dict
        words={words}
        newEng={newEng}
        setNewEng={setNewEng}
        newCro={newCro}
        setNewCro={setNewCro}
        onAddWord={onAddWord}
        onUpdateWord={onUpdateWord}
        editingId={editingId}
        setEditingId={setEditingId}
        onDeleteWord={onDeleteWord}

      />}

      {content === 'gadgets' && <GagdetComponent
        gadgetDraft={gadgetDraft}
        setGadgetDraft={setGadgetDraft}
        gadgets={gadgets}
        onSaveGadget={onSaveGadget}
        onDeleteGadget={onDeleteGadget}
        previewUrl={previewUrl}
        onBrowseGadgetImg={onBrowseGadgetImg}        
      />}  

       {content === 'settings' && <Settings
        showLoginDialog={showLoginDialog}
        setShowLoginDialog={setShowLoginDialog}
        credentials={credentials}
        setCredentials={setCredentials}
        resolveLogin={resolveLogin}
        setResolveLogin={setResolveLogin}
        requestLogin={requestLogin}
       
       />}  
     
    </main>
  );
}

export default App;
