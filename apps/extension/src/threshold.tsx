import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { IdbStore, feedOf } from "@sill/core";
import { Threshold } from "@sill/ui";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@sill/ui/styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("#root is missing");

const to = new URLSearchParams(location.search).get("to") ?? "";
const feed = feedOf(to);

createRoot(root).render(
  <StrictMode>
    {feed ? <Threshold feed={feed} store={new IdbStore()} onProceed={() => location.replace(to)} /> : <p>Nothing to open.</p>}
  </StrictMode>,
);
