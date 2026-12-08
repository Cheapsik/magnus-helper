import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, it } from "vitest";
import { writeJson } from "@/lib/storage";
import RandomTablesPage from "./RandomTablesPage";

// The highlighted result above the history: its roll is the one set large.
const reveal = () => document.querySelector("span.text-2xl")!.closest("div")!.parentElement!;

it("brings in a roll made here, but not the stored one shown on opening", () => {
  writeJson("rpg_random_tables", [{ id: "t", name: "Pogoda", folder: "", dice: "", text: "Wynik" }]);
  writeJson("rpg_random_tables_history", [{ id: "old", tableName: "Pogoda", roll: 1, text: "Wynik", nested: [], at: 1 }]);
  render(<MemoryRouter><RandomTablesPage /></MemoryRouter>);
  expect(reveal()).not.toHaveClass("motion-reveal");
  fireEvent.click(screen.getByRole("button", { name: "Losuj (1k1)" }));
  expect(reveal()).toHaveClass("motion-reveal");
});
