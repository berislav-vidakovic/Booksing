export type LoginCredentials = {
  username: string;
  password: string;
};

export async function sendRequest( endpoint: string, 
    options: { method: "POST" | "GET", headers?: any, body?: any },
    onLoginRequired?: () => Promise<LoginCredentials | null>
  ): Promise<Response>{

    const response = await fetch(endpoint, options );
    if (response.status === 401) { // Access token invalid
      const credentials = await onLoginRequired?.();
      console.log('Createntials entered: ', credentials);
    }

    return response;
  }


