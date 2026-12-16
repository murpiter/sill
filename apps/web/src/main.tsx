import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { IdbStore, isFeed } from "@sill/core";
import { Program, Threshold } from "@sill/ui";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@sill/ui/styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("#root is missing");

const feed = new URLSearchParams(location.search).get("feed");
const store = new IdbStore();

createRoot(root).render(
  <StrictMode>
    {isFeed(feed) ? <Threshold feed={feed} store={store} /> : <Program store={store} />}
  </StrictMode>,
);
