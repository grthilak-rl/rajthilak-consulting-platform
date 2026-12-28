import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import TechTags from "../TechTags";

describe("TechTags", () => {
  it("expands and collapses a description, one at a time", () => {
    render(<TechTags technologies={[
      { name: "Redis", category: "Tools", description: "Caches sessions" },
      { name: "React", category: "Framework", description: "Renders the UI" },
    ]} />);
    const redis = screen.getByRole("button", { name: "Redis" });
    expect(redis).toHaveAttribute("title", "Caches sessions");
    expect(screen.queryByText("Caches sessions")).toBeNull();

    fireEvent.click(redis);
    expect(screen.getByText("Caches sessions")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "React" }));
    expect(screen.queryByText("Caches sessions")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "React" }));
    expect(screen.queryByText("Renders the UI")).toBeNull();
  });

  it("leaves tags without a description plain", () => {
    render(<TechTags technologies={[
      { name: "Go", category: "Language" },
      { name: "Docker", category: "Tools", description: null },
    ]} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("Go")).not.toHaveAttribute("title");
  });
});
