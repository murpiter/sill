import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SceneCanvas } from "./SceneCanvas";
import { SCENES } from "./scenes";

const scene = SCENES[0];

class BrokenImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  set src(_: string) {
    queueMicrotask(() => this.onerror?.());
  }
}

class LoadedImage {
  naturalWidth = 1280;
  naturalHeight = 720;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  set src(_: string) {
    queueMicrotask(() => this.onload?.());
  }
}

function fakeCanvas(reduceMotion: boolean, image: unknown = LoadedImage) {
  const ctx = new Proxy({}, { get: (_, k) => (k === "createRadialGradient" || k === "createLinearGradient" ? () => ({ addColorStop: vi.fn() }) : vi.fn()) });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as never);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(400);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1600);
  vi.stubGlobal("Image", image);
  vi.stubGlobal("matchMedia", () => ({ matches: reduceMotion }));
  const raf = vi.fn((cb: FrameRequestCallback) => (cb(0), 7));
  vi.stubGlobal("requestAnimationFrame", raf);
  const cancel = vi.fn();
  vi.stubGlobal("cancelAnimationFrame", cancel);
  const observer: { resized: () => void; disconnect: () => void } = { resized: () => undefined, disconnect: vi.fn() };
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(cb: () => void) {
        observer.resized = cb;
      }
      observe = () => queueMicrotask(() => observer.resized());
      disconnect = observer.disconnect;
    },
  );
  return { raf, cancel, observer };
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

  it("falls back to the still painting when the image fails to load", async () => {
    fakeCanvas(false, BrokenImage);
    render(<SceneCanvas scene={scene} />);
    await vi.waitFor(() => expect(screen.getByRole("img").getAttribute("alt")).toBe(scene.alt));
  });

  it("draws a still frame when motion is reduced, again only on resize", async () => {
    const { raf, observer } = fakeCanvas(true);
    const { unmount } = render(<SceneCanvas scene={scene} />);
    await vi.waitFor(() => expect(raf).toHaveBeenCalledTimes(1));
    const canvas = screen.getByRole<HTMLCanvasElement>("img");
    expect(canvas.getAttribute("aria-label")).toBe(scene.alt);
    expect([canvas.width, canvas.height]).toEqual([1280, 720]);
    observer.resized();
    expect(raf).toHaveBeenCalledTimes(2);
    unmount();
    expect(observer.disconnect).toHaveBeenCalled();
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
