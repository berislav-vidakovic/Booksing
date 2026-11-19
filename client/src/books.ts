export type ApiEndpoint = "getBooks" | "addBook";

let bookImageRoot: string = ''; 

export type book = {
  author: string;
  title: string;
  imgFullPath: string;
  notes: string;
}


export const endpoint: Record<ApiEndpoint, string> = {
  getBooks: "/api/getbooks",
  addBook: "/api/addbook",
};

export function formatResponse(body: string): string {
  try {
    const json = JSON.parse(body);
    if( json.settings ){
      for( let setting of json.settings )
        if( setting.key == 'bookImageRoot'){
          bookImageRoot = setting.value;
          break;
        }
    }
    return JSON.stringify(json);
  } catch {
    return body || "The server returned an empty response.";
  }
}

export async function getBooks(setBooks: React.Dispatch<React.SetStateAction<book[]>>) {
  try {
    const response: Response = await fetch(endpoint.getBooks);
    const body: string = await response.text();
    const result = formatResponse(body);
    if( response.ok ) {
      const json = JSON.parse(result);
      /* 
      "books": [
        {
            "id": "69eca427-ffd7-4568-b43c-321ee5a5c278",
            "title": "Dracula",
            "author": "Bram Stoker",
            "image_path": "dracula.png",
            "notes": "In Progress"
        }, 
        export type book = {
          author: string;
          title: string;
          imgFullPath: string;
          notes: string;
        }
        
        */
      const books: book[] = [];
      for( let aBook of json.books ){
        books.push({ author: aBook.author,
                    title: aBook.title,
                    imgFullPath: 'images/'+aBook.image_path,
                    notes: aBook.notes
        })
      };
      setBooks(books);
    }
  } catch (error) {
    console.error(
      error instanceof Error ? `Request failed: ${error.message}` : "Request failed.",
    );
  } 
  finally {
    console.log('TODO: setLoading(null)');
  }
}


