import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CrossfadeImage } from "./CrossfadeImage";

const layers = () => [...document.querySelectorAll("img")].map((img) => `${img.getAttribute("src")}:${img.dataset.layer}`);
const load = (src: string) => fireEvent.load(document.querySelector(`img[src="${src}"]`)!);
const fail = (src: string) => fireEvent.error(document.querySelector(`img[src="${src}"]`)!);
const reduced = () =>
  vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
    matches: query.includes("reduce"), media: query, onchange: null, addListener: () => {}, removeListener: () => {},
    addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false,
  }));

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

function shown(src: string) {
  const view = render(<CrossfadeImage src={src} alt="Materiał" />);
  load(src);
  act(() => vi.advanceTimersByTime(700));
  return view;
}

it("keeps the old picture until the new one loads, then fades it in and drops the old one", () => {
  const { rerender } = shown("/a.png");
  expect(layers()).toEqual(["/a.png:shown"]);

  rerender(<CrossfadeImage src="/b.png" alt="Materiał" />);
  expect(layers()).toEqual(["/a.png:shown", "/b.png:incoming"]);
  expect(document.querySelector('img[src="/b.png"]')).toHaveClass("opacity-0");
  expect(document.querySelector('img[src="/a.png"]')).toHaveAttribute("alt", "");

  load("/b.png");
  expect(document.querySelector('img[src="/b.png"]')).toHaveClass("opacity-100");
  act(() => vi.advanceTimersByTime(700));
  expect(layers()).toEqual(["/b.png:shown"]);
  expect(document.querySelector("img")).toHaveAttribute("alt", "Materiał");
});

it("goes A → B → C with two images at most and ignores the dropped one", () => {
  const { rerender } = shown("/a.png");
  rerender(<CrossfadeImage src="/b.png" alt="" />);
  rerender(<CrossfadeImage src="/c.png" alt="" />);
  expect(layers()).toEqual(["/a.png:shown", "/c.png:incoming"]);
  load("/c.png");
  act(() => vi.advanceTimersByTime(700));
  expect(layers()).toEqual(["/c.png:shown"]);
});

it("goes A → B → A without reloading A, also when B had already started fading in", () => {
  const { rerender } = shown("/a.png");
  const a = document.querySelector('img[src="/a.png"]');
  rerender(<CrossfadeImage src="/b.png" alt="" />);
  rerender(<CrossfadeImage src="/a.png" alt="" />);
  expect(layers()).toEqual(["/a.png:shown"]);
  expect(document.querySelector('img[src="/a.png"]')).toBe(a);

  // A browser fires load once per element: A, already decoded, must come back without another load event.
  Object.defineProperties(a, { complete: { value: true }, naturalWidth: { value: 10 } });
  rerender(<CrossfadeImage src="/b.png" alt="" />);
  load("/b.png");
  rerender(<CrossfadeImage src="/a.png" alt="" />);
  expect(layers()).toEqual(["/b.png:shown", "/a.png:incoming"]);
  expect(document.querySelector('img[src="/a.png"]')).toBe(a);
  expect(a).toHaveClass("opacity-100");
  act(() => vi.advanceTimersByTime(700));
  expect(layers()).toEqual(["/a.png:shown"]);
});

it("waits for a slow picture without a blank frame", () => {
  const { rerender } = shown("/a.png");
  rerender(<CrossfadeImage src="/slow.png" alt="" />);
  act(() => vi.advanceTimersByTime(10_000));
  expect(layers()).toEqual(["/a.png:shown", "/slow.png:incoming"]);
});

it("clears at once on a failed picture or none, never leaving the older one up", () => {
  const { rerender } = shown("/a.png");
  rerender(<CrossfadeImage src="/broken.png" alt="" />);
  fail("/broken.png");
  expect(layers()).toEqual([]);

  rerender(<CrossfadeImage src="/b.png" alt="" />);
  load("/b.png");
  act(() => vi.advanceTimersByTime(700));
  rerender(<CrossfadeImage src={undefined} alt="" />);
  expect(layers()).toEqual([]);
});

it("swaps on load without a fade under reduced motion", () => {
  reduced();
  const { rerender } = render(<CrossfadeImage src="/a.png" alt="" />);
  load("/a.png");
  expect(layers()).toEqual(["/a.png:shown"]);
  rerender(<CrossfadeImage src="/b.png" alt="" />);
  load("/b.png");
  expect(layers()).toEqual(["/b.png:shown"]);
});

it("leaves no timer behind after unmounting mid-fade", () => {
  const { rerender, unmount } = shown("/a.png");
  rerender(<CrossfadeImage src="/b.png" alt="" />);
  load("/b.png");
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});
