"""만료일 지킴이 로컬 QA 스크립트 (Playwright) — 기능·접근성·반응형·스크린샷"""
import atexit
import json
import os
import sys

from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:8137/"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, "screenshots")
TMP = "/tmp/dday-qa"
os.makedirs(SHOTS, exist_ok=True)
os.makedirs(TMP, exist_ok=True)

report = {"checks": [], "errors": [], "requests": [], "console": []}
atexit.register(lambda: open("/tmp/dday-qa-report.json", "w", encoding="utf-8").write(json.dumps(report, ensure_ascii=False, indent=2)))


def check(name, ok, detail=""):
    report["checks"].append({"name": name, "ok": bool(ok), "detail": str(detail)})
    if not ok:
        report["errors"].append(f"{name}: {detail}")


def text(page, sel):
    return page.locator(sel).first.inner_text().strip()


def shot(page, name, full=False):
    page.wait_for_timeout(250)
    page.screenshot(path=os.path.join(SHOTS, name), full_page=full)


with sync_playwright() as p:
    browser = p.chromium.launch()

    # ── 데스크톱 ─────────────────────────────
    ctx = browser.new_context(viewport={"width": 1440, "height": 1000}, accept_downloads=True, locale="ko-KR")
    page = ctx.new_page()
    page.on("console", lambda m: report["console"].append({"type": m.type, "text": m.text}) if m.type in ("error", "warning") else None)
    page.on("pageerror", lambda e: report["console"].append({"type": "pageerror", "text": str(e)}))
    page.on("request", lambda r: report["requests"].append(r.url))

    page.goto(BASE, wait_until="networkidle")
    check("title", "만료일 지킴이" in page.title(), page.title())
    check("one h1", page.locator("h1").count() == 1)
    check("export disabled when empty", page.locator("#exportAllBtn").is_disabled())
    check("empty state", page.locator(".empty h3").first.inner_text().strip() == "아직 비어 있어요")
    shot(page, "01-hero-desktop.png")

    # 빈 폼 제출 검증
    page.click("#submitBtn")
    check("empty submit blocked", "이름을 입력" in text(page, ".toast"), text(page, ".toast"))
    check("no item from invalid submit", page.locator(".ticket").count() == 0)

    page.click("#seedBtn")
    check("seeded 3", page.locator(".ticket").count() == 3, page.locator(".ticket").count())
    check("usable sum", text(page, "#sumUsable").replace(",", "") == "38500", text(page, "#sumUsable"))
    check("soon sum", text(page, "#sumSoon").replace(",", "") == "4500", text(page, "#sumSoon"))
    check("hero usable", text(page, "#heroUsable").replace(",", "") == "38500", text(page, "#heroUsable"))
    check("urgent badge", page.locator(".badge-3day").count() == 1, page.locator(".badge-3day").count())
    check("export enabled", not page.locator("#exportAllBtn").is_disabled())

    # 새로고침 후 유지(localStorage)
    page.reload(wait_until="networkidle")
    check("persist after reload", page.locator(".ticket").count() == 3, page.locator(".ticket").count())

    # 지난 항목 추가
    page.fill("#itemName", "QA 지난 쿠폰")
    page.fill("#itemAmount", "3000")
    page.fill("#itemExpires", "2026-12-01")
    page.click('label[for="catCoupon"]')
    page.click("#submitBtn")
    check("expired added", text(page, '[data-count="expired"]') == "1", text(page, '[data-count="expired"]'))
    expired_ticket = page.locator(".ticket", has_text="QA 지난 쿠폰")
    check("expired status", expired_ticket.get_attribute("data-status") == "over", expired_ticket.get_attribute("data-status"))
    page.click('[data-filter="expired"]')
    check("expired filter shows", page.locator(".ticket").count() == 1)
    page.click('[data-filter="all"]')

    # 필터·검색
    page.click('[data-filter="gifticon"]')
    check("filter gifticon", page.locator(".ticket").count() == 1, page.locator(".ticket").count())
    page.click('[data-filter="all"]')
    page.fill("#searchInput", "강의")
    check("search", page.locator(".ticket").count() == 1)
    page.fill("#searchInput", "")

    # 사용완료 토글
    first = page.locator(".ticket").first
    first_id = first.get_attribute("data-id")
    page.locator('.ticket[data-id="%s"] [data-act="toggle"]' % first_id).click()
    check("used sum after toggle", text(page, "#sumUsed").replace(",", "") == "4500", text(page, "#sumUsed"))
    check("used tab count", text(page, '[data-count="used"]') == "1", text(page, '[data-count="used"]'))
    page.locator('.ticket[data-id="%s"] [data-act="toggle"]' % first_id).click()
    check("used sum restored", text(page, "#sumUsed").replace(",", "") == "0", text(page, "#sumUsed"))

    # 수정
    page.locator('.ticket[data-id="%s"] [data-act="edit"]' % first_id).click()
    check("edit mode", "수정" in text(page, "#formTitle"), text(page, "#formTitle"))
    check("edit name filled", page.input_value("#itemName") != "")
    page.fill("#itemName", "QA 수정 항목")
    page.click("#submitBtn")
    check("edit saved", "QA 수정 항목" in page.locator("#itemList").inner_text())
    check("edit mode off", page.input_value("#itemName") == "")

    # 스크린샷(전체) — 고정 헤더·토스트는 화면 캡처용으로만 잠시 해제
    hide = page.add_style_tag(content=".site-head{position:static!important} #toastArea{display:none!important}")
    shot(page, "02-home-full.png", full=True)
    hide.evaluate("el => el.remove()")

    # ICS 1건
    with page.expect_download() as dl:
        page.locator('.ticket[data-id="%s"] [data-act="ics"]' % first_id).click()
    dl.value.save_as(os.path.join(TMP, "one.ics"))
    one = open(os.path.join(TMP, "one.ics"), encoding="utf-8", newline="").read()
    check("ics one download", os.path.getsize(os.path.join(TMP, "one.ics")) > 200)
    check("ics one has 1 event", one.count("BEGIN:VEVENT") == 1, one.count("BEGIN:VEVENT"))
    check("ics one alarms", one.count("BEGIN:VALARM") == 2, one.count("BEGIN:VALARM"))
    check("ics one uid", first_id + "@dday-keeper" in one)
    check("ics crlf", "\r\n" in one and one.startswith("BEGIN:VCALENDAR"))

    # ICS 전체
    with page.expect_download() as dl:
        page.click("#exportAllBtn")
    dl.value.save_as(os.path.join(TMP, "all.ics"))
    allics = open(os.path.join(TMP, "all.ics"), encoding="utf-8", newline="").read()
    check("ics all events", allics.count("BEGIN:VEVENT") == 3, allics.count("BEGIN:VEVENT"))
    check("ics all alarms", allics.count("BEGIN:VALARM") == 6, allics.count("BEGIN:VALARM"))
    check("ics trigger 3d", "TRIGGER:-P2DT15H" in allics)
    check("ics trigger 1d", "TRIGGER:-PT15H" in allics)
    check("ics summary label", "[기프티콘]" in allics and "[구독체험]" in allics)
    check("ics all-day", "DTSTART;VALUE=DATE:2026" in allics)
    too_long = [ln for ln in allics.split("\r\n") if len(ln.encode("utf-8")) > 75]
    check("ics lines <=75 bytes", not too_long, too_long[:2])
    check("ics excludes expired", "QA 지난 쿠폰" not in allics)

    # JSON 백업
    with page.expect_download() as dl:
        page.click("#backupBtn")
    dl.value.save_as(os.path.join(TMP, "backup.json"))
    backup = json.load(open(os.path.join(TMP, "backup.json"), encoding="utf-8"))
    check("json backup items", len(backup.get("items", [])) == 4, len(backup.get("items", [])))
    check("json app tag", backup.get("app") == "dday-keeper", backup.get("app"))

    # JSON 복원(합치기)
    page.set_input_files("#importFile", os.path.join(TMP, "backup.json"))
    page.wait_for_selector("#importDialog[open]")
    check("import dialog", "4개" in text(page, "#importSummary"), text(page, "#importSummary"))
    page.click('[data-import="merge"]')
    check("import merged", page.locator(".ticket").count() == 4, page.locator(".ticket").count())

    # JSON 복원(덮어쓰기) — 하나 삭제 후 복원
    page.locator(".ticket", has_text="QA 지난 쿠폰").locator('[data-act="delete"]').click()
    check("delete reduced", page.locator(".ticket").count() == 3, page.locator(".ticket").count())
    page.set_input_files("#importFile", os.path.join(TMP, "backup.json"))
    page.wait_for_selector("#importDialog[open]")
    page.click('[data-import="replace"]')
    check("replace restored", page.locator(".ticket").count() == 4, page.locator(".ticket").count())

    # 삭제 + 되돌리기
    page.locator('.ticket[data-id="%s"] [data-act="delete"]' % first_id).click()
    check("delete removed", page.locator(".ticket").count() == 3, page.locator(".ticket").count())
    page.locator(".toast button").last.click()
    check("undo restored", page.locator(".ticket").count() == 4, page.locator(".ticket").count())
    names = page.locator(".ticket h3").all_inner_texts()
    check("no duplicate items after undo", len(names) == len(set(names)), names)
    check("tab counts consistent", text(page, '[data-count="coupon"]') == "2" and text(page, '[data-count="expired"]') == "1", text(page, '[data-count="coupon"]') + "/" + text(page, '[data-count="expired"]'))

    # 전체 삭제 취소
    page.click("#wipeBtn")
    page.wait_for_selector("#wipeDialog[open]")
    dlg_hide = page.add_style_tag(content="#toastArea{display:none!important}")
    shot(page, "03-wipe-dialog.png")
    dlg_hide.evaluate("el => el.remove()")
    page.click('[data-wipe="no"]')
    check("wipe cancel", page.locator(".ticket").count() == 4)

    # 접근성 기본
    dup_ids = page.evaluate("""() => { const seen = {}, dup = []; document.querySelectorAll('[id]').forEach(el => { if (seen[el.id]) dup.push(el.id); seen[el.id] = 1; }); return dup; }""")
    check("no duplicate ids", not dup_ids, dup_ids)
    unnamed = page.evaluate("""() => Array.from(document.querySelectorAll('button')).filter(b => !(b.innerText.trim() || b.getAttribute('aria-label') || b.getAttribute('title'))).length""")
    check("all buttons named", unnamed == 0, unnamed)
    labels = page.evaluate("""() => Array.from(document.querySelectorAll('input:not([type=hidden]):not([type=radio]):not([type=checkbox]), select, textarea')).filter(i => !(i.labels && i.labels.length) && !i.getAttribute('aria-label')).length""")
    check("inputs labelled", labels == 0, labels)
    check("landmarks", page.locator("header, main, footer").count() >= 3)
    check("lang", page.get_attribute("html", "lang") == "ko")

    # 가이드·기타 페이지
    for path in ["guide/subscription-trial.html", "guide/gifticon-refund.html", "guide/dday-habits.html", "about.html", "privacy.html", "404.html", "sitemap.xml", "robots.txt"]:
        try:
            r = ctx.request.get(BASE + path)
            check("http " + path, r.status == 200, r.status)
        except Exception as e:
            check("http " + path, False, e)
    page.goto(BASE + "guide/gifticon-refund.html", wait_until="networkidle")
    check("guide h1", "기프티콘" in text(page, "h1"), text(page, "h1"))
    page.add_style_tag(content=".site-head{position:static!important}")
    shot(page, "04-guide-refund.png", full=True)
    page.goto(BASE + "guide/subscription-trial.html", wait_until="networkidle")
    check("trial guide sources", page.locator(".sources li").count() >= 4, page.locator(".sources li").count())

    # 외부 요청 없음
    external = sorted({u for u in report["requests"] if not (u.startswith(BASE) or u.startswith("data:") or u.startswith("blob:"))})
    check("no external requests", not external, external[:5])
    ctx.close()

    # ── 다크 모드 ────────────────────────────
    ctx = browser.new_context(viewport={"width": 1280, "height": 900}, color_scheme="dark", locale="ko-KR")
    page = ctx.new_page()
    page.goto(BASE, wait_until="networkidle")
    page.click("#seedBtn")
    page.add_style_tag(content="#toastArea{display:none!important} .site-head{position:static!important}")
    page.wait_for_timeout(300)
    check("dark bg applied", page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--paper').trim()") == "#121619")
    shot(page, "05-dark-full.png", full=True)
    ctx.close()

    # ── 모바일 ──────────────────────────────
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, locale="ko-KR", device_scale_factor=2)
    page = ctx.new_page()
    page.goto(BASE, wait_until="networkidle")
    shot(page, "06-mobile-hero.png")
    page.click("#seedBtn")
    overflow = page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
    check("mobile no horizontal overflow", overflow <= 0, overflow)
    page.add_style_tag(content="#toastArea{display:none!important} .site-head{position:static!important}")
    page.wait_for_timeout(300)
    shot(page, "07-mobile-full.png", full=True)
    page.evaluate("window.scrollTo(0,0)")
    page.click(".nav-toggle")
    check("mobile nav opens", page.locator("#site-nav.open").count() == 1)
    shot(page, "08-mobile-nav.png")
    ctx.close()

    browser.close()

failed = [c for c in report["checks"] if not c["ok"]]
print(json.dumps({"total": len(report["checks"]), "failed": len(failed), "errors": report["errors"], "console": report["console"]}, ensure_ascii=False, indent=2))
sys.exit(1 if failed or report["console"] else 0)
