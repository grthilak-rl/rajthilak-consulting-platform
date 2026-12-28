import { beforeEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import AdminLayout from "../AdminLayout";
import { setRole } from "../../api/client";

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<AdminLayout />}>
          <Route path="*" element={<p>Page content</p>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

const tabs = () => screen.getAllByRole("link").slice(1).map((a) => [a.textContent, a.getAttribute("href")]);

describe("AdminLayout", () => {
  beforeEach(() => setRole("admin"));

  it("shows the home logo, every tab and the page for admins", () => {
    renderAt("/admin/dashboard");
    expect(screen.getByRole("link", { name: /Rajthilak Consulting/ })).toHaveAttribute("href", "/");
    expect(tabs()).toEqual([
      ["Dashboard", "/admin/dashboard"],
      ["Manage Portfolio", "/admin/portfolio"],
      ["Manage Site", "/admin/site"],
      ["Manage Testimonials", "/admin/testimonials"],
      ["Manage Users", "/admin/users"],
    ]);
    expect(screen.getByText("Page content")).toBeInTheDocument();
  });

  it("only shows editors the tabs they can open", () => {
    setRole("editor");
    renderAt("/admin/portfolio");
    expect(tabs().map(([label]) => label)).toEqual(["Manage Portfolio", "Manage Site"]);
  });

  it.each([
    ["/admin/dashboard", "Dashboard"],
    ["/admin/requirements/1", "Dashboard"],
    ["/admin/portfolio/new", "Manage Portfolio"],
    ["/admin/site", "Manage Site"],
    ["/admin/testimonials", "Manage Testimonials"],
    ["/admin/users", "Manage Users"],
  ])("highlights the right tab at %s", (path, label) => {
    renderAt(path);
    const active = screen.getAllByRole("link").filter((a) => a.getAttribute("aria-current") === "page");
    expect(active.map((a) => a.textContent)).toEqual([label]);
  });

  it("toggles the theme and remembers the choice", async () => {
    renderAt("/admin/dashboard");
    await userEvent.click(screen.getByRole("button", { name: "Switch to dark mode" }));
    expect(document.documentElement).toHaveClass("dark");
    expect(localStorage.getItem("theme")).toBe("dark");
    await userEvent.click(screen.getByRole("button", { name: "Switch to light mode" }));
    expect(document.documentElement).not.toHaveClass("dark");
    expect(localStorage.getItem("theme")).toBe("light");
  });
});
