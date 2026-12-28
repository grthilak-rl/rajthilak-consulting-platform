import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import PortfolioPage from "../PortfolioPage";
import { fetchCaseStudies, fetchSiteContent } from "../../api/client";
import type { CaseStudy } from "../../types";

vi.mock("../../api/client");
vi.mock("../../components/Layout", () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

function project(slug: string, featured: boolean) {
  return {
    id: slug, slug, title: slug, role: "Engineer", description: "", industry: "SaaS",
    technologies: [], featured, visual: { color: "primary", icon: "code" },
    display_order: 0, is_active: true,
  } as unknown as CaseStudy;
}

describe("PortfolioPage", () => {
  beforeEach(() => {
    // Left in place afterwards: page effects can still run during cleanup.
    vi.stubGlobal("IntersectionObserver", class {
      observe() {}
      unobserve() {}
      disconnect() {}
    });
    vi.mocked(fetchSiteContent).mockResolvedValue([]);
  });

  it("lists every project that is not in the featured section, even if marked featured", async () => {
    vi.mocked(fetchCaseStudies).mockResolvedValue([
      project("Newest", true), project("Older", true), project("Plain", false),
    ]);
    const { container } = render(<MemoryRouter><PortfolioPage /></MemoryRouter>);

    await screen.findByText("Newest");
    const titles = (selector: string) =>
      Array.from(container.querySelectorAll(selector), (el) => el.textContent);
    expect(titles(".featured-title")).toEqual(["Newest"]);
    expect(titles(".project-card-title")).toEqual(["Older", "Plain"]);
  });
});
