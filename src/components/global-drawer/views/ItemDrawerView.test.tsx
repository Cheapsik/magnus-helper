import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { readJson, writeJson } from "@/lib/storage";
import { ItemDrawerView } from "./ItemDrawerView";

const item = { id: "i", name: "Lina", type: "Sprzęt", rankName: "Zwykły", description: "", value: 0 };
const stored = () => readJson<(typeof item)[]>("rpg_items_db", [])[0];

afterEach(() => vi.useRealTimers());

it("saves every field edited in a burst, not only the last one", () => {
  vi.useFakeTimers();
  writeJson("rpg_items_db", [item]);
  render(<ItemDrawerView id="i" />);
  fireEvent.change(screen.getByPlaceholderText("Nazwa"), { target: { value: "Lina z hakiem" } });
  fireEvent.change(screen.getByPlaceholderText("Typ"), { target: { value: "Narzędzie" } });
  act(() => vi.advanceTimersByTime(600));
  expect(stored()).toMatchObject({ name: "Lina z hakiem", type: "Narzędzie" });
});

it("saves an edit still waiting when the drawer closes", () => {
  vi.useFakeTimers();
  writeJson("rpg_items_db", [item]);
  const { unmount } = render(<ItemDrawerView id="i" />);
  fireEvent.change(screen.getByPlaceholderText("Nazwa"), { target: { value: "Lina z hakiem" } });
  unmount();
  expect(stored().name).toBe("Lina z hakiem");
});
