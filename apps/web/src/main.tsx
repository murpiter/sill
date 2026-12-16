import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { IdbStore, isFeed } from "@sill/core";
import { Threshold } from "@sill/ui";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@sill/ui/styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("#root is missing");

const param = new URLSearchParams(location.search).get("feed");
const feed = isFeed(param) ? param : "instagram";

createRoot(root).render(
  <StrictMode>
    <Threshold feed={feed} store={new IdbStore()} />
  </StrictMode>,
);
