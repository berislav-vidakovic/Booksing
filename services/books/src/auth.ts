import bcrypt from "bcryptjs";
import { pool } from "./db.js";
import jwt from "jsonwebtoken";
import { RequestHandler, Response } from "express";
import { UUID } from "crypto";

const accessTokenExpireMins = 15;
const refreshTokenExpireDays = 7;

export const ACC_TOKEN_COOKIE = "accessToken";
export const REF_TOKEN_COOKIE = "refreshToken";

export class Auth {
  authenticateAccessToken: RequestHandler = (req, res, next) => {
    const token = req.cookies?.[ACC_TOKEN_COOKIE];

    if (!token) {
      console.log("Access token NOT received, checking...");

      return res.status(401).json({
        message: "Authentication required"
      });
    }

    const secret = process.env.JWT_ACCESS_SECRET;

    if (!secret) {
      console.error("JWT_ACCESS_SECRET is not defined");
      return res.status(500).json({
        message: "Internal server error"
      });
    }

    console.log("Access token received, checking...");

    try {
      jwt.verify(token, secret);
      next();

    } catch (error) {
      return res.status(401).json({
        message: "Invalid or expired access token"
      });
    }
  };
  
  async validateCredentials(username:string, password: string): Promise<UUID | null>{
    const res = await pool.query(`SELECT id, password FROM users
                                  WHERE username=$1`, [username]);
    if( res.rows.length != 1 ||
      ! await bcrypt.compare( password, res.rows[0].password ) )
        return null;

    return res.rows[0].id;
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

  async generateAndSaveRefreshToken(userId: UUID): Promise<string>{
    const secret = process.env.JWT_REFRESH_SECRET;
    if (!secret) {
      throw new Error("JWT_REFRESH_SECRET is not defined");
    }
    const refreshToken = jwt.sign(
      { userId },
      secret,
      { expiresIn: `${refreshTokenExpireDays}d` }
    );

    // save refresh token to DB
    const expireDate = new Date(
      Date.now() + refreshTokenExpireDays * 24 * 60 * 60 * 1000
    );

    await pool.query(
      `INSERT INTO sessions ("userId", refresh_token, expire_date)
      VALUES ($1, $2, $3)`,
      [userId, refreshToken, expireDate]
    );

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
