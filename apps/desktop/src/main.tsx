// shim some stuff
import "core-js/actual/promise";
import "core-js/full/bigint";

import React from "react";
import ReactDOM from "react-dom/client";
import { getCurrentWindow } from "@tauri-apps/api/window";
const App = React.lazy(() => (getCurrentWindow().label === "settings" ? import("./SettingsApp") : import("./App")));
import { HashRouter } from "react-router-dom";
import "./styles.css";
import { ThemeProvider } from "./components/theme-provider";
import { TooltipProvider } from "./components/ui/tooltip";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <HashRouter>
      <TooltipProvider>
        <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
          <React.Suspense fallback={null}>
            <App />
          </React.Suspense>
        </ThemeProvider>
      </TooltipProvider>
    </HashRouter>
  </React.StrictMode>
);
