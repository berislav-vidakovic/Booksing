
import { useState } from "react";
import { LoginCredentials, loginWithPassword, refreshCheck } from "../restService";
import { loginOIDC } from "../loginOIDC";

interface SettingsProps {
  showLoginDialog: boolean;
  setShowLoginDialog: React.Dispatch<React.SetStateAction<boolean>>;
  credentials: { username: string, password: string };
  setCredentials: React.Dispatch<React.SetStateAction<{ username: string, password: string }>>;
  resolveLogin: ((credentials: LoginCredentials | null) => void) | null;
  setResolveLogin: React.Dispatch<React.SetStateAction<((credentials: LoginCredentials | null) => void) | null>>;
  requestLogin: () => Promise<LoginCredentials | null>;
}

export function Settings( {showLoginDialog, setShowLoginDialog,
  credentials, setCredentials, resolveLogin, setResolveLogin, requestLogin }: SettingsProps) {

  const [authType, setAuthType] = useState<"OIDC" | "Local">("Local");

  async function runLogin(){
    if( authType == "Local")
      await loginWithPassword(requestLogin, setCredentials);
    else
      await loginOIDC();
  }

  return (
    <>
     <section className="check">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h5>Users and Admin </h5>
        <hr />
        <button
          disabled={false}
          onClick={() => runLogin() }
          type="button"
          className="btn btn-primary ms-2"
        >
          {"Login"}
        </button>
      </div>
      <div className="mb-3">
      <label className="form-label fw-semibold">
        Authentication method
      </label>

      <div className="btn-group w-100" role="group">
            <input
              type="radio"
              className="btn-check"
              name="authType"
              id="authOIDC"
              value="OIDC"
              checked={authType === "OIDC"}
              onChange={() => setAuthType("OIDC")}
            />
            <label className="btn btn-outline-primary" htmlFor="authOIDC">
              <i className="bi bi-shield-lock me-2"></i>
              OIDC
            </label>

            <input
              type="radio"
              className="btn-check"
              name="authType"
              id="authLocal"
              value="Local"
              checked={authType === "Local"}
              onChange={() => setAuthType("Local")}
            />
            <label className="btn btn-outline-primary" htmlFor="authLocal">
              <i className="bi bi-person-lock me-2"></i>
              Local
            </label>
          </div>
        </div>
      <hr />
      <h6>Current User: {credentials.username}</h6>
      </section>
    </>
  );
}
