

export async function sendRequest( endpoint: string, 
    options: { method: "POST" | "GET", headers?: any, body?: any }
  ): Promise<Response>{

    const response = await fetch(endpoint, options );
    return response;
  }


  