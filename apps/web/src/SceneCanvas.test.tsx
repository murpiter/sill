import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SceneCanvas } from "./SceneCanvas";
import { SCENES } from "./scenes";

const scene = SCENES[0];

class LoadedImage {
  naturalWidth = 1280;
  naturalHeight = 720;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  set src(_: string) {
    queueMicrotask(() => this.onload?.());
  }
}

function fakeCanvas(reduceMotion: boolean) {
  const ctx = new Proxy({}, { get: (_, k) => (k === "createRadialGradient" ? () => ({ addColorStop: vi.fn() }) : vi.fn()) });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as never);
  vi.stubGlobal("Image", LoadedImage);
  vi.stubGlobal("matchMedia", () => ({ matches: reduceMotion }));
  const raf = vi.fn((cb: FrameRequestCallback) => (cb(0), 7));
  vi.stubGlobal("requestAnimationFrame", raf);
  const cancel = vi.fn();
  vi.stubGlobal("cancelAnimationFrame", cancel);
  return { raf, cancel };
}

describe("SceneCanvas", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("falls back to the still painting without a canvas", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    render(<SceneCanvas scene={scene} />);
    expect(screen.getByRole("img").getAttribute("alt")).toBe(scene.alt);
  });

  it("draws a single frame when motion is reduced", async () => {
    const { raf } = fakeCanvas(true);
    render(<SceneCanvas scene={scene} />);
    await vi.waitFor(() => expect(raf).toHaveBeenCalledTimes(1));
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe(scene.alt);
  });

  it("stops animating when unmounted", async () => {
    const { raf, cancel } = fakeCanvas(false);
    raf.mockImplementation(() => 7);
    const { unmount } = render(<SceneCanvas scene={scene} />);
    await vi.waitFor(() => expect(raf).toHaveBeenCalled());
    unmount();
    expect(cancel).toHaveBeenCalledWith(7);
  });
});
