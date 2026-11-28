export type LoginCredentials = {
  username: string;
  password: string;
};

export async function sendRequest( endpoint: string, 
    options: { method: "POST" | "GET", headers?: any, body?: any },
    onLoginRequired?: () => Promise<LoginCredentials | null>
  ): Promise<Response>{

    const response = await fetch(endpoint, options );
    //if (response.status === 401) { // Access token invalid
      const credentials = await onLoginRequired?.();
      console.log('Credentials entered: ', credentials);
      const resp = await fetch("/api/login", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            username: credentials?.username,
            password: credentials?.password
          })}
        );
      console.log('Login response:', await resp.text() )

    //}

    return response;
  }


