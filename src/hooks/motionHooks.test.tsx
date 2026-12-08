import { useRef } from "react";
import { render, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useArrivals } from "./useArrivals";
import { useFlip } from "./useFlip";

afterEach(() => vi.restoreAllMocks());

it("marks only what was added, never the first list or a swapped one", () => {
  const { result, rerender } = renderHook(({ keys }) => useArrivals(keys), { initialProps: { keys: ["a", "b"] } });
  expect([...result.current]).toEqual([]);
  rerender({ keys: ["a", "b", "c"] });
  expect([...result.current]).toEqual(["c"]);
  rerender({ keys: ["a", "b", "c"] });
  expect([...result.current]).toEqual([]);
  rerender({ keys: ["x", "y"] });
  expect([...result.current]).toEqual([]);
});

function List({ order }: { order: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useFlip(ref, order.join(" "));
  return <div ref={ref}>{order.map((id) => <div key={id} data-flip-id={id} />)}</div>;
}

it("slides rows only when the order changes, and not under reduced motion", () => {
  // jsdom has no layout or Web Animations; place each row by its index and count the slides.
  const animate = vi.fn();
  Object.assign(HTMLElement.prototype, { animate, getAnimations: () => [] });
  vi.spyOn(HTMLElement.prototype, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const index = this.parentElement ? [...this.parentElement.children].indexOf(this) : 0;
    return { top: this.dataset.flipId ? index * 40 : 0 } as DOMRect;
  });

  const { rerender } = render(<List order={["a", "b"]} />);
  rerender(<List order={["a", "b"]} />);
  expect(animate).not.toHaveBeenCalled();

  rerender(<List order={["b", "a"]} />);
  expect(animate).toHaveBeenCalledTimes(2);

  vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({ matches: query.includes("reduce") }) as MediaQueryList);
  rerender(<List order={["a", "b"]} />);
  expect(animate).toHaveBeenCalledTimes(2);
  Reflect.deleteProperty(HTMLElement.prototype, "animate");
  Reflect.deleteProperty(HTMLElement.prototype, "getAnimations");
});
