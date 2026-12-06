
import { useState } from "react";
import type { book } from "../books"

export type modes = "offline" | "view" | "edit" | "create" | "delete";

export type BookDraft = {
  title: string;
  author: string;
  notes: string;
  imageFile: string;
};


interface BookBodyProps {
  onModeView: (currentBooks?: book[]) => Promise<void>;
  onModeAdd: () => Promise<void>;
  onModeEdit: () => Promise<void>;
  onModeDelete: () => Promise<void>;
  mode: modes;
  onSave: () => Promise<void>;
  onDeleteBook: () => Promise<void>;
  setCurrentBook: (idx: number) => Promise<void>;
  currentIndex: number;
  books: book[];
  previewUrl: string;
  iconMode: string;
  bookMessage: string;
  draft: BookDraft;
  setDraft: React.Dispatch<React.SetStateAction<BookDraft>>;
  onBrowse: () => Promise<void>;
}

export function BookBody({onModeView, onModeAdd, onModeEdit, onModeDelete, mode,
  onSave, onDeleteBook, setCurrentBook, currentIndex, books, previewUrl,
  iconMode, bookMessage, draft, setDraft, onBrowse }: BookBodyProps) {

 
  return (
   <section className="check">
   
            <div className="d-flex align-items-center">
           {/* Left-side buttons */}
           <div>
             <button
               disabled={false}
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
                   disabled={false}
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
  );
}
