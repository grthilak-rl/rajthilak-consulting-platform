import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import AdminLayout from "../AdminLayout";
import Navbar from "../Navbar";
import { getRole, getToken, setRole, setToken } from "../../api/client";

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<><Navbar /><p>Home page</p></>} />
        <Route path="/about" element={<Navbar />} />
        <Route element={<AdminLayout />}>
          <Route path="/admin/*" element={<p>Admin page</p>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

function logIn() {
  setToken("token");
  setRole("admin");
}

describe("Logout button", () => {
  it.each(["/", "/about", "/admin/dashboard"])("logs out from %s and goes home", async (path) => {
    logIn();
    renderAt(path);
    expect(screen.queryByRole("link", { name: "Sign In" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Register" })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Logout" }));

    expect(getToken()).toBeNull();
    expect(getRole()).toBeNull();
    expect(screen.getByText("Home page")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Logout" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign In" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Register" })).toBeInTheDocument();
  });

  it("is in the mobile menu when logged in", async () => {
    logIn();
    renderAt("/about");
    await userEvent.click(screen.getByRole("button", { name: "Toggle menu" }));
    const menu = document.querySelector<HTMLElement>(".mobile-menu")!;
    expect(within(menu).getByRole("button", { name: "Logout" })).toBeInTheDocument();
  });

  it("is hidden for logged-out visitors", () => {
    renderAt("/about");
    expect(screen.queryByRole("button", { name: "Logout" })).not.toBeInTheDocument();
  });
});
