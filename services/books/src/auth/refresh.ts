import { app } from "../app.js";
import { ACC_TOKEN_COOKIE, authService, REF_TOKEN_COOKIE, Session } from "./service.js";


app.post("/api/auth/refreshcheck", async (request, response) => {
  // Extract ref token from cookies
  const refToken = request.cookies?.[REF_TOKEN_COOKIE];

  if (!refToken) {
    console.log("Refresh token NOT received, checking...");
    return response.status(401).json({
      message: "Authentication required"
    });
  }

  // extract userId from refresh token and check DB entry
  const session: Session | null = await authService.validateRefreshToken(refToken);
  if (!session) {
    console.log("Refresh token invalid or expired");
    return response.status(401).json({
      message: "Invalid or expired refresh token"
    });
  }

  // Generate new access token and refresh token
  const accessToken = authService.generateAccessToken(session.userId.toString());

  // Session splits flows for INSERT vs UPDATE of refresh token in DB
  const refreshToken = await authService.generateAndSaveRefreshToken(session);
  
  // Set access token cookie
  authService.setCookie( response, ACC_TOKEN_COOKIE, accessToken );
  authService.setCookie( response, REF_TOKEN_COOKIE, refreshToken );    

  response.status(200).json({status: "Refresh check successful. New Tokens generated"});
});
