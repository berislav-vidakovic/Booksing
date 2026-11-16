
export type ApiEndpoint = "getBooks" | "addBook";

let bookImageRoot: string = ''; 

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

export async function getBooks(setBooksMessage: React.Dispatch<React.SetStateAction<string>>) {

    try {
      const response: Response = await fetch(endpoint.getBooks);
      const body: string = await response.text();
      const result = formatResponse(body);
      setBooksMessage(
        response.ok
          ?  JSON.stringify({imgRootDir:bookImageRoot, ...JSON.parse(result)  }) 
          : `HTTP ${response.status}: ${result}`,
      );
    } catch (error) {
      setBooksMessage(
        error instanceof Error ? `Request failed: ${error.message}` : "Request failed.",
      );
    } 
    finally {
      console.log('TODO: setLoading(null)');
    }
  }
