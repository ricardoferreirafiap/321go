
  import { createRoot } from "react-dom/client";
  import App from "./app/App";
  import "./styles/index.css";

  createRoot(document.getElementById("root")!).render(<App />);

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        if (import.meta.env.PROD) {
          void navigator.serviceWorker.register("/service-worker.js");
          void navigator.storage?.persist?.();
          return;
        }

        // Avoid stale cached bundles while developing locally.
        void navigator.serviceWorker.getRegistrations().then((registrations) => {
          registrations.forEach((registration) => {
            void registration.unregister();
          });
        });
    });
  }
  