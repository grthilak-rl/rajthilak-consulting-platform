import { describe, expect, it } from "vitest";
import { fireEvent, render } from "@testing-library/react";
import CardMedia from "../CardMedia";
import type { CaseStudy } from "../../types";

function show(fields: Partial<CaseStudy>) {
  const { container } = render(<CardMedia project={fields as CaseStudy} />);
  return container;
}
const gallery = [
  { url: "/uploads/first.png", caption: "", type: "screenshot" as const },
  { url: "/uploads/second.png", caption: "", type: "screenshot" as const },
];

describe("CardMedia", () => {
  it("prefers the logo over gallery images", () => {
    const el = show({ logo_url: "/uploads/logo.svg", gallery });
    expect(el.querySelector(".card-media-logo img")).toHaveAttribute("src", "/uploads/logo.svg");
    expect(el.querySelectorAll("img")).toHaveLength(1);
  });

  it("uses the first gallery image when there is no logo", () => {
    const el = show({ logo_url: null, gallery });
    expect(el.querySelector(".card-media-cover img")).toHaveAttribute("src", "/uploads/first.png");
  });

  it("renders nothing without a logo or gallery images", () => {
    expect(show({})).toBeEmptyDOMElement();
    expect(show({ gallery: [] })).toBeEmptyDOMElement();
  });

  it("moves on when an image fails to load", () => {
    const el = show({ logo_url: "/uploads/gone.svg", gallery: gallery.slice(0, 1) });
    fireEvent.error(el.querySelector("img")!);
    expect(el.querySelector(".card-media-cover img")).toHaveAttribute("src", "/uploads/first.png");
    fireEvent.error(el.querySelector("img")!);
    expect(el).toBeEmptyDOMElement();
  });
});
