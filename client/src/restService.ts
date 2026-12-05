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

// fetch wrapper for protected endpoints - refresh check, 1 retry, login with pwd if failed
export async function fetchProtected( endpoint: string, 
    options: { method: "POST" | "GET", headers?: any, body?: any },
    onLoginRequired?: () => Promise<LoginCredentials | null>
  ): Promise<Response>{

    let response = await fetch(endpoint, { ...options, credentials: "include" } );
    if ( response.status == 401 ) { // Unauthorized - Access token invalid 
      console.log('Access token invalid, checking refresh token...');
      response = await refreshCheck();
      if ( !response.ok ) {  // Unauthorized - Refresh token invalid 
        console.log('Refresh token invalid, login with password...');
        response = await loginWithPassword(onLoginRequired);      
      }
      else { // repeat original request
        console.log('Refresh token valid, repeating original request...');
        response = await fetch(endpoint, { ...options, credentials: "include" } );
      }
    }
    return response;
  }

  async function processLoginResponse(response: Response){
    console.log('Login response:', await response.text() )
  }
