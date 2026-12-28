import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import TestimonialSubmit from "../TestimonialSubmit";
import { ApiError, checkTestimonialInvite, submitTestimonial } from "../../api/client";

vi.mock("../../api/client", async (original) => ({
  ...(await original<typeof import("../../api/client")>()),
  checkTestimonialInvite: vi.fn(),
  submitTestimonial: vi.fn(),
}));

const open = () => render(
  <MemoryRouter initialEntries={["/testimonial/submit/abc"]}>
    <Routes><Route path="/testimonial/submit/:token" element={<TestimonialSubmit />} /></Routes>
  </MemoryRouter>
);

describe("TestimonialSubmit", () => {
  beforeEach(() => {
    vi.mocked(checkTestimonialInvite).mockReset().mockResolvedValue();
    vi.mocked(submitTestimonial).mockReset().mockResolvedValue();
  });

  it.each([
    [404, "Invalid link"],
    [409, "Link already used"],
    [500, "Something went wrong"],
  ])("shows an error instead of the form for status %i", async (status, title) => {
    vi.mocked(checkTestimonialInvite).mockRejectedValue(new ApiError("x", status));
    open();
    expect(await screen.findByRole("heading", { name: title })).toBeInTheDocument();
    expect(screen.queryByLabelText("Name")).toBeNull();
  });

  it("sends the form and thanks the client", async () => {
    open();
    await userEvent.type(await screen.findByLabelText("Name"), "Jane Doe");
    await userEvent.type(screen.getByLabelText("Role"), "CTO");
    await userEvent.type(screen.getByLabelText("Company"), "Acme");
    await userEvent.type(screen.getByLabelText("Testimonial"), "Great work");
    await userEvent.click(screen.getByRole("button", { name: "Submit Testimonial" }));

    expect(await screen.findByText("Thank you! Your testimonial will be reviewed shortly.")).toBeInTheDocument();
    const [token, data] = vi.mocked(submitTestimonial).mock.calls[0]!;
    expect(token).toBe("abc");
    expect(Object.fromEntries(data)).toMatchObject({ name: "Jane Doe", role: "CTO", company: "Acme", testimonial_text: "Great work" });
  });

  it("keeps the form and shows the reason when sending fails", async () => {
    vi.mocked(submitTestimonial).mockRejectedValue(new ApiError("Enter a linkedin.com profile link", 400));
    open();
    await userEvent.type(await screen.findByLabelText("Name"), "Jane");
    await userEvent.type(screen.getByLabelText("Role"), "CTO");
    await userEvent.type(screen.getByLabelText("Company"), "Acme");
    await userEvent.type(screen.getByLabelText("Testimonial"), "Great");
    await userEvent.click(screen.getByRole("button", { name: "Submit Testimonial" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("linkedin.com");
    expect(screen.getByLabelText("Name")).toHaveValue("Jane");
  });
});
