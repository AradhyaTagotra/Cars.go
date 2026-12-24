import { test, expect } from "@playwright/test";

const pixel = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

const baseCar = {
  id: 3,
  make: "Audi",
  model: "A3",
  first_registration_year: 2017,
  price: 550000,
  mileage: 10000,
  fuel_type: "Electric",
  gearbox_type: "Automatic",
  no_of_doors: 2,
  no_of_seats: 2,
  summary: "2017 Audi A3 - low mileage, one owner",
};

async function mockApi(page, getImages) {
  // Block every API call first; the later, more specific routes take precedence.
  await page.route("**/api/v1/**", (route) => route.abort());
  await page.route("**/api/v1/vehicles", (route) =>
    route.fulfill({ json: [{ ...baseCar, images: getImages() }] })
  );
}

async function signInAs(page, role) {
  await page.addInitScript((r) => {
    localStorage.setItem("role", r);
    localStorage.setItem("token", "test-token");
  }, role);
}

test("a visitor sees the car details and no admin controls", async ({ page }) => {
  const images = [{ id: 1, imagepath: pixel }, { id: 2, imagepath: pixel }];
  await mockApi(page, () => images);

  await page.goto("/car/3");

  await expect(page.getByRole("heading", { name: "Audi A3 (2017)" })).toBeVisible();
  await expect(page.getByText("£550,000")).toBeVisible();
  await expect(page.locator('input[type="file"]')).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Delete this image" })).toHaveCount(0);
});

test("an admin sees the upload input and the delete button", async ({ page }) => {
  const images = [{ id: 1, imagepath: pixel }, { id: 2, imagepath: pixel }];
  await signInAs(page, "admin");
  await mockApi(page, () => images);

  await page.goto("/car/3");

  await expect(page.locator('input[type="file"]')).toBeVisible();
  await expect(page.getByRole("button", { name: "Delete this image" })).toBeVisible();
});

test("an admin can delete an image", async ({ page }) => {
  let images = [{ id: 1, imagepath: pixel }, { id: 2, imagepath: pixel }];
  await signInAs(page, "admin");
  await mockApi(page, () => images);
  await page.route("**/api/v1/vehicles/3/image/1", (route) => {
    images = images.filter((image) => image.id !== 1);
    return route.fulfill({ json: { message: "Image deleted successfully" } });
  });
  page.on("dialog", (dialog) => dialog.accept());

  await page.goto("/car/3");
  await expect(page.locator(".thumb")).toHaveCount(2);

  const deleteRequest = page.waitForRequest(
    (request) => request.method() === "DELETE" && request.url().endsWith("/api/v1/vehicles/3/image/1")
  );
  await page.getByRole("button", { name: "Delete this image" }).click();

  expect((await deleteRequest).headers()["authorization"]).toBe("Bearer test-token");
  await expect(page.locator(".thumb")).toHaveCount(1);
});