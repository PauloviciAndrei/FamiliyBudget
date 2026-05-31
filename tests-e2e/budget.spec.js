const { test, expect } = require("@playwright/test");

test("add member, category, transaction and view settlement", async ({ page }) => {
  const stamp = Date.now();
  const memberName = `E2E Member ${stamp}`;

  await page.goto("/members");
  await page.getByRole("button", { name: "Add member" }).click();
  await page.getByLabel("Name").fill(memberName);
  await page.getByLabel("Monthly contribution").fill("1000");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(memberName)).toBeVisible();

  await page.goto("/categories");
  await page.getByRole("button", { name: "Add category" }).click();
  await page.getByLabel("Name").fill(`Salary ${stamp}`);
  await page.getByLabel("Type").click();
  await page.getByRole("option", { name: "INCOME" }).click();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(`Salary ${stamp}`)).toBeVisible();

  await page.goto("/transactions");
  await page.getByRole("button", { name: "Add transaction" }).click();
  await page.getByLabel("Member").click();
  await page.getByRole("option", { name: memberName }).click();
  await page.getByLabel("Category").click();
  await page.getByRole("option", { name: `Salary ${stamp} (INCOME)` }).click();
  await page.getByLabel("Amount").fill("500");
  await page.getByLabel("Date").fill("2026-01-15");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(memberName).first()).toBeVisible();

  await page.goto("/settlement");
  await page.getByLabel("Member").click();
  await page.getByRole("option", { name: memberName }).click();
  await page.getByLabel("Month").fill("1");
  await page.getByLabel("Year").fill("2026");
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.getByText("Income", { exact: true }).first()).toBeVisible();
});
