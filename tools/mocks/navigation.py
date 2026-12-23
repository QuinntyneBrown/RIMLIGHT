"""Exercise the static gallery, game navigation, focus and stacked messages."""
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


ROOT = Path("docs/mocks").resolve()
SCREENS = json.loads((ROOT / "manifest.json").read_text(encoding="utf8"))["screens"]


def verify_gallery(page):
    page.goto((ROOT / "index.html").as_uri() + "?theme=light")
    expect(page.locator(".preview-card")).to_have_count(len(SCREENS))
    links = page.locator(".preview-states a").evaluate_all(
        "items => items.map(a => a.getAttribute('href'))")
    available = [f"{s['kind']}s/{s['id']}/{state}.html"
                 for s in SCREENS for state in s["states"]]
    assert sorted(links) == sorted(available)
    for width, height in [(360, 800), (768, 1024), (1280, 800)]:
        page.set_viewport_size({"width": width, "height": height})
        page.wait_for_selector(".preview-box iframe")
        assert page.evaluate("document.body.scrollWidth <= innerWidth")
    page.locator("[data-filter=dialog]").click()
    expect(page.locator(".preview-card:visible")).to_have_count(
        sum(s["kind"] == "dialog" for s in SCREENS))
    search = page.get_by_role("searchbox")
    search.fill("zz-no-results")
    expect(page.locator("#no-matches")).to_be_visible()
    page.locator("#no-matches button").click()
    search.fill("host changed")
    expect(page.locator('a[href="pages/lobby/host-changed.html"]')).to_be_visible()
    search.fill("L2-001")
    expect(page.locator("#title")).to_be_visible()
    search.fill("")
    page.locator("[data-theme-toggle]").click()
    expect(page.locator("html")).to_have_attribute("data-theme", "dark")
    page.locator("#menu .preview-link").click()
    expect(page.locator("body")).to_have_attribute("data-view", "menu")
    expect(page.locator("html")).to_have_attribute("data-theme", "dark")


def verify_navigation(page):
    key = page.keyboard.press
    key("Tab")
    expect(page.locator(".skip-link")).to_be_focused()
    assert page.evaluate("getComputedStyle(document.activeElement).outlineStyle != 'none'")
    key("ArrowDown")
    expect(page.locator(".mode-list a").nth(1)).to_be_focused()
    key("ArrowUp")
    key("Enter")
    expect(page.locator("body")).to_have_attribute("data-view", "sides")
    page.wait_for_load_state()
    key("Escape")
    expect(page.locator("body")).to_have_attribute("data-view", "menu")
    page.wait_for_load_state()
    key("m")
    expect(page.locator(".mock-bar")).to_be_hidden()
    key("t")
    expect(page.locator("html")).to_have_attribute("data-theme", "light")
    key("m")
    key("g")
    page.wait_for_url("**/index.html*#menu")
    expect(page.locator("#menu")).to_be_in_viewport()


def verify_dialog(page):
    page.goto((ROOT / "pages/settings/game.html").as_uri() + "?theme=dark&chrome=0")
    opener = page.locator('a[href$="player-name/default.html"]')
    opener.focus()
    page.keyboard.press("Enter")
    expect(page.locator("#nick")).to_be_focused()
    page.wait_for_load_state()
    expect(page.locator(".underlay[inert]")).to_have_count(1)
    expect(page.locator(".mock-bar")).to_be_hidden()
    page.keyboard.press("F6")
    expect(page.locator(".mock-bar [aria-current]")).to_be_focused()
    page.keyboard.press("F6")
    expect(page.locator("#nick")).to_be_focused()
    page.locator("[data-chrome-toggle]").click()
    page.locator("#nick").focus()
    for key in ["Tab"] * 55 + ["Shift+Tab"] * 4:
        page.keyboard.press(key)
        assert page.evaluate("!!document.activeElement.closest('[role=dialog]')")
    page.keyboard.press("Escape")
    expect(opener).to_be_focused()
    page.wait_for_load_state()
    expect(page.locator("html")).to_have_attribute("data-theme", "dark")


def verify_notifications(page):
    page.set_viewport_size({"width": 360, "height": 800})
    page.goto((ROOT / "notifications/save-notice/stacked.html").as_uri() + "?theme=dark")
    close = page.locator(".toast-region[aria-live] .close")
    expect(close).to_have_count(3)
    for _ in range(75):
        page.keyboard.press("Tab")
        assert page.evaluate("""() => {
          const el = document.activeElement
          if (!el.closest('main')) return true
          const r = el.getBoundingClientRect()
          const t = document.querySelector('.toast-region').getBoundingClientRect()
          return r.bottom <= t.top || r.top >= t.bottom || r.right <= t.left || r.left >= t.right
        }"""), "Stack obscures keyboard focus"
        if close.first.evaluate("el => document.activeElement === el"):
            break
    expect(close.first).to_be_focused()
    for remaining in (2, 1, 0):
        page.keyboard.press("Enter")
        expect(close).to_have_count(remaining)
        expect(close.first if remaining else page.locator("#main")).to_be_focused()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("request", lambda req: errors.append(req.url)
                if req.url.startswith(("http:", "https:")) else None)
        for check in (verify_gallery, verify_navigation, verify_dialog, verify_notifications):
            check(page)
            print(check.__name__, "passed")
        browser.close()
        assert not errors, errors
