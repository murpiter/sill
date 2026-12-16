import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { IdbStore } from "@sill/core";
import { Program, Threshold } from "@sill/ui";
import { returnAddress } from "./route";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@sill/ui/styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("#root is missing");

const target = returnAddress(location.search);
const proceed = () => {
  if (!target) return;
  const go = () => location.replace(target.to);
  chrome.runtime.sendMessage({ proceed: target.to }).then(go, go);
};

const store = new IdbStore();

createRoot(root).render(
  <StrictMode>
    {target ? <Threshold feed={target.feed} store={store} onProceed={proceed} /> : <Program store={store} />}
  </StrictMode>,
);
