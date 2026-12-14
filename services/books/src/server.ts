import { app } from "./app.js";
import "./auth/login.js";
import "./auth/refresh.js";

import { config } from "./config.js";
import { pool } from "./db.js";
import {
  msalClient,
  oidcRedirectUri,
  oidcTransactions,
  cryptoProvider,
  generateRandomValue,
  OIDC_STATE_COOKIE,
  oidcTransactionLifetime,
  OidcIdTokenClaims
} from "./auth/oidc.js";

const server = app.listen(config.port, () => {
  console.log(`Server listening on http://localhost:${config.port}`);
  console.log("MSAL initialized:", !!msalClient);
  console.log("OIDC redirect URI:", oidcRedirectUri);
});

function shutdown(signal: string): void {
  console.log(`${signal} received; shutting down`);

  server.close((error) => {
    if (error) {
      console.error("Failed to close HTTP server:", error);
      process.exitCode = 1;
    }

    void pool.end().catch((poolError: unknown) => {
      console.error("Failed to close database pool:", poolError);
      process.exitCode = 1;
    });
  });
}

process.once("SIGINT", () => shutdown("SIGINT"));
process.once("SIGTERM", () => shutdown("SIGTERM"));


app.get("/api/auth/oidc/login", async (req, res) => {
  try {
    // 1. Generate state and nonce
    const state = generateRandomValue();
    const nonce = generateRandomValue();

    // 2. Generate PKCE values
    const { verifier, challenge } =
      await cryptoProvider.generatePkceCodes();

    // 3. Build the Microsoft authorization URL
    const authUrl = await msalClient.getAuthCodeUrl({
      scopes: ["openid", "profile"],
      redirectUri: oidcRedirectUri,
      responseMode: "query",
      state,
      nonce,
      codeChallenge: challenge,
      prompt: "consent", // select_account login consent none
      codeChallengeMethod: "S256",
      extraQueryParameters: {
        ui_locales: "en-GB",
        mkt: "en-GB"
      }
    });

    // 4. Store the temporary login transaction
    if (oidcTransactions.size >= 1000) {
      return res.status(503).json({
        message: "Too many pending login attempts. Please try again later."
      });
    }
    oidcTransactions.set(state, {
      nonce,
      codeVerifier: verifier,
      expiresAt: Date.now() + oidcTransactionLifetime
    });

    // Remove abandoned login attempts
    setTimeout(() => {
      oidcTransactions.delete(state);
    }, oidcTransactionLifetime).unref();

    // 5. Associate the login attempt with the browser
    res.cookie(OIDC_STATE_COOKIE, state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: oidcTransactionLifetime,
      path: "/api/auth/callback"
    });

    // 6. Redirect browser to Microsoft
    res.redirect(authUrl);

  } catch (error) {
    console.error("Failed to initiate OIDC login");

    res.status(500).json({
      message: "Failed to initiate OIDC login"
    });
  }
});

app.get("/api/auth/callback", async (req, res) => {

  const code = req.query.code;
  const state = req.query.state;
  const cookieState = req.cookies?.[OIDC_STATE_COOKIE];

  // 1. Validate required parameters
  if (
    typeof code !== "string" || !code ||
    typeof state !== "string" || !state
  ) {
    return res.status(400).json({
      message: "Missing or invalid OIDC parameters"
    });
  }

  // 2. Compare returned state with browser cookie
  if (state !== cookieState) {
    return res.status(400).json({
      message: "OIDC state mismatch"
    });
  }

  // 3. Retrieve the original login transaction
  const transaction = oidcTransactions.get(state);

  if (!transaction) {
    return res.status(400).json({
      message: "OIDC login transaction not found"
    });
  }

  // 4. Consume the transaction (single use)
  oidcTransactions.delete(state);

  res.clearCookie(OIDC_STATE_COOKIE, {
    path: "/api/auth/callback",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax"
  });

  // 5. Check expiration
  if (transaction.expiresAt <= Date.now()) {
    return res.status(400).json({
      message: "OIDC login transaction expired"
    });
  }

  // 6. Exchange the authorization code for tokens
  try {
    const tokenResponse = await msalClient.acquireTokenByCode({
      code,
      scopes: ["openid", "profile"],
      redirectUri: oidcRedirectUri,
      codeVerifier: transaction.codeVerifier,
      nonce: transaction.nonce
    });

    const claims = tokenResponse.idTokenClaims as OidcIdTokenClaims | undefined;

    if (!claims) {
      return res.status(401).json({
        message: "OIDC ID token claims missing"
      });
    }

    return res.status(200).json({
      message: "OIDC token exchange successful",
      identity: {
        iss: claims.iss,
        aud: claims.aud,
        tid: claims.tid,
        oid: claims.oid,
        sub: claims.sub,
        name: claims.name,
        preferred_username: claims.preferred_username,
        roles: claims.roles ?? []
      },
      nonceMatches: claims.nonce === transaction.nonce
    });
  } 
  catch (error) {
    console.error("OIDC token exchange failed");
    if (error instanceof Error) {
      console.error("Error name:", error.name);
      console.error("Error message:", error.message);
    }

    return res.status(500).json({
      message: "OIDC token exchange failed"
    });
  }
});


