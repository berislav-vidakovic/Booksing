export type LoginCredentials = {
  username: string;
  password: string;
};

export async function refreshCheck(): Promise<Response>{
  const response = await fetch("/api/auth/refreshcheck", {
                               method: "POST", } );
  console.log('Refresh check response:', await response.text() );
  return response;
}

export async function loginWithPassword(onLoginRequired?: () => Promise<LoginCredentials | null>,
  setCredentials?: React.Dispatch<React.SetStateAction<{ username: string, password: string }>>
)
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
  if( response.ok && setCredentials && credentials ){
    setCredentials({
      username: credentials.username,
      password: credentials.password
    });
  }

  return response;  
}

// fetch wrapper for protected endpoints - refresh check, 1 retry, login with pwd if failed
export async function fetchProtected( endpoint: string, 
    options: RequestInit = {},
    onLoginRequired?: () => Promise<LoginCredentials | null>
  ): Promise<Response>{

    const optionsWithCookies: RequestInit = { ...options, credentials: "include" };
    let response = await fetch(endpoint, optionsWithCookies );

    if ( response.status == 401 ) { // Unauthorized - Access token invalid 
      console.log('Access token invalid, checking refresh token...');
      response = await refreshCheck(); 
      if ( response.ok ) { // true for HTTP status codes 200–299
        console.log('Refresh token valid, repeating original request...');
        response = await fetch(endpoint, optionsWithCookies );
      }
      else {  // UnAuthorized or other - Refresh token invalid 
        console.log('Refresh token invalid, login with password...');
        response = await loginWithPassword(onLoginRequired);      
      }
    }
    return response;
  }

  