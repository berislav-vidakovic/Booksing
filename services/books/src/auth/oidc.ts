import "../config.js";
import { ConfidentialClientApplication } from "@azure/msal-node";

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

