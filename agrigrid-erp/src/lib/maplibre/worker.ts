import * as maplibregl from "maplibre-gl";

let configured = false;

/** MapLibre needs an absolute worker URL when bundled with Next/Turbopack. */
export function configureMapLibreWorker() {
  if (configured || typeof window === "undefined") return;
  const workerPath = "/maplibre-gl-worker.mjs";
  const url = workerPath.startsWith("http")
    ? workerPath
    : `${window.location.origin}${workerPath}`;
  maplibregl.setWorkerUrl(url);
  configured = true;
}