// Fresh profile, real controls. Hold each choice long enough to read it.
export default async function capture(page, save) {
  const row = (id) => page.locator('[data-f="' + id + '"]').last();
  await page.waitForFunction(
    () =>
      document.body.innerText.includes("Hit the breaker") &&
      !document.querySelector(".boot:not(.gone)"),
    null,
    { timeout: 120000 },
  );
  await page.keyboard.press("Enter");
  for (const [id, shot] of [
    ["gym", "menu"],
    ["court", "gym"],
    ["where", "before"],
    ["go", "after"],
  ]) {
    const target = id === "where" ? row(id).locator(".m-opt-v b") : row(id);
    await target.hover();
    await page.waitForTimeout(id === "go" ? 3800 : 1800);
    if (id === "where")
      await target.filter({ hasText: /The Underline/i }).waitFor();
    if (id === "go")
      await row("where")
        .filter({ hasText: /Nine Clouds/i })
        .waitFor();
    await save(shot);
    await target.click();
  }
  const skip = page.locator(".in-skip");
  await skip.waitFor({ timeout: 120000 });
  await page.keyboard.press("j", { delay: 180 });
  await skip.waitFor({ state: "hidden", timeout: 120000 });
  await page.waitForTimeout(2300);
  await save("live");
}
