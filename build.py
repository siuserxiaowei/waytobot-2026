#!/usr/bin/env python3
"""WayToBOT 2026 复盘手册一键构建脚本（零第三方依赖）。

    python3 build.py

读取 src/ 下的模板、样式、脚本、章节 Markdown 与数据，输出仓库根目录的
index.html / styles.css / app.js / data_workbench.js（全部 12 章全文预渲染进 HTML）。
"""
import html
import json
import re
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
PHOTOS = {p["id"]: p for p in json.loads((ROOT / "assets/photos/manifest.json").read_text(encoding="utf-8"))}
ROLE_NAMES = {"newbie": "新手入门", "dev": "独立开发者", "global": "跨境电商与出海", "team": "团队管理者"}
STATUS = {"onstage": "台上已答", "peer": "群友实解", "editor": "编委补全"}
TC_RE = re.compile(r"^\d{2}:\d{2}(:\d{2})?(\s*[–-]\s*\d{2}:\d{2}(:\d{2})?)?$")
USED_PHOTOS = []
HOLLY = ('<svg class="xmas-ico" viewBox="0 0 24 24" aria-hidden="true">'
         '<path class="lf" d="M11 13C9 9 5 8 2 9c1 1 1 3 0 4 2 0 3 1 3 3 2-1 4-1 6-3z"/>'
         '<path class="lf" d="M13 13c2-4 6-5 9-4-1 1-1 3 0 4-2 0-3 1-3 3-2-1-4-1-6-3z"/>'
         '<circle class="br" cx="10.6" cy="14.6" r="2"/><circle class="br" cx="13.6" cy="14.8" r="2"/><circle class="br" cx="12.1" cy="12.2" r="1.9"/></svg>')
STAR = ('<svg class="xmas-ico" viewBox="0 0 24 24" aria-hidden="true"><path class="st" d="M12 1.5l2.4 8.1 8.1 2.4-8.1 2.4L12 22.5l-2.4-8.1L1.5 12l8.1-2.4z"/></svg>')
SEAL = '<span class="xmas-seal" aria-hidden="true"><b>12.25</b><small>CHRISTMAS</small></span>'


def esc(s):
    return html.escape(s, quote=False)


def attr(s):
    return html.escape(s, quote=True)


# ------------------------------------------------------------------ inline
def inline(text):
    store = []

    def keep(h):
        store.append(h)
        return f"\x00{len(store) - 1}\x00"

    def code(m):
        c = m.group(1)
        if re.match(r"^https?://\S+$", c):
            return keep(f'<a class="url" href="{attr(c)}" target="_blank" rel="noopener">{esc(c)}</a>')
        if TC_RE.match(c.strip()):
            return keep(f'<span class="tc">{esc(c.strip())}</span>')
        return keep(f"<code>{esc(c)}</code>")

    text = re.sub(r"`([^`]+)`", code, text)

    def link(m):
        label, url = m.group(1), m.group(2)
        return keep(f'<a href="{attr(url)}" target="_blank" rel="noopener">{inline(label)}</a>')

    text = re.sub(r"\[([^\]]+)\]\((https?://[^)\s]+)\)", link, text)
    text = esc(text)
    text = re.sub(r"&lt;br\s*/?&gt;", "<br>", text)

    def bare(m):
        u = m.group(1)
        return keep(f'<a class="url" href="{attr(html.unescape(u))}" target="_blank" rel="noopener">{u}</a>')

    text = re.sub(r"(https?://[A-Za-z0-9][^\s<>\"'）)，。、；」】]*[A-Za-z0-9/])", bare, text)
    text = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"(?<![\*\w])\*(?!\s)([^*\n]+?)(?<!\s)\*(?![\*\w])", r"<em>\1</em>", text)
    text = text.replace("【现场原话与数据】", '<span class="tag tag-said">现场</span>')
    text = text.replace("【扩展补充】", '<span class="tag tag-ext">补</span>')
    while "\x00" in text:
        text = re.sub(r"\x00(\d+)\x00", lambda m: store[int(m.group(1))], text)
    return text


def strip_tags(h):
    return re.sub(r"<[^>]+>", "", h)


# ------------------------------------------------------------------ blocks
class Ctx:
    def __init__(self, chid):
        self.chid = chid
        self.n = 0
        self.toc = []

    def hid(self):
        self.n += 1
        return f"{self.chid}-s{self.n}"


LIST_RE = re.compile(r"^(\s*)([-*+]|\d+[.)])\s+(.*)$")


def is_table_sep(line):
    return bool(re.match(r"^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$", line))


def cells(row):
    row = row.strip()
    if row.startswith("|"):
        row = row[1:]
    if row.endswith("|"):
        row = row[:-1]
    out, buf, incode = [], "", False
    for ch in row:
        if ch == "`":
            incode = not incode
        if ch == "|" and not incode:
            out.append(buf.strip())
            buf = ""
        else:
            buf += ch
    out.append(buf.strip())
    return out


def render_table(rows, cls="table"):
    head = cells(rows[0])
    body = [cells(r) for r in rows[2:]]
    h = ['<div class="table-wrap"><table class="%s"><thead><tr>' % cls]
    h += [f"<th>{inline(c)}</th>" for c in head]
    h.append("</tr></thead><tbody>")
    for r in body:
        h.append("<tr>" + "".join(f"<td>{inline(c)}</td>" for c in r) + "</tr>")
    h.append("</tbody></table></div>")
    return "".join(h)


def mermaid(src):
    nodes, edges = {}, []
    for line in src.splitlines():
        line = line.strip()
        if not line or line.startswith(("flowchart", "graph", "%%", "classDef", "class ", "style ", "subgraph", "end")):
            continue
        for m in re.finditer(r"([A-Za-z0-9_]+)\s*[\[\(\{]+\"?([^\]\)\}\"]+)\"?[\]\)\}]+", line):
            nodes[m.group(1)] = m.group(2).replace("<br/>", " ").replace("<br>", " ")
        parts = re.split(r"\s*(?:-->|-\.->|==>|---)\s*(?:\|[^|]*\|\s*)?", line)
        ids = []
        for p in parts:
            m = re.match(r"([A-Za-z0-9_]+)", p.strip())
            if m:
                ids.append(m.group(1))
        labels = re.findall(r"\|([^|]+)\|", line)
        for i in range(len(ids) - 1):
            edges.append((ids[i], ids[i + 1], labels[i] if i < len(labels) else ""))
    if not edges:
        return f'<div class="code"><pre><code>{esc(src)}</code></pre></div>'
    li = []
    for a, b, lab in edges:
        mid = f' <em class="dg-lab">{esc(lab)}</em> ' if lab else " "
        li.append(f"<li><span>{esc(nodes.get(a, a))}</span><b aria-hidden=\"true\">→</b>{mid}<span>{esc(nodes.get(b, b))}</span></li>")
    return '<figure class="diagram"><figcaption>结构流程图</figcaption><ol>' + "".join(li) + "</ol></figure>"


def figure(ids, eager=False):
    out = []
    for pid in ids:
        p = PHOTOS[pid]
        USED_PHOTOS.append(pid)
        load = 'loading="eager" fetchpriority="high"' if eager else 'loading="lazy"'
        out.append(
            f'<figure class="ph"><button type="button" class="ph-btn" data-lb="{pid}" aria-label="放大查看：{attr(p["caption"])}" aria-haspopup="dialog">'
            f'<img src="{p["file"]}" alt="{attr(p["caption"])}" width="{p["width"]}" height="{p["height"]}" {load} decoding="async">'
            '<span class="ph-zoom" aria-hidden="true"><svg viewBox="0 0 20 20" width="14" height="14"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M13 13l4.5 4.5M6 8.5h5M8.5 6v5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></span></button>'
            f'<figcaption><span class="ph-no">alltuu {esc(p["alltuu"])}</span>{esc(p["caption"])}</figcaption></figure>')
    if len(out) > 1:
        return '<div class="ph-grid">' + "".join(out) + "</div>"
    return out[0]


def block_end(lines, i):
    depth = 0
    for j in range(i, len(lines)):
        s = lines[j].strip()
        if re.match(r"^:::[a-z]", s):
            depth += 1
        elif s == ":::":
            depth -= 1
            if depth == 0:
                return j
    raise ValueError(f"未闭合的 ::: 块：{lines[i]}")


def render_list(lines, ctx):
    first = LIST_RE.match(lines[0])
    base = len(first.group(1))
    ordered = first.group(2)[0].isdigit()
    items, cur = [], None
    for line in lines:
        m = LIST_RE.match(line)
        if m and len(m.group(1)) == base:
            cur = [m.group(3), []]
            items.append(cur)
        elif cur is not None:
            cur[1].append(line)
    tag = "ol" if ordered else "ul"
    h = [f"<{tag}>"]
    for text, sub in items:
        while sub and not sub[-1].strip():
            sub.pop()
        inner = ""
        if sub:
            ind = min((len(l) - len(l.lstrip(" ")) for l in sub if l.strip()), default=0)
            inner = render_blocks([l[ind:] if len(l) >= ind else l.strip() for l in sub], ctx)
        h.append(f"<li>{inline(text)}{inner}</li>")
    h.append(f"</{tag}>")
    return "".join(h)


def render_blocks(lines, ctx):
    out, i, n = [], 0, len(lines)
    while i < n:
        line = lines[i]
        s = line.strip()
        if not s:
            i += 1
            continue
        if s.startswith("<!--") and s.endswith("-->"):
            i += 1
            continue
        if s.startswith("```"):
            lang = s[3:].strip()
            j = i + 1
            buf = []
            while j < n and not lines[j].strip().startswith("```"):
                buf.append(lines[j])
                j += 1
            code = "\n".join(buf)
            if lang == "mermaid":
                out.append(mermaid(code))
            else:
                lab = {"text": "模板", "yaml": "YAML", "json": "JSON", "markdown": "Markdown", "css": "CSS"}.get(lang, "代码")
                out.append(f'<div class="code"><div class="code-bar"><span>{lab}</span><button type="button" class="copy-btn">复制</button></div><pre><code>{esc(code)}</code></pre></div>')
            i = j + 1
            continue
        m = re.match(r"^:::([a-z]+)\s*(.*)$", s)
        if m:
            j = block_end(lines, i)
            kind, arg = m.group(1), m.group(2).strip()
            inner_lines = lines[i + 1:j]
            out.append(render_custom(kind, arg, inner_lines, ctx))
            i = j + 1
            continue
        m = re.match(r"^@@score (\d)\s*\|\s*(.*)$", s)
        if m:
            k = int(m.group(1))
            stars = "★" * k + "☆" * (5 - k)
            out.append(f'<div class="score"><span class="score-k">可迁移性</span><span class="score-stars" aria-label="{k} / 5">{stars}</span><p>{inline(m.group(2))}</p></div>')
            i += 1
            continue
        if s == "@@glossary":
            out.append(render_glossary())
            i += 1
            continue
        if s == "@@shengzhi":
            out.append(render_shengzhi())
            i += 1
            continue
        if s == "@@dingtalk":
            out.append(render_dingtalk())
            i += 1
            continue
        if s == "@@qafilter":
            out.append(render_qafilter(ctx))
            i += 1
            continue
        m = re.match(r"^!\[\[([^\]]+)\]\]$", s)
        if m:
            ids = m.group(1).split()
            out.append(figure(ids, eager=(ids[0] == "banner")))
            i += 1
            continue
        m = re.match(r"^(#{2,6})\s+(.*)$", s)
        if m:
            lv = len(m.group(1))
            hid = ctx.hid()
            body = inline(m.group(2))
            if lv == 3:
                ctx.toc.append((hid, strip_tags(body).replace("现场", "").replace("补", "").strip()))
            out.append(f'<h{lv} id="{hid}">{body}</h{lv}>')
            i += 1
            continue
        if re.match(r"^(-{3,}|\*{3,})$", s):
            out.append('<hr class="sep">')
            i += 1
            continue
        if s.startswith("|") and i + 1 < n and is_table_sep(lines[i + 1]):
            j = i
            rows = []
            while j < n and lines[j].strip().startswith("|"):
                rows.append(lines[j])
                j += 1
            out.append(render_table(rows))
            i = j
            continue
        if s.startswith(">"):
            j = i
            buf = []
            while j < n and lines[j].strip().startswith(">"):
                buf.append(re.sub(r"^\s*>\s?", "", lines[j]))
                j += 1
            out.append(f'<blockquote class="quote">{render_blocks(buf, ctx)}</blockquote>')
            i = j
            continue
        if LIST_RE.match(line):
            j = i
            buf = []
            while j < n:
                l = lines[j]
                if not l.strip():
                    k = j + 1
                    while k < n and not lines[k].strip():
                        k += 1
                    if k < n and (LIST_RE.match(lines[k]) or lines[k].startswith("  ")):
                        buf.append(l)
                        j += 1
                        continue
                    break
                if LIST_RE.match(l) or l.startswith(" ") or l.startswith("\t"):
                    buf.append(l)
                    j += 1
                    continue
                break
            out.append(render_list(buf, ctx))
            i = j
            continue
        # paragraph
        j = i
        buf = []
        while j < n:
            l = lines[j].strip()
            if not l or l.startswith(("```", ":::", "#", "|", ">", "![[", "@@", "<!--")) or LIST_RE.match(lines[j]):
                break
            buf.append(l)
            j += 1
        if not buf:
            buf, j = [s], i + 1
        txt = ""
        for b in buf:
            if txt and re.search(r"[A-Za-z0-9.,;:!?)]$", txt) and re.match(r"^[A-Za-z0-9(]", b):
                txt += " "
            txt += b
        out.append(f"<p>{inline(txt)}</p>")
        i = j
    return "\n".join(out)


def render_custom(kind, arg, inner, ctx):
    if kind == "said":
        parts = [p.strip() for p in arg.split("|")]
        tc, who = parts[0], (parts[1] if len(parts) > 1 else "")
        xm = len(parts) > 2 and parts[2] == "xmas"
        body = render_blocks(inner, ctx)
        k = (STAR + "现场原话 · 圣诞夜") if xm else "现场原话"
        return (f'<blockquote class="said{" is-xmas" if xm else ""}"><span class="said-k">{k}</span>{body}'
                f'<footer><cite>{esc(who.strip())}</cite><span class="tc">{esc(tc.strip())}</span></footer></blockquote>')
    if kind == "ext":
        return (f'<aside class="ext"><p class="ext-title"><span class="badge-bu" aria-label="多模型扩展">补</span>{inline(arg)}</p>'
                f'{render_blocks(inner, ctx)}</aside>')
    if kind == "redline":
        return f'<div class="redline-box" role="note"><p class="rl-title">红线 · {inline(arg)}</p>{render_blocks(inner, ctx)}</div>'
    if kind == "res":
        cards = []
        for l in inner:
            if "|" not in l:
                continue
            title, url, desc = (p.strip() for p in (l.split("|", 2) + ["", ""])[:3])
            shown = re.sub(r"^https?://", "", url)
            shown = (shown[:58] + "…") if len(shown) > 60 else shown
            cards.append(f'<a class="res" href="{attr(url)}" target="_blank" rel="noopener"><b>{esc(title)}</b>'
                         f'<span class="res-url">{esc(shown)}</span><span class="res-desc">{esc(desc)}</span></a>')
        return '<div class="res-grid">' + "".join(cards) + "</div>"
    if kind == "xmas":
        return (f'<div class="xmas-card" role="note"><p class="xc-title">{HOLLY}{inline(arg)}</p>{SEAL}'
                f'<div class="xc-body">{render_blocks(inner, ctx)}</div></div>')
    if kind == "note":
        return f'<div class="note-box"><p class="nb-title">{inline(arg)}</p>{render_blocks(inner, ctx)}</div>'
    if kind == "tldr":
        return f'<div class="tldr"><span class="tldr-k">一句话读懂</span>{render_blocks(inner, ctx)}</div>'
    if kind == "keys":
        items = []
        for l in inner:
            if "|" in l:
                k, v = l.split("|", 1)
                items.append(f'<div class="key"><strong>{esc(k.strip())}</strong><span>{inline(v.strip())}</span></div>')
        return '<div class="keys">' + "".join(items) + "</div>"
    if kind == "html":
        return "\n".join(inner)
    if kind == "qa":
        parts = [p.strip() for p in arg.split("|")]
        st, q, title, who, raw = (parts + [""] * 5)[:5]
        return (f'<div class="qa" data-status="{st}"><div class="qa-head"><span class="qa-no">{esc(q)}</span>'
                f'<span class="qa-badge s-{st}">{STATUS[st]}</span><span class="qa-who">{esc(who)}</span></div>'
                f'<p class="qa-q">{inline(title)}</p><div class="qa-body">{render_blocks(inner, ctx)}</div>'
                '</div>')
    raise ValueError(f"未知块类型 {kind}")


QA_COUNTS = {}


def render_qafilter(ctx):
    c = QA_COUNTS
    total = sum(c.values())
    btns = [f'<button type="button" class="pill is-on" data-qa="all" aria-pressed="true">全部 <i>{total}</i></button>']
    for k in ("onstage", "peer", "editor"):
        btns.append(f'<button type="button" class="pill" data-qa="{k}" aria-pressed="false">{STATUS[k]} <i>{c.get(k, 0)}</i></button>')
    return '<div class="filter-bar" role="group" aria-label="按回答状态筛选">' + "".join(btns) + "</div>"


def render_glossary():
    data = json.loads((SRC / "data/asr_dict.json").read_text(encoding="utf-8"))
    cats = [("all", "全部")] + [(k, f"{k} {v}") for k, v in dict((e["cat"], e["catName"]) for e in data).items()]
    btns = "".join(f'<button type="button" class="pill{" is-on" if k == "all" else ""}" data-cat="{k}" aria-pressed="{"true" if k == "all" else "false"}">{esc(v)}</button>' for k, v in cats)
    rows = []
    for e in data:
        rows.append(f'<tr data-cat="{e["cat"]}"><td class="gl-no">{esc(e["no"])}</td><td>{inline(e["wrong"])}</td>'
                    f'<td class="gl-right">{inline(e["right"])}</td><td class="gl-where">{inline(e["where"])}</td><td>{inline(e["note"])}</td></tr>')
    return ("<!--GLOSSARY-START-->"
            '<div class="glossary" data-glossary="1"><div class="gl-tools">'
            '<label class="gl-search"><span class="sr-only">筛选勘误词典</span>'
            '<input type="search" id="gl-input" placeholder="输入错写、正确写法或时间码，例如 Orca / 00:14:33" autocomplete="off"></label>'
            f'<div class="gl-cats" role="group" aria-label="按类别筛选">{btns}</div>'
            f'<span class="gl-count" aria-live="polite">{len(data)} / {len(data)} 组</span></div>'
            '<div class="table-wrap"><table class="gl-table"><thead><tr><th>#</th><th>ASR 误写 / 易错写法</th><th>正确写法</th><th>出处时间码</th><th>释义与依据</th></tr></thead><tbody>'
            + "".join(rows) + "</tbody></table></div>"
            '<p class="gl-empty" hidden>没有匹配的条目，换个关键词试试。</p></div>'
            "<!--GLOSSARY-END-->")


def render_shengzhi():
    data = json.loads((SRC / "data/shengzhi.json").read_text(encoding="utf-8"))
    rows = "".join(f"<tr><td>{inline(e['wrong'])}</td><td>{inline(e['right'])}</td><td>{inline(e['note'])}</td></tr>" for e in data)
    return ("<!--GLOSSARY-START-->"
            '<div class="table-wrap" data-glossary="1"><table class="table sz-table"><thead><tr><th>自动纪要误写 / 幻觉</th><th>正确写法 / 台上事实</th><th>说明</th></tr></thead><tbody>'
            + rows + "</tbody></table></div><!--GLOSSARY-END-->")


def render_dingtalk():
    data = json.loads((SRC / "data/dingtalk.json").read_text(encoding="utf-8"))
    rows = "".join(f"<tr><td>{inline(e['wrong'])}</td><td>{inline(e['right'])}</td><td>{inline(e['where'])}</td><td>{inline(e['note'])}</td></tr>" for e in data)
    return ("<!--GLOSSARY-START-->"
            '<div class="table-wrap" data-glossary="1"><table class="table sz-table"><thead><tr><th>钉钉听记误写 / 幻觉</th><th>正确写法</th><th>钉钉位置</th><th>说明</th></tr></thead><tbody>'
            + rows + "</tbody></table></div><!--GLOSSARY-END-->")


# ------------------------------------------------------------------ chapters
def parse_front(text):
    m = re.match(r"^---\n(.*?)\n---\n(.*)$", text, re.S)
    meta = {}
    for line in m.group(1).splitlines():
        k, _, v = line.partition(":")
        meta[k.strip()] = v.strip()
    return meta, m.group(2)


def load_chapters():
    chs = []
    for f in sorted((SRC / "chapters").glob("ch*.md")):
        meta, body = parse_front(f.read_text(encoding="utf-8"))
        meta["body"] = body
        meta["roles_list"] = [r for r in meta.get("roles", "").split(",") if r]
        chs.append(meta)
    return chs


def render_chapter(ch, prev, nxt):
    global QA_COUNTS
    QA_COUNTS = {}
    for st in re.findall(r"^:::qa (\w+)", ch["body"], re.M):
        QA_COUNTS[st] = QA_COUNTS.get(st, 0) + 1
    ctx = Ctx(ch["id"])
    body = render_blocks(ch["body"].splitlines(), ctx)
    ch["toc"] = ctx.toc
    roles = "".join(f'<span class="role">{ROLE_NAMES[r]}</span>' for r in ch["roles_list"])
    pager = '<nav class="ch-pager" aria-label="章节翻页">'
    pager += f'<a class="pg-prev" href="#/read/{prev["id"]}" data-go="{prev["id"]}"><small>上一章</small>{esc(prev["short"])}</a>' if prev else "<span></span>"
    pager += f'<a class="pg-next" href="#/read/{nxt["id"]}" data-go="{nxt["id"]}"><small>下一章</small>{esc(nxt["short"])}</a>' if nxt else '<a class="pg-next" href="#/workbench"><small>读完了</small>打开行动工作台</a>'
    pager += "</nav>"
    kicker = f'第 {ch["no"]} 章 · <span class="tc">{esc(ch["time"])}</span> · {esc(ch["dur"])}'
    xbadge = ""
    if ch.get("x"):
        xh = ch.get("xh") or ch["x"].rstrip("/").split("/")[-1]
        xicon = ('<svg class="x-logo" viewBox="0 0 24 24" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>')
        xbadge = f'<a class="sp-x" href="{attr(ch["x"])}" target="_blank" rel="noopener" title="{attr(xh)}" aria-label="嘉宾官方 X {attr(xh)}">{xicon}{esc(xh)}</a>'
    return (f'<article class="chapter" id="{ch["id"]}" data-ch="{ch["id"]}" data-roles="{" ".join(ch["roles_list"])}" aria-labelledby="{ch["id"]}-title">'
            f'<header class="ch-head"><p class="ch-kicker">{kicker}</p><h2 id="{ch["id"]}-title">{esc(ch["title"])}</h2>'
            f'<p class="ch-speaker"><span>{esc(ch["speaker"])}</span>{xbadge}</p><div class="ch-roles">{roles}</div></header>'
            f'<div class="prose">{body}</div>{pager}</article>')


def render_bento(chs):
    cards = []
    for ch in chs:
        thumb = ""
        if ch.get("thumb") in PHOTOS:
            p = PHOTOS[ch["thumb"]]
            thumb = f'<div class="b-thumb"><img src="{p["file"]}" alt="" width="{p["width"]}" height="{p["height"]}" loading="lazy" decoding="async"></div>'
        roles = "".join(f'<span class="role">{ROLE_NAMES[r]}</span>' for r in ch["roles_list"])
        xstar = '<span class="b-xmas" title="圣诞夜彩蛋">✦</span>' if ch["id"] in ("ch00", "ch05", "ch10") else ""
        t0 = ch["time"].split("–")[0].split(" ")[0]
        cards.append(
            f'<a class="bento" href="#/read/{ch["id"]}" data-go="{ch["id"]}" data-roles="{" ".join(ch["roles_list"])}">'
            f'{thumb}<div class="b-body"><div class="b-top"><span class="b-no">{ch["no"]}</span><span class="b-time">{esc(t0 if re.match(r"^\d", t0) else ch["time"])}</span></div>'
            f'<h3>{esc(ch["short"])}{xstar}</h3><p class="b-speaker">{esc(ch["speaker"])}</p><p class="b-hook">{esc(ch["hook"])}</p>'
            f'<div class="b-roles">{roles}</div><div class="b-foot"><span class="b-metric">{esc(ch["metric"])}</span><span class="b-go">精读 →</span></div></div></a>')
    return "\n".join(cards)


def render_rail(chs):
    items = []
    for ch in chs:
        sub = "".join(f'<li><a href="#{hid}" data-sec="{hid}">{esc(t)}</a></li>' for hid, t in ch["toc"])
        items.append(f'<li class="rail-ch" data-ch="{ch["id"]}"><a class="rail-link" href="#/read/{ch["id"]}" data-go="{ch["id"]}"><span>{ch["no"]}</span>{esc(ch["short"])}</a><ol class="rail-sub">{sub}</ol></li>')
    return "\n".join(items)


def render_chips(chs):
    return "".join(f'<a class="chip" href="#/read/{ch["id"]}" data-go="{ch["id"]}"><b>{ch["no"]}</b>{esc(ch["short"])}</a>' for ch in chs)


def cjk(s):
    return len(re.findall(r"[\u4e00-\u9fff]", s))


def visible_text(h):
    h = re.sub(r"<script.*?</script>|<style.*?</style>|<!--.*?-->", "", h, flags=re.S)
    return html.unescape(re.sub(r"<[^>]+>", "", h))


def main():
    chs = load_chapters()
    if len(chs) != 12 or [c["id"] for c in chs] != [f"ch{i:02d}" for i in range(12)]:
        sys.exit(f"章节应为 ch00–ch11 连续 12 章，实际 {[c['id'] for c in chs]}")
    arts = []
    for i, ch in enumerate(chs):
        arts.append(render_chapter(ch, chs[i - 1] if i else None, chs[i + 1] if i + 1 < len(chs) else None))
    tpl = (SRC / "template.html").read_text(encoding="utf-8")
    out = (tpl.replace("{{BENTO}}", render_bento(chs))
              .replace("{{CHAPTERS}}", "\n".join(arts))
              .replace("{{RAIL}}", render_rail(chs))
              .replace("{{CHIPS}}", render_chips(chs))
              .replace("{{PHOTO_COUNT}}", str(len(PHOTOS)))
              .replace("{{BUILD_DATE}}", date.today().isoformat()))
    left = re.findall(r"\{\{[A-Z_]+\}\}", out)
    if left:
        sys.exit(f"模板占位符未替换：{left}")
    (ROOT / "index.html").write_text(out, encoding="utf-8")
    (ROOT / "styles.css").write_text((SRC / "styles.css").read_text(encoding="utf-8"), encoding="utf-8")
    (ROOT / "app.js").write_text((SRC / "app.js").read_text(encoding="utf-8"), encoding="utf-8")
    asr = json.loads((SRC / "data/asr_dict.json").read_text(encoding="utf-8"))
    wb = (SRC / "data_workbench.js").read_text(encoding="utf-8")
    if "/*@@ASR_DICT@@*/" not in wb:
        sys.exit("data_workbench.js 缺少 ASR 词典占位符")
    wb = wb.replace("/*@@ASR_DICT@@*/[]", "/*GLOSSARY-START*/" + json.dumps(asr, ensure_ascii=False) + "/*GLOSSARY-END*/")
    (ROOT / "data_workbench.js").write_text(wb, encoding="utf-8")
    if (SRC / "mark.svg").is_file():
        (ROOT / "mark.svg").write_text((SRC / "mark.svg").read_text(encoding="utf-8"), encoding="utf-8")

    # ---- 统计
    missing = sorted(set(PHOTOS) - set(USED_PHOTOS))
    print("=" * 60)
    print("构建完成：index.html / styles.css / app.js / data_workbench.js")
    print(f"index.html 大小：{len(out.encode('utf-8')) / 1024:.1f} KB")
    total = cjk(visible_text(out))
    chap_total = 0
    for ch, a in zip(chs, arts):
        n = cjk(visible_text(a))
        chap_total += n
        print(f"  {ch['id']} {n:>6,} 字 · 小节 {len(ch['toc']):>2} · {ch['short']}")
    print(f"12 章正文合计：{chap_total:,} 字（CJK 汉字计数）")
    print(f"index.html 全部可见中文：{total:,} 字")
    print(f"实拍图引用：{len(set(USED_PHOTOS))} / {len(PHOTOS)} 张" + (f"，未引用：{missing}" if missing else "，全部引用"))
    if missing:
        sys.exit(1)


if __name__ == "__main__":
    main()
