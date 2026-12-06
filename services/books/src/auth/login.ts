import { UUID } from "crypto";
import { app } from "../app.js";
import { ACC_TOKEN_COOKIE, authService, REF_TOKEN_COOKIE } from "./service.js";

app.post("/api/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    const userId: UUID | null = await authService.validateCredentials(username, password);
    if( !userId )
      return res.status(401).send("Invalid credentials");
    else{
      // Generate access token and refresh token
      const accessToken = authService.generateAccessToken(username);
      const refreshToken = await authService.generateAndSaveRefreshToken({ userId, sessionId: null });
      // Set access token cookie
      authService.setCookie( res, ACC_TOKEN_COOKIE, accessToken );
      authService.setCookie( res, REF_TOKEN_COOKIE, refreshToken );    

      return res.status(200).send("Login successful");
    }

  } catch (error) {
    console.error(error);
    res.status(500).send("Could not login");
  }
});
