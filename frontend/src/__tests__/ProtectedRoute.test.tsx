import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import ProtectedRoute from "../ProtectedRoute";

function renderWithRouter(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute>
              <div>Dashboard Content</div>
            </ProtectedRoute>
          }
        />
        <Route path="/admin/login" element={<div>Login Page</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("ProtectedRoute", () => {
  it("redirects to /admin/login when no token", () => {
    renderWithRouter("/admin/dashboard");
    expect(screen.getByText("Login Page")).toBeInTheDocument();
    expect(screen.queryByText("Dashboard Content")).not.toBeInTheDocument();
  });

  it("renders children when token is present", () => {
    sessionStorage.setItem("auth_token", "valid-token");
    renderWithRouter("/admin/dashboard");
    expect(screen.getByText("Dashboard Content")).toBeInTheDocument();
    expect(screen.queryByText("Login Page")).not.toBeInTheDocument();
  });

  it("sends editors to Manage Portfolio from admin-only pages", () => {
    sessionStorage.setItem("auth_token", "valid-token");
    sessionStorage.setItem("user_role", "editor");
    render(
      <MemoryRouter initialEntries={["/admin/dashboard"]}>
        <Routes>
          <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={["admin"]}><div>Dashboard Content</div></ProtectedRoute>} />
          <Route path="/admin/portfolio" element={<ProtectedRoute allowedRoles={["admin", "editor"]}><div>Portfolio Content</div></ProtectedRoute>} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText("Portfolio Content")).toBeInTheDocument();
  });
});
