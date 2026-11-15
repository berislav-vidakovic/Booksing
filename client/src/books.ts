
export type ApiEndpoint = "getBooks" | "addBook";

export const endpoint: Record<ApiEndpoint, string> = {
  getBooks: "/api/getbooks",
  addBook: "/api/addbook",
};

export function formatResponse(body: string): string {
  try {
    return JSON.stringify(JSON.parse(body));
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
          ? result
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
