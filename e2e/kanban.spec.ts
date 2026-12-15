import { expect, test } from "@playwright/test";

test.describe("Meridian email access", () => {
  test("asks visitors to verify email before opening the shared board", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { name: "View the project" })).toBeVisible();
    await expect(page.getByLabel("Email address")).toBeVisible();
    await expect(page.locator('[data-testid^="column-"]')).toHaveCount(0);
  });

  test("sends a magic link and confirms the next step", async ({ page }) => {
    let requestEmail = "";
    await page.route("**/auth/v1/otp**", async (route) => {
      requestEmail = route.request().postDataJSON().email;
      await route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
    });

    await page.goto("/");
    await page.getByLabel("Email address").fill("viewer@example.com");
    await page.getByRole("button", { name: "Continue with email" }).click();

    await expect(page.getByRole("status")).toContainText("Check your email");
    expect(requestEmail).toBe("viewer@example.com");
  });

  test("explains when Supabase refuses an email because its send limit was reached", async ({ page }) => {
    await page.route("**/auth/v1/otp**", async (route) => {
      await route.fulfill({
        status: 429,
        contentType: "application/json",
        body: JSON.stringify({ code: "over_email_send_rate_limit", message: "email rate limit exceeded" }),
      });
    });

    await page.goto("/");
    await page.getByLabel("Email address").fill("viewer@example.com");
    await page.getByRole("button", { name: "Continue with email" }).click();

    await expect(page.getByText(/Email limit exceeded: Supabase’s hourly sending quota/)).toBeVisible();
  });

  test("stops sending after seven sign-in requests for the same email in an hour", async ({ page }) => {
    let requestCount = 0;
    await page.route("**/auth/v1/otp**", async (route) => {
      requestCount += 1;
      await route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
    });

    await page.goto("/");
    await page.getByLabel("Email address").fill("limited@example.com");
    const continueButton = page.getByRole("button", { name: "Continue with email" });
    for (let attempt = 0; attempt < 7; attempt += 1) {
      await continueButton.click();
      await expect(page.getByRole("status")).toBeVisible();
    }
    await continueButton.click();

    await expect(page.getByText(/Email limit exceeded\. This browser has used all 7 sign-in requests/)).toBeVisible();
    expect(requestCount).toBe(7);
  });

  test("shows a clear message when a sign-in link cannot be verified", async ({ page }) => {
    await page.goto("/?auth=error&reason=flow_state_expired");

    await expect(page.getByRole("heading", { name: "View the project" })).toBeVisible();
    await expect(page.getByText("This sign-in link has expired. Request a new one.")).toBeVisible();
  });
});
