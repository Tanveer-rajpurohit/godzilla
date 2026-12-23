import { isTauri } from "@tauri-apps/api/core";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>{isTauri() ? <App /> : <p className="blank">Open the Godzilla app to use this.</p>}</StrictMode>,
);
