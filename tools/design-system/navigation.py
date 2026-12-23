"""Offline interactions, focus restoration and accessible tree smoke tests."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path("docs/design-system").resolve()


def inspect(page):
    def open_page(path):
        page.goto((ROOT / (path + ".html")).as_uri())
        expect(page.locator("h1")).to_have_count(1)

    page.set_viewport_size({"width": 360, "height": 800})
    open_page("index")
    page.keyboard.press("Tab")
    expect(page.locator("body > .skip-link")).to_be_focused()
    page.locator(".ds-browse").click()
    search = page.locator(".ds-find input")
    expect(search).to_be_focused()
    search.fill("scoreboard")
    result = page.locator("#directory li:visible a")
    expect(result).to_have_count(1)
    page.keyboard.press("Escape")
    expect(page.locator(".ds-browse")).to_be_focused()
    page.locator(".ds-browse").click()
    result.click()
    expect(page.locator("h1")).to_have_text("Scoreboard")
    page.wait_for_load_state()
    page.keyboard.press("t")
    expect(page.locator("html")).to_have_attribute("data-theme", "dark")
    labels = page.locator("#states .ds-themes .kit-score .play-board__team span")
    assert labels.count() >= 4
    for themed in labels.all():
        assert themed.evaluate("""el => {
            const sample = document.createElement('span')
            sample.style.color = 'var(--chalk)'
            el.append(sample)
            const correct = getComputedStyle(el).color === getComputedStyle(sample).color
            sample.remove()
            return correct
        }""")

    open_page("patterns/dialogs")
    button = page.locator("[data-kit-open]")
    button.click()
    page.wait_for_selector("dialog:modal")
    assert "dialog" in page.locator("dialog:modal").aria_snapshot()
    for _ in range(5):
        page.keyboard.press("Tab")
        assert page.evaluate("!!document.activeElement.closest('dialog:modal')")
    page.keyboard.press("Escape")
    expect(button).to_be_focused()

    open_page("patterns/forms")
    form = page.locator("#join-example")
    assert 'Room code' in form.aria_snapshot()
    field = form.locator("input")
    field.fill("CD")
    field.press("Enter")
    expect(form.locator(".alert")).to_be_focused()
    expect(field).to_have_attribute("aria-invalid", "true")
    field.fill("CD34")
    field.press("Enter")
    expect(form.locator("output")).to_have_text("Code format accepted.")

    open_page("patterns/tables")
    assert "columnheader" in page.locator("#structure table").aria_snapshot()
    page.locator("[data-rl-sort]").click()
    expect(page.locator("[aria-sort]")).to_have_attribute("aria-sort", "ascending")

    open_page("patterns/notifications")
    show = page.locator("#message-example > button")
    show.click()
    page.locator("#message-example .close").click()
    expect(show).to_be_focused()

    page.set_viewport_size({"width": 1280, "height": 800})
    page.emulate_media(color_scheme="dark", reduced_motion="reduce")
    open_page("foundations/color")
    assert page.locator("[data-pass=false]").count() == 0
    assert page.locator("[data-pass=true]").count() > 100
    page.locator(".ds-theme-toggle").click()
    expect(page.locator("html")).to_have_attribute("data-theme", "light")
    assert page.locator("[data-pass=false]").count() == 0

    page.emulate_media(forced_colors="active")
    for width in (640, 320):
        page.set_viewport_size({"width": width, "height": 800})
        for path in ["index", "components/button", "components/dialog",
                     "components/table", "components/scoreboard", "foundations/color"]:
            open_page(path)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (path, width)


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        inspect(page)
        assert not errors, errors
        browser.close()
        print("Search, themes, focus, dialog, form, table, toast and reflow checks passed.")
