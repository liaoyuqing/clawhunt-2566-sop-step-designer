"""AC1 截图取证：用 Playwright 打开构建产物，逐字段截图。

每张截图都对应一个具体的字段类型，路径写进 docs/checks/ac1-screenshots.md。
仅使用本机浏览器与本地预览服务器，不上报任何数据。
"""
import os
import sys

from playwright.sync_api import sync_playwright

PREVIEW_HOST = os.environ.get("PREVIEW_HOST", "127.0.0.1")
BASE = os.environ.get("PREVIEW_BASE", "http://%s:4399" % PREVIEW_HOST)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "docs", "screenshots")
OUT = os.path.abspath(OUT)

FIELD_TYPES = [
    ("text", "单行文本"),
    ("textarea", "多行文本"),
    ("number", "数字"),
    ("date", "日期"),
    ("rating", "评分"),
    ("radio", "单选"),
    ("checkbox", "多选"),
    ("attachment", "附件"),
    ("member", "人员选择"),
    ("dropdown", "下拉"),
]

CODE = chr(96)


def tick(text):
    return CODE + text + CODE


def release_scroll(page):
    """页面内部滚动区域会让整页截图丢内容，这里把滚动放给文档本身。"""
    page.add_style_tag(content="html,body,#root{height:auto !important;overflow:visible !important;}"
                       ".app{height:auto !important;}"
                       ".app__body{overflow:visible !important;}")


def fit_viewport(page):
    """把视口高度收到内容高度，避免整页截图留下大片空白或截断。"""
    height = page.evaluate("() => Math.ceil(document.documentElement.scrollHeight)")
    viewport = page.viewport_size or {"width": 1440, "height": 960}
    page.set_viewport_size({"width": viewport["width"], "height": max(360, min(int(height) + 16, 6000))})
    page.wait_for_timeout(250)


def main():
    os.makedirs(OUT, exist_ok=True)
    taken = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 1440, "height": 960}, device_scale_factor=1)

        page.goto(BASE + "/", wait_until="networkidle")
        page.wait_for_selector('[data-testid="step-properties-panel"]')
        page.wait_for_timeout(400)
        release_scroll(page)
        fit_viewport(page)
        page.screenshot(path=os.path.join(OUT, "01-step-properties-panel.png"), full_page=True)
        taken.append(("01-step-properties-panel.png", "步骤属性面板全貌：名称、岗位、时限、跳过、升级、条件、检查项、关联资产"))

        page.locator('[data-testid="time-rule-editor"]').scroll_into_view_if_needed()
        page.wait_for_timeout(200)
        page.locator('[data-testid="time-rule-editor"]').screenshot(
            path=os.path.join(OUT, "02-time-rule-preview.png")
        )
        text = page.locator('[data-testid="time-rule-text"]').inner_text()
        taken.append(("02-time-rule-preview.png", "时限规则与实时预览：" + text))

        page.get_by_role("button", name="添加条件").click()
        page.wait_for_timeout(300)
        page.locator('[data-testid="condition-editor"]').scroll_into_view_if_needed()
        page.locator('[data-testid="condition-editor"]').screenshot(
            path=os.path.join(OUT, "03-condition-editor.png")
        )
        # 下面紧接着读取运算符下拉的真实选项（读完后按 Esc 收起弹层）
        # 运算符是 TDesign Select：点右侧箭头展开弹层，再读真实渲染出的选项文本。
        page.locator('[data-testid="condition-editor"] [data-testid="operator-select"] .t-input__suffix').first.click()
        page.wait_for_timeout(250)
        options = page.eval_on_selector_all(
            ".t-select-option",
            "els => els.map(el => el.textContent.trim())",
        )
        UNIQUE = sorted(set(options))
        if len(options) != 6 or len(UNIQUE) != 6:
            print("OPERATOR_SET_UNEXPECTED %d/%d %s" % (len(options), len(UNIQUE), options), file=sys.stderr)
            return 3
        page.keyboard.press("Escape")
        page.wait_for_timeout(200)
        taken.append(("03-condition-editor.png", "条件编辑器，运算符下拉实测六项（eq/ne/in/gte/lte/exists）：" + "、".join(options)))

        for index, (field_type, label) in enumerate(FIELD_TYPES, start=4):
            # 单字段页面较高，放大视口让右侧预览与左侧字段设置一次拍全
            page.set_viewport_size({"width": 1440, "height": 1200})
            page.goto(BASE + "/?demo=field&type=" + field_type, wait_until="networkidle")
            page.wait_for_selector('[data-testid="designer-preview"]')
            page.wait_for_timeout(350)
            selector = '[data-testid="designer-preview"] [data-field-type="%s"]' % field_type
            rendered = page.locator(selector).count()
            if rendered != 1:
                print("MISSING_PREVIEW %s -> %d" % (field_type, rendered), file=sys.stderr)
                return 2
            fit_viewport(page)
            name = "%02d-field-%s.png" % (index, field_type)
            page.screenshot(path=os.path.join(OUT, name), full_page=True)
            taken.append((name, "字段类型 %s（%s）在右侧预览中渲染" % (field_type, label)))

        page.set_viewport_size({"width": 1440, "height": 1200})
        page.goto(BASE + "/?demo=all", wait_until="networkidle")
        page.wait_for_selector('[data-testid="designer-preview"]')
        page.wait_for_timeout(500)
        fit_viewport(page)
        page.screenshot(path=os.path.join(OUT, "14-designer-all-ten.png"), full_page=True)
        count = page.locator('[data-testid="designer-preview"] .preview-field').count()
        taken.append(("14-designer-all-ten.png", "十种字段同时出现在预览中，共 %d 个控件" % count))

        page.get_by_role("button", name="查看 output_schema").click()
        page.wait_for_timeout(300)
        page.locator('[data-testid="schema-json"]').scroll_into_view_if_needed()
        page.screenshot(path=os.path.join(OUT, "15-output-schema.png"), full_page=True)
        schema_text = page.locator('[data-testid="schema-json"]').inner_text()
        taken.append(("15-output-schema.png", "十种字段生成的 output_schema，长度 %d 字符" % len(schema_text)))

        browser.close()

    lines = ["# AC1 截图清单", ""]
    lines.append("由 scripts/capture_screenshots.py 在本地预览服务器上生成，浏览器 Chromium，视口 1440x960。")
    lines.append("")
    lines.append("| 文件 | 内容 |")
    lines.append("| --- | --- |")
    for name, note in taken:
        lines.append("| " + tick("docs/screenshots/" + name) + " | " + note + " |")
    lines.append("")
    lines.append("十种字段类型与截图文件一一对应：")
    lines.append("")
    for index, (field_type, label) in enumerate(FIELD_TYPES, start=4):
        file_name = "%02d-field-%s.png" % (index, field_type)
        lines.append("- " + tick(file_name) + " — " + label + "（" + tick(field_type) + "）")
    lines.append("")
    checks = os.path.join(os.path.dirname(OUT), "checks")
    os.makedirs(checks, exist_ok=True)
    with open(os.path.join(checks, "ac1-screenshots.md"), "w", encoding="utf-8") as handle:
        handle.write("\n".join(lines) + "\n")
    for name, note in taken:
        print("SHOT %s | %s" % (name, note))
    print("TOTAL=%d" % len(taken))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
