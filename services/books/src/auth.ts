import bcrypt from "bcryptjs";
import { pool } from "./db.js";

export class Auth {
  async validateCredentials(username:string, password: string): Promise<boolean>{
    const res = await pool.query(`SELECT password FROM users
                                  WHERE username=$1`, [username]);
    let isValid = res.rows.length == 1;
    console.log('Backend validation', username, password, isValid);
    if( isValid)
      isValid &&= await bcrypt.compare( password, res.rows[0].password );

    return isValid;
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
