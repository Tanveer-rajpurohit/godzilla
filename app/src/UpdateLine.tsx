import { useEffect, useState } from "react";
import { problem, send } from "./backend";
import { findUpdate } from "./update";

/** Shows up only when there is a newer version. */
export function UpdateLine() {
  const [version, setVersion] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => void findUpdate().then(setVersion), []);
  if (!version) return null;

  const install = async () => {
    setBusy(true);
    setError("");
    try {
      await send("install_update", {});
    } catch (e) {
      setError(problem(e));
    }
    setBusy(false);
  };

  return (
    <div className="note">
      <p>Version {version} is ready. Your data stays.</p>
      <button type="button" className="link" disabled={busy} onClick={install}>
        {busy ? "Updating" : "Update now"}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
