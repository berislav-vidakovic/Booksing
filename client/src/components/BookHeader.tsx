
import { useState } from "react";
import type { book } from "../books"

const sliderSize=8;

interface BookHeaderProps {
  mainHeader: string;
  books: book[];
  filteredBooks: book[];
  onLoadBooks: () => Promise<void>;
  searchFilter: string;
  setSearchFilter: React.Dispatch<React.SetStateAction<string>>;
  filterBooks: (pattern: string) => void;
  sliderMove: (step: number) => Promise<void>;
  sliderIdxFirst: number;
  setCurrentBook: (idx: number) => Promise<void>;
}

export function BookHeader({ mainHeader, books, filteredBooks,
  onLoadBooks, searchFilter, setSearchFilter, filterBooks,
  sliderMove, sliderIdxFirst, setCurrentBook }: BookHeaderProps) {

  function sliderBooks(): book[]{
    let sliderWindow: book[] = filteredBooks;
    if( sliderSize > filteredBooks.length){
      // TODO: implement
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
          disabled={false}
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

    </section>
  );
}
