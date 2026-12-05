export type ApiEndpoint = "getBooks" | "addBook";

let bookImageRoot: string = ''; 

export type book = {
  author: string;
  title: string;
  id: string;
  notes: string;
  imageUrl: string;
  imageFile: string;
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

export async function getBooks(): Promise<book[]> {
  const books: book[] = [];

  try {
    const response: Response = await fetch(endpoint.getBooks);
    const body: string = await response.text();
    const result = formatResponse(body);
    if( response.ok ) {
      const json = JSON.parse(result);
      books.length = 0;
      for( let aBook of json.books ){
        const imageFile = aBook.image_file;
        const imageUrl: string = await getBookImage(aBook.id, imageFile);
        books.push({ author: aBook.author,
                    title: aBook.title,
                    id: aBook.id,
                    notes: aBook.notes,
                    imageUrl,
                    imageFile
        })
      };
    }
    return books;
  } 
  catch (error) {
    console.error(
      error instanceof Error ? `Request failed: ${error.message}` : "Request failed.",
    );
    return [];
  } 
  finally {
    console.log('TODO: setLoading(null)');
  }
}

async function getBookImage(bookId: string, imgFile: string): Promise<string> {

  // Development: use local dummy images
  if (import.meta.env.DEV) {
    return `/images/${imgFile}`;
  }

  const response = await fetch(`/api/books/${bookId}/image`);

  if (!response.ok) {
    throw new Error(`Could not retrieve image for book ${bookId}`);
  }
  const imageBlob: Blob = await response.blob();

  const imageUrl: string = URL.createObjectURL(imageBlob);
  console.log(`Image URL for book ${bookId}: ${imageUrl}`);
  return imageUrl;
}



