
import { useState } from "react";
import { LoginCredentials } from "../restService";

interface LoginDialogProps {
  onOK: (credentials: LoginCredentials) => void;
  onCancel: () => void;
}

export function LoginDialog({ onOK, onCancel }: LoginDialogProps) {
  const [username, setUsername] = useState("Admin");
  const [password, setPassword] = useState("");

  return (
    <div className="modal d-block" tabIndex={-1} role="dialog">
      <div className="modal-dialog modal-dialog-centered" role="document">
        <div className="modal-content">

          <div className="modal-header">
            <h5 className="modal-title">Login</h5>
          </div>

          <div className="modal-body">
            <div className="mb-3">
              <label className="form-label">Username</label>
              <input
                type="text"
                className="form-control"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div className="mb-3">
              <label className="form-label">Password</label>
              <input
                type="password"
                className="form-control"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={onCancel}>
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={() => onOK({username, password})}
            >
              OK
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
