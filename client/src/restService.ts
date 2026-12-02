export type LoginCredentials = {
  username: string;
  password: string;
};

async function refreshCheck(): Promise<Response>{
  const response = await fetch("/api/auth/refreshcheck", {
                               method: "POST", } );
  console.log('Refresh check response:', await response.text() );
  return response;
}

async function loginWithPassword(onLoginRequired?: () => Promise<LoginCredentials | null>)
             : Promise<Response>{
  const credentials = await onLoginRequired?.();
  console.log('Credentials entered: ', credentials);
  // TODO handle cancel - null credentials
  const response = await fetch("/api/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        username: credentials?.username,
        password: credentials?.password
      })}
    );
  await processLoginResponse(response);
  return response;  
}

export async function sendRequest( endpoint: string, 
    options: { method: "POST" | "GET", headers?: any, body?: any },
    onLoginRequired?: () => Promise<LoginCredentials | null>
  ): Promise<Response>{

    let response = await fetch(endpoint, { ...options, credentials: "include" } );
    if ( response.status == 401 ) { // Unauthorized - Access token invalid 
      //response = await refreshCheck();
      //if ( response.status == 401 )  // Unauthorized - Refresh token invalid 
        response = await loginWithPassword(onLoginRequired);      
      //else // repeat original request
        //response = await fetch(endpoint, options );
    }
    return response;
  }

  async function processLoginResponse(response: Response){
    console.log('Login response:', await response.text() )
  }
