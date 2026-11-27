import { pool } from "./db.js";

export class Auth {
  async validateCredentials(username:string, password: string): Promise<boolean>{
    return true;
  }

  async validateRefreshToken(refToken: string): Promise<boolean>{
    return true;
  }

  generateAccessToken(): string{
    return ''; 
  }

  generateAndSaveRefreshToken(refToken: string = ''): string{
    return ''; 
  }
  
}
