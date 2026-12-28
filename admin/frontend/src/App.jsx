import { useEffect } from "react";
import { AppRoutes } from "./routes/AppRoutes.jsx";
import { onAuthChanged, readAuth } from "./services/authStorage.js";
import { installForceCaps, setCapsMode } from "./utils/forceCaps.js";
import "./styles/theme.css";
import "./styles/app.css";

export default function App() {
  useEffect(() => {
    const syncCaps = () => setCapsMode(Boolean(readAuth()?.refreshToken));
    syncCaps();
    const stopCaps = installForceCaps();
    const stopAuth = onAuthChanged(syncCaps);
    return () => {
      stopCaps();
      stopAuth();
      setCapsMode(false);
    };
  }, []);

  return <AppRoutes />;
}

