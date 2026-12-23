#!/usr/bin/env python3
"""Static checks that can run from this public repository snapshot."""
from __future__ import annotations

import json
import py_compile
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
errors: list[str] = []


def fail(message: str) -> None:
    errors.append(message)


def check_projects() -> None:
    path = ROOT / "content" / "projects.json"
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except Exception as exc:  # noqa: BLE001
        fail(f"content/projects.json 无法解析: {exc}")
        return
    if not isinstance(data, list) or not data:
        fail("content/projects.json 必须是非空数组")
        return
    for i, item in enumerate(data):
        if not isinstance(item, dict):
            fail(f"content/projects.json[{i}] 不是对象")
            continue
        for key in ("id", "name", "status"):
            if not item.get(key):
                fail(f"content/projects.json[{i}] 缺少 {key}")


def check_python() -> None:
    files = [ROOT / "build.py", *sorted((ROOT / "tests").glob("*.py"))]
    for path in files:
        try:
            py_compile.compile(str(path), doraise=True)
        except py_compile.PyCompileError as exc:
            fail(f"{path.relative_to(ROOT)} 语法错误: {exc.msg}")


def check_js() -> None:
    files = [*sorted((ROOT / "src").glob("*.js")), ROOT / "tests" / "preview.mjs"]
    for path in files:
        result = subprocess.run(
            ["node", "--check", str(path)],
            capture_output=True,
            text=True,
        )
        if result.returncode != 0:
            fail(f"{path.relative_to(ROOT)} 未通过 node --check: {result.stderr.strip()}")


DRIVE_PATH = re.compile(r"(?<![A-Za-z])[A-Za-z]:[\\/]")
MD_LINK = re.compile(r"\[[^\]]*\]\(([^)]+)\)")
MD_IMAGE = re.compile(r"!\[[^\]]*\]\(([^)]+)\)")


def markdown_files() -> list[Path]:
    files = [ROOT / "README.md"]
    files.extend(sorted((ROOT / "docs").rglob("*.md")))
    return files


def check_docs() -> None:
    for path in markdown_files():
        text = path.read_text(encoding="utf-8")
        rel = path.relative_to(ROOT)
        if DRIVE_PATH.search(text):
            fail(f"{rel} 含有本机盘符路径")
        if "feat/website" in text:
            fail(f"{rel} 仍包含本地分支笔记标记 feat/website")
        for raw in MD_LINK.findall(text) + MD_IMAGE.findall(text):
            target = raw.strip().split()[0].strip("<>")
            if target.startswith(("http://", "https://", "mailto:", "#")):
                continue
            if target.startswith("../"):
                fail(f"{rel} 含有仓库外相对链接: {target}")
                continue
            local = (path.parent / target.split("#", 1)[0]).resolve()
            try:
                local.relative_to(ROOT)
            except ValueError:
                fail(f"{rel} 链接跳出仓库: {target}")
                continue
            if not local.exists():
                fail(f"{rel} 相对链接不存在: {target}")


def check_screenshots() -> None:
    required = [
        "docs/screenshots/home-desktop.png",
        "docs/screenshots/home-mobile.png",
        "docs/screenshots/projects-desktop.png",
        "docs/screenshots/works-list-desktop.png",
        "docs/screenshots/project-radar-desktop.png",
    ]
    readme = (ROOT / "README.md").read_text(encoding="utf-8")
    for rel in required:
        path = ROOT / rel
        if rel not in readme:
            fail(f"README 未引用 {rel}")
        if not path.is_file():
            fail(f"缺少截图 {rel}")
            continue
        header = path.read_bytes()[:8]
        if header != b"\x89PNG\r\n\x1a\n":
            fail(f"{rel} 不是 PNG 文件")


def main() -> int:
    check_projects()
    check_python()
    check_js()
    check_docs()
    check_screenshots()
    if errors:
        print("检查未通过:")
        for item in errors:
            print(f"- {item}")
        return 1
    print("检查通过: projects.json、Python/JS 语法、README 与 docs 链接、截图文件。")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
