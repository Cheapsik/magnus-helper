import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MarkdownView } from "@/components/editor/MarkdownView";

const openDrawer = vi.fn();
vi.mock("@/context/DrawerContext", () => ({ useDrawer: () => ({ openDrawer }) }));

describe("MarkdownView", () => {
  it("renders formatting, lists and task lists as elements", () => {
    const { container } = render(<MarkdownView markdown={"## Tytuł\n\n**gruby** i *kursywa*\nnowa linia\n\n- jeden\n- dwa\n\n- [x] zrobione\n- [ ] nie"} />);
    expect(container.querySelector("h2")?.textContent).toBe("Tytuł");
    expect(container.querySelector("strong")?.textContent).toBe("gruby");
    expect(container.querySelector("em")?.textContent).toBe("kursywa");
    expect(container.querySelector("p br")).not.toBeNull();
    expect(container.querySelectorAll("ul:not([data-type]) > li")).toHaveLength(2);
    const tasks = container.querySelectorAll('ul[data-type="taskList"] > li');
    expect(tasks).toHaveLength(2);
    expect(tasks[0].getAttribute("data-checked")).toBe("true");
    expect((tasks[0].querySelector("input") as HTMLInputElement).disabled).toBe(true);
  });

  it("keeps raw HTML and unsafe links as text", () => {
    const { container } = render(<MarkdownView markdown={'<img src=x onerror="alert(1)"> a <b>b</b> [zły](javascript:alert(1)) [dobry](https://example.com) & &amp;'} />);
    expect(container.querySelector("img, b")).toBeNull();
    expect(container.textContent).toContain('<img src=x onerror="alert(1)">');
    const links = container.querySelectorAll("a");
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute("href")).toBe("https://example.com");
    expect(links[0].getAttribute("rel")).toBe("noopener noreferrer");
    expect(container.textContent).toContain("zły");
    expect(container.textContent).toContain("& &amp;");
  });

  it("turns mentions into drawer links, or plain names for players", () => {
    render(<MarkdownView markdown={"Spotkaj @[npc:n1:Jana] w **@[quest:q1:Młynie]**"} />);
    fireEvent.click(screen.getByRole("button", { name: "@Jana" }));
    expect(openDrawer).toHaveBeenCalledWith("npc", "n1", "Jana");
    expect(screen.getByRole("button", { name: "@Młynie" }).closest("strong")).not.toBeNull();

    const { container } = render(<MarkdownView markdown="Spotkaj @[npc:n1:Jana]" mentions="label" />);
    expect(container.querySelector("button")).toBeNull();
    expect(container.textContent).toBe("Spotkaj Jana");
  });
});
