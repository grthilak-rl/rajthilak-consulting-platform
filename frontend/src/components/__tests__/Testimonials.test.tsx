import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Testimonials from "../Testimonials";
import type { Testimonial } from "../../types";

const item = (n: number, extra: Partial<Testimonial> = {}): Testimonial => ({
  id: String(n), name: `Jane ${n} Doe`, role: "CTO", company: "Acme", photo: null,
  testimonial_text: "Great work", project: null, created_at: "2026-12-28T00:00:00Z", ...extra,
});
const show = (items: Testimonial[], showProject = true) =>
  render(<MemoryRouter><Testimonials items={items} showProject={showProject} /></MemoryRouter>);

describe("Testimonials", () => {
  it("shows initials and a link to the project", () => {
    show([item(1, { project: { title: "Demo", slug: "demo" } }), item(2)]);
    expect(screen.getAllByText("JD")).toHaveLength(2);
    expect(screen.getByRole("link", { name: "Project: Demo" })).toHaveAttribute("href", "/portfolio/demo");
  });

  it("links to the live site in a new tab when the project has one", () => {
    show([item(1, { project: { title: "Demo", slug: "demo", live_url: "https://demo.example.com" } })]);
    const link = screen.getByRole("link", { name: /^Project: Demo/ });
    expect(link).toHaveAttribute("href", "https://demo.example.com");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("only shows arrows when there are more than six", () => {
    const { unmount } = show([1, 2, 3, 4, 5, 6].map((n) => item(n)));
    expect(screen.queryByRole("button")).toBeNull();
    unmount();
    show([1, 2, 3, 4, 5, 6, 7].map((n) => item(n)));
    expect(screen.getByRole("button", { name: "Next testimonials" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous testimonials" })).toBeDisabled();
  });

  it("lets long testimonials be expanded", async () => {
    show([item(1, { testimonial_text: "word ".repeat(80) })]);
    await userEvent.click(screen.getByRole("button", { name: "Read more" }));
    expect(screen.getByRole("button", { name: "Show less" })).toBeInTheDocument();
  });
});
