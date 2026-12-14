import "../config.js";
import { ConfidentialClientApplication } from "@azure/msal-node";
import { randomBytes } from "node:crypto";
import { CryptoProvider } from "@azure/msal-node";

const clientId = process.env.OIDC_CLIENT_ID;
const tenantId = process.env.OIDC_TENANT_ID;
const clientSecret = process.env.OIDC_CLIENT_SECRET;
const redirectUri = process.env.OIDC_REDIRECT_URI;

if (!clientId || !tenantId || !clientSecret || !redirectUri) {
  throw new Error("Missing OIDC environment variables");
}

export const oidcRedirectUri = redirectUri;

export const msalClient = new ConfidentialClientApplication({
  auth: {
    clientId,
    authority: `https://login.microsoftonline.com/${tenantId}`,
    clientSecret
  }
});

export interface OidcLoginTransaction {
  nonce: string;
  codeVerifier: string;
  expiresAt: number;
}

export const oidcTransactions =
  new Map<string, OidcLoginTransaction>();

export const cryptoProvider = new CryptoProvider();

export const OIDC_STATE_COOKIE = "oidcState";

export const oidcTransactionLifetime = 10 * 60 * 1000;

export function generateRandomValue(): string {
  return randomBytes(32).toString("base64url");
}


export interface OidcIdTokenClaims {
  iss?: string;
  aud?: string;
  tid?: string;
  oid?: string;
  sub?: string;
  name?: string;
  preferred_username?: string;
  roles?: string[];
  nonce?: string;
}
