
import { useState } from "react";
import { LoginCredentials, loginWithPassword, refreshCheck } from "../restService";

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
  return (
    <>
     <section className="check">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h5>Users and Admin </h5>
        <hr />
        <button
          disabled={false}
          onClick={() => loginWithPassword(requestLogin, setCredentials)}
          type="button"
          className="btn btn-primary ms-2"
        >
          {"Login"}
        </button>
      </div>
      <hr />
      <h6>Current User: {credentials.username}</h6>
      </section>
    </>
  );
}
