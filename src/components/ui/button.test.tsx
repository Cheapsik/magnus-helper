import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { Button } from "./button";

it("keeps the existing contents and disables the native action while loading", () => {
  const onClick = vi.fn();
  const view = render(<Button loading onClick={onClick}><span>Zapisz</span></Button>);
  const button = screen.getByRole("button", { name: "Zapisz" });
  expect(button).toHaveAttribute("aria-busy", "true");
  expect(button).toBeDisabled();
  fireEvent.click(button);
  expect(onClick).not.toHaveBeenCalled();
  view.rerender(<Button onClick={onClick}><span>Zapisz</span></Button>);
  fireEvent.click(button);
  expect(onClick).toHaveBeenCalledTimes(1);
});

it("blocks a slotted link's activation while loading", () => {
  const onClick = vi.fn();
  render(<Button asChild loading><a href="#link" onClick={onClick}>Otwórz</a></Button>);
  const link = screen.getByRole("link", { name: "Otwórz" });
  expect(link).toHaveAttribute("aria-disabled", "true");
  expect(link).toHaveAttribute("tabindex", "-1");
  expect(fireEvent.click(link)).toBe(false);
  expect(onClick).not.toHaveBeenCalled();
});
