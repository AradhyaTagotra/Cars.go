import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ImageGallery from "./ImageGallery";



const images = [
  { id: 1, imagepath: "https://example.com/one.jpg" },
  { id: 2, imagepath: "https://example.com/two.jpg" },
];

describe("ImageGallery", () => {
    beforeEach(() => {
    localStorage.setItem("token", "test-token");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("shows a placeholder when there are no images", () => {
    render(<ImageGallery images={[]} />);
    expect(screen.getByAltText("No image available")).toBeInTheDocument();
  });

  it("shows the first image as the main image", () => {
    render(<ImageGallery images={images} />);
    expect(screen.getByAltText("car")).toHaveAttribute("src", images[0].imagepath);
  });

  it("switches the main image when a thumbnail is clicked", async () => {
    const user = userEvent.setup();
    const { container } = render(<ImageGallery images={images} />);
    await user.click(container.querySelectorAll(".thumb")[1]);
    expect(screen.getByAltText("car")).toHaveAttribute("src", images[1].imagepath);
  });

  it("hides the delete button from non-admins", () => {
    render(<ImageGallery images={images} isAdmin={false} />);
    expect(screen.queryByRole("button", { name: "Delete this image" })).not.toBeInTheDocument();
  });

  it("shows the delete button to admins", () => {
    render(<ImageGallery images={images} isAdmin={true} />);
    expect(screen.getByRole("button", { name: "Delete this image" })).toBeInTheDocument();
  });

    it("deletes the selected image after confirmation and asks the page to reload", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ message: "Image deleted successfully" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<ImageGallery images={images} vehicleId={3} isAdmin={true} onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: "Delete this image" }));

    await waitFor(() => expect(onChange).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/vehicles/3/image/1",
      expect.objectContaining({
        method: "DELETE",
        headers: expect.objectContaining({ Authorization: "Bearer test-token" }),
      })
    );
  });

  it("sends no request when the admin cancels the confirmation", async () => {
    const user = userEvent.setup();
    vi.spyOn(window, "confirm").mockReturnValue(false);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    render(<ImageGallery images={images} vehicleId={3} isAdmin={true} onChange={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Delete this image" }));

    expect(fetchMock).not.toHaveBeenCalled();
  });
});