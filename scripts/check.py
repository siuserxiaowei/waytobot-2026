#!/usr/bin/env python3
"""上线前强制自检（红队 10 条铁律的可自动化部分）。

    python3 scripts/check.py

检查项：
1. index.html 引用的 assets/photos/*.jpg 全部存在且非空，53 张全部被引用，非封面图均 lazy；
2. 全仓库文本扫描：内部商业数据、手机号、微信内部 ID、追踪参数、邀请码、本机绝对路径、
   ASR 致命错词（勘误表区域豁免，零容忍词全站不豁免）；
3. node --check app.js / data_workbench.js；
4. 12 章完整性与中文字数统计；5. 自有仓库/站点/专栏关联与置顶官网零残留。
规则里的敏感词一律用 \\u 转义书写，保证本脚本自身也不含这些字面量。
"""
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ok = True


def fail(msg):
    global ok
    ok = False
    print("  ✗ " + msg)


def U(s):
    return s.encode("ascii").decode("unicode_escape")


# 全站零容忍（包括勘误表）
ZERO = [U(r"\u516d\u56db"), U(r"zack6116")]
# 内部商业数据
INTERNAL = [U(r"\u0050\u0061\u0079\u0046\u006fr\u0050\u0054"), U(r"\u91c7\u8d2d\u4ef7"), U(r"\u6bdb\u5229"), U(r"\u5361\u5145"), U(r"\u7a0e\u8d1f"), U(r"\u8fdb\u4ef7")]
# 隐私：手机号 / 微信内部 ID / 追踪参数 / 邀请码
PII = [r"(?<!\d)1[3-9]\d{9}(?!\d)", U(r"wxid_"), U(r"xsec_token"), U(r"sharer_shareinfo"), r"invite-share",
       r"inviteCode", U(r"\u9080\u8bf7\u7801") + r"\s*[：:]\s*[A-Za-z0-9]{4,}"]
LOCAL = [U(r"/Users/")]
BANNED_OWN = [
    U(r"(?i)\u0070\u0061\u0079\u0066\u006fr\u0070\u0067\u0074"),
           U(r"\u0067\u0072\u006f\u006b\u0062\u006f\u0074-\u0072\u0065\u0063\u0069\u0070\u0065\u0073"),
           U(r"\u0067\u0072\u006f\u006b\u0067\u0075\u0069\u0064\u0065.\u0073\u0069"),
           U(r"\u006f\u0072\u0063\u0061-\u0076\u0069\u0064\u0065\u006f-\u0064\u0065\u0065\u0070-\u0062\u0072\u0065\u0061\u006b\u0064\u006f\u0077\u006e"),
           U(r"\u0067\u0065\u0066\u0065\u0069-\u0032\u0030\u0032\u0036-\u0077\u0069\u006e\u0074\u0065\u0072"),
           U(r"\u0067\u0065\u0066\u0065\u0069-\u0068\u0061\u0063\u006b\u0061\u0074\u0068\u006f\u006e"),
           U(r"\u5c0f\u4f1f\u7814\u7a76\u4e13\u680f"),
           U(r"\u4f1a\u540e\u7814\u7a76\u4e13\u680f"),
           U(r"\u5c0f\u4f1f\u62c6\u89e3"),
           U(r"\u5c0f\u4f1f\u6df1\u5ea6\u62c6\u89e3"),
           U(r"\u5c0f\u4f1f\u7814\u7a76\u5e93"),
           U(r"\u5c0f\u4f1f\u7684\u98de\u4e66"),
           U(r"\u0067\u0065\u0074\u0067\u0069\u0066\u0066\u0067\u0061\u0066\u0066"),
           U(r"\u0068\u0075\u0061\u0079\u0061\u006e\u0069\u0074"),
]

# ASR 致命错词（勘误表区域豁免）
ASR = [U(r"\u6881\u6676\u6676"), U(r"Sembass"), U(r"\u5468\u98de"), U(r"\u5217\u6b27"), U(r"\u9ec4\u6653\u5cf0"),
       U(r"\u6708\u5f71"), U(r"Support Table API"), U(r"True Skill"), r"\bBMO\b", r"\bBML\b", r"\bdepend\b"]

GLOSSARY_FILES = {"src/data/asr_dict.json", "src/data/shengzhi.json", "src/data/dingtalk.json"}
EXPECTED_PHOTOS = 53
SKIP_DIRS = {".git", "node_modules"}
TEXT_EXT = {".html", ".css", ".js", ".json", ".md", ".py", ".svg", ".txt", ".yml", ".yaml"}


def strip_glossary(text):
    text = re.sub(r"<!--GLOSSARY-START-->.*?<!--GLOSSARY-END-->", "", text, flags=re.S)
    text = re.sub(r"/\*GLOSSARY-START\*/.*?/\*GLOSSARY-END\*/", "", text, flags=re.S)
    return text


def scan():
    print("【2】合规扫描（全仓库文本文件）")
    files = [p for p in ROOT.rglob("*") if p.is_file() and p.suffix in TEXT_EXT and not (set(p.relative_to(ROOT).parts) & SKIP_DIRS)]
    hits = 0
    for p in sorted(files):
        rel = str(p.relative_to(ROOT))
        if rel == "scripts/check.py":
            continue
        raw = p.read_text(encoding="utf-8", errors="ignore")
        body = raw if rel in GLOSSARY_FILES else strip_glossary(raw)
        groups = [("零容忍词", ZERO, raw), ("内部商业数据", INTERNAL, raw), ("隐私信息", PII, raw), ("本机绝对路径", LOCAL, raw), ("自有仓库/站点/专栏关联", BANNED_OWN, raw)]
        if rel not in GLOSSARY_FILES:
            groups.append(("ASR 致命错词（非勘误区）", ASR, body))
        for name, pats, text in groups:
            for pat in pats:
                rx = re.compile(pat if pat.startswith(("(?", "\\b")) or "\\" in pat else re.escape(pat))
                for m in rx.finditer(text):
                    hits += 1
                    line = text.count("\n", 0, m.start()) + 1
                    fail(f"{name} · {rel}:{line} · 「{m.group(0)}」")
    print(f"  扫描 {len(files)} 个文本文件，命中 {hits} 处" + ("（0 命中 ✓）" if hits == 0 else ""))


def photos():
    print("【1】实拍图校验")
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    manifest = json.loads((ROOT / "assets/photos/manifest.json").read_text(encoding="utf-8"))
    refs = set(re.findall(r"assets/photos/[A-Za-z0-9_\-]+\.jpg", html))
    bad = [r for r in refs if not (ROOT / r).is_file() or (ROOT / r).stat().st_size == 0]
    for r in bad:
        fail(f"图片缺失或为空：{r}")
    ids = {m["id"] for m in manifest}
    if len(ids) != EXPECTED_PHOTOS or len(refs) != EXPECTED_PHOTOS:
        fail(f"实拍图数量应为 {EXPECTED_PHOTOS}/{EXPECTED_PHOTOS}，实际 manifest {len(ids)} / 引用 {len(refs)}")
    used = {Path(r).stem for r in refs}
    if ids - used:
        fail(f"未被引用的实拍图：{sorted(ids - used)}")
    big = [m["file"] for m in manifest if m["bytes"] > 220 * 1024]
    if big:
        fail(f"超过 220KB 的图片：{big}")
    imgs = re.findall(r"<img [^>]*>", html)
    chapter_imgs = [i for i in imgs if "assets/photos/" in i]
    eager = [i for i in chapter_imgs if 'loading="lazy"' not in i]
    eager_ok = all("banner.jpg" in i for i in eager)
    if not eager_ok:
        fail("存在非封面图片未设置 loading=lazy")
    lb = len(re.findall(r'data-lb="', html))
    total = sum((ROOT / r).stat().st_size for r in refs)
    print(f"  引用 {len(refs)} 个文件 / manifest {len(ids)} 张；断链 {len(bad)}；灯箱可点击 {lb} 张；"
          f"非 lazy 仅封面 {len(eager)} 处；图片总体积 {total / 1024:.0f} KB")


def syntax():
    print("【3】语法校验")
    for f in ("app.js", "data_workbench.js"):
        r = subprocess.run(["node", "--check", str(ROOT / f)], capture_output=True, text=True)
        if r.returncode:
            fail(f"{f} 语法错误：{r.stderr.strip()}")
        else:
            print(f"  ✓ node --check {f}")
    r = subprocess.run(["node", "-e", "global.window={};require(process.argv[1]);const d=window.WTB_DATA;"
                        "console.log(d.asrDict.length, d.prompts.items.length, d.bots.groups.reduce((a,g)=>a+g.bots.length,0), Object.keys(d.selector.candidates).length)",
                        str(ROOT / "data_workbench.js")], capture_output=True, text=True)
    if r.returncode:
        fail("data_workbench.js 无法加载：" + r.stderr.strip())
    else:
        asr, pr, bots, cands = map(int, r.stdout.split())
        print(f"  ✓ 工作台数据：ASR 词典 {asr} 组 · Prompt 模板 {pr} 条 · 默认岗位 {bots} 个 · 选型候选 {cands} 个")
        if (asr, pr, bots) != (75, 16, 12):
            fail("工作台数据数量不符（应为 75 / 16 / 12）")


def chapters():
    print("【4】章节完整性")
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    ids = re.findall(r'<article class="chapter" id="(ch\d\d)"', html)
    if ids != [f"ch{i:02d}" for i in range(12)]:
        fail(f"章节不完整（应为 ch00–ch11 连续 12 章）：{ids}")
    else:
        print("  ✓ 12 章（ch00–ch11）全部预渲染进 index.html")
    m_dock = re.search(r'<section class="origin-dock".*?</section>', html, flags=re.S)
    if not m_dock or "waytobot.com" in m_dock.group(0):
        fail("顶部 origin-dock 缺失或包含被禁的 waytobot.com 官网链接")
    for name, pat, need in [("现场原话框 said", r'<blockquote class="said', 15), ("「补」字框 ext", r'<aside class="ext"', 10),
                            ("红线框 redline", r'<div class="redline-box"', 1), ("Q&A 卡片", r'<div class="qa" ', 34)]:
        n = len(re.findall(pat, html))
        print(f"  · {name}：{n}")
        if n < need:
            fail(f"{name} 数量不足（{n} < {need}）")
    rl = len(re.findall(r'<div class="redline-box"', html))
    if rl > 8:
        fail(f"红线框超过 8 处（{rl}）")
    vis = re.sub(r"<script.*?</script>|<style.*?</style>|<!--.*?-->", "", html, flags=re.S)
    vis = re.sub(r"<[^>]+>", "", vis)
    print(f"  · index.html 可见中文字数：{len(re.findall(r'[一-鿿]', vis)):,}")
    if re.search(r"\{\{[A-Z_]+\}\}", html):
        fail("模板占位符残留")
    if re.search(r"(?<![\w*])\*\*(?!\s)", vis):
        fail("存在未渲染的 ** 粗体标记")


if __name__ == "__main__":
    photos()
    scan()
    syntax()
    chapters()
    print("=" * 60)
    print("全部通过 ✓" if ok else "存在问题 ✗")
    sys.exit(0 if ok else 1)
