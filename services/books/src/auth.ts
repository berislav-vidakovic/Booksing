import bcrypt from "bcryptjs";
import { pool } from "./db.js";
import jwt from "jsonwebtoken";
import { Response } from "express";
import { access } from "fs";

const accessTokenExpireMins = 15;
const refreshTokenExpireDays = 7;

export const ACC_TOKEN_COOKIE = "accessToken";
export const REF_TOKEN_COOKIE = "refreshToken";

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

  generateAccessToken(username: string): string{
    const secret = process.env.JWT_ACCESS_SECRET;
    if (!secret) {
      throw new Error("JWT_ACCESS_SECRET is not defined");
    }
    const accessToken = jwt.sign(
      { username },
      secret,
      { expiresIn: `${accessTokenExpireMins}m` }
    );
    return accessToken; 
  }

  generateAndSaveRefreshToken(username: string, refToken: string = ''): string{
    const secret = process.env.JWT_REFRESH_SECRET;
    if (!secret) {
      throw new Error("JWT_REFRESH_SECRET is not defined");
    }
 
    const refreshToken = jwt.sign(
      { username },
      secret,
      { expiresIn: `${refreshTokenExpireDays}d` }
    );

    // TODO: save refresh token to DB
    return refreshToken;
  }

  setCookie(res: Response, key: string, value: string){
    let path = "/";
    
    let maxAge = 1 * 60 * 60 * 1000; //1h default
    if( key == ACC_TOKEN_COOKIE )
      maxAge = accessTokenExpireMins * 60 * 1000;
    else if( key == REF_TOKEN_COOKIE ) {
      maxAge = refreshTokenExpireDays * 24 * 60 * 60 * 1000;
     // path = "/api/auth/refreshcheck"; // Telling the Browser: "Only send this cookie
      //  when making requests to /api/auth/refresh or URLs underneath that path."
    }

    res.cookie(key, value, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge, path
    });
  }
  
}
