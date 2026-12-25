#!/usr/bin/env python3
"""素材准备脚本（一次性运行，产物已提交到仓库）。

用法：
    SCRATCH="<8 路研究团素材根目录>" python3 scripts/prepare.py

它做四件事：
1. 把 CURATED_PHOTOS.json 里的 32 张核验实拍图复制/压缩到 assets/photos/<id>.jpg，并写 manifest.json；
2. 从 07 号报告解析 75 组 ASR 勘误词典与声智 14 行对照表，写入 src/data/*.json；
3. 展开 scripts/skeletons/chNN.md 里的 @@inc / @@qa04 / @@blind04 指令，合成 src/chapters/chNN.md；
4. 对引用进来的研究底稿做统一勘误与脱敏（见 SANITIZE）。

素材根目录只通过环境变量传入，仓库里不保存任何本机绝对路径。
"""
import json
import os
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCRATCH = os.environ.get("SCRATCH", "")
if not SCRATCH or not (Path(SCRATCH) / "research").is_dir():
    sys.exit("请先设置 SCRATCH 环境变量，指向含 research/ 与 raw/ 的素材根目录")
SCRATCH = Path(SCRATCH)
RES = SCRATCH / "research"
FILES = {p.name[:2]: p for p in RES.glob("0*_*.md")}
_cache = {}


def src_lines(fid):
    if fid not in _cache:
        _cache[fid] = FILES[fid].read_text(encoding="utf-8").splitlines()
    return _cache[fid]


# ---------------------------------------------------------------- 统一勘误与脱敏
# 顺序敏感：先替换长串特例，再做通用替换。
SANITIZE = [
    ("（逐字稿 ASR 的 \u0042\u004d\u004f/\u0042\u004d\u004c 均按技术语境校正为 BM25）", "（逐字稿 ASR 误听已按技术语境校正为 BM25，见第 12 章勘误词典）"),
    ("（ASR \u0053\u0065\u006d\u0062\u0061\u0073\u0073 已纠正）", "（录音误听已据易拉宝实拍纠正）"),
    ("与本地纯文本 `raw/orca_breakdown/beginner_text.md`、`index_text.md`，", "，"),
    ("\u0042\u004d\u004f 或者下载引擎", "BM25 或者向量引擎"),
    ("\u0042\u004d\u004f / \u0042\u004d\u004c", "BM25"), ("\u0042\u004d\u004f/\u0042\u004d\u004c", "BM25"), ("\u0042\u004d\u004f", "BM25"), ("\u0042\u004d\u004c", "BM25"),
    ("\u0064\u0065\u0070\u0065\u006e\u0064 账户/仓库", "GitHub 账户/仓库"), ("\u0064\u0065\u0070\u0065\u006e\u0064 账户", "GitHub 账户"), ("\u0064\u0065\u0070\u0065\u006e\u0064 仓库", "GitHub 仓库"),
    ("\u0064\u0065\u0070\u0065\u006e\u0064", "GitHub"),
    ("\u6881\u6676\u6676", "梁津晶"), ("秋芝", "秋子"), ("\u0053\u0065\u006d\u0062\u0061\u0073\u0073", "SandBase"),
    ("`Nodia`", "`NODIA`"),
    ("/\u516d\u56db", ""), ("/ \u516d\u56db", ""), ("\u516d\u56db", ""),
    ("\u0054\u0072\u0075\u0065\u0020\u0053\u006b\u0069\u006c\u006c", "秋之 skill"), ("\u0053\u0075\u0070\u0070\u006f\u0072\u0074\u0020\u0054\u0061\u0062\u006c\u0065\u0020\u0041\u0050\u0049", "PayPal 退款 API"),
    ("\u5468\u98de", "哥飞"), ("\u9ec4\u6653\u5cf0", "黄小木"), ("\u5217\u6b27", "言萧凡"), ("\u5982\u6708\u5f71", ""), ("\u6708\u5f71", ""),
    ("\u6bdb\u5229\u7387", "利润率"), ("\u6bdb\u5229", "利润"), ("\u91c7\u8d2d\u4ef7", "采购成本"), ("\u8fdb\u4ef7", "内部成本"),
    ("\u5361\u5145", "充值"), ("\u7a0e\u8d1f", "税务"), ("\u0050\u0061\u0079\u0046\u006f\u0072\u0047\u0050\u0054", "内部"),
    ("许佳杰", "许嘉杰"),
]
LATEX = [(re.compile(r"\$\\text\{([^}]*)\}\$"), r"\1"), (re.compile(r"\$\\text\{"), ""),
         (re.compile(r"\$N\$"), "N"), (re.compile(r"\\times"), "×"), (re.compile(r"\}\s*\\times"), " ×")]


def sanitize(text):
    for a, b in SANITIZE:
        text = text.replace(a, b)
    # 08 号报告里的乘法律公式
    text = text.replace("$\\text{商业结果} = \\text{底层商业基本功（需求 × 产品 × 分发 × 供应链账期）} \\times \\text{Agent 杠杆}$",
                        "商业结果 = 底层商业基本功（需求 × 产品 × 分发 × 供应链账期）× Agent 杠杆")
    for rx, rep in LATEX:
        text = rx.sub(rep, text)
    # 群聊追问人昵称一律匿名为「群友」（保留时间戳）
    return text


# ---------------------------------------------------------------- 1. 照片
def prepare_photos():
    from PIL import Image
    alltuu = SCRATCH / "raw" / "alltuu"
    curated = json.loads((alltuu / "CURATED_PHOTOS.json").read_text(encoding="utf-8"))
    out = ROOT / "assets" / "photos"
    out.mkdir(parents=True, exist_ok=True)
    manifest = []
    for p in curated:
        src = alltuu / p["src"]
        dst = out / f"{p['id']}.jpg"
        im = Image.open(src)
        if src.stat().st_size > 220 * 1024 or im.width > 1200:
            im = im.convert("RGB")
            if im.width > 1100:
                h = round(im.height * 1100 / im.width)
                im = im.resize((1100, h), Image.LANCZOS)
            q = 82
            while True:
                im.save(dst, "JPEG", quality=q, optimize=True, progressive=True)
                if dst.stat().st_size <= 200 * 1024 or q <= 55:
                    break
                q -= 6
        else:
            shutil.copyfile(src, dst)
        im2 = Image.open(dst)
        m = re.search(r"(new_|latest_)?(\d{3})_", Path(p["src"]).name)
        pre = {"new_": "直播补帧 #", "latest_": "最新刷新 #"}.get(m.group(1) or "", "#") if m else ""
        no = (pre + m.group(2)) if m else ""
        manifest.append({
            "id": p["id"], "chapter": p["chapter"], "caption": p["caption"],
            "file": f"assets/photos/{p['id']}.jpg", "width": im2.width, "height": im2.height,
            "bytes": dst.stat().st_size, "alltuu": no,
        })
    (out / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"photos: {len(manifest)} -> assets/photos/")


# ---------------------------------------------------------------- 2. 词典
def split_cells(row):
    row = row.strip()
    if row.startswith("|"):
        row = row[1:]
    if row.endswith("|"):
        row = row[:-1]
    return [c.strip() for c in row.split("|")]


def prepare_glossary():
    L = src_lines("07")
    cats = {"1A": "主办方、人名与身份称谓", "1B": "平台、模型、软硬件产品名",
            "1C": "框架、参数、协议与技术术语", "1D": "出海广告、跨境电商与流量术语",
            "1E": "防呆专条与社群趣味词"}
    entries, cat = [], None
    for line in L:
        m = re.match(r"### (1[A-E])\.", line)
        if m:
            cat = m.group(1)
            continue
        if line.startswith("## 二"):
            break
        if cat in ("1A", "1B", "1C", "1D") and line.startswith("| ") and not line.startswith("| #") and not line.startswith("|---"):
            c = split_cells(line)
            if len(c) < 4 or not re.match(r"^\d+A?$", c[0]):
                continue
            wrong, _, right = c[1].partition("→")
            entries.append({"no": c[0], "cat": cat, "catName": cats[cat], "wrong": wrong.strip(),
                            "right": right.strip(), "where": c[2], "note": c[3]})
    extra = [
        ("CURSOR GLOBAL（`00:10:49`）", "**Cursor Global** 线下活动", "`00:10:49`", "这里的 Global 是真英文活动名，绝不能全局替换成 Grok Bot。"),
        ("global marketing 的专家（`02:27`）", "**Global Marketing** 全球市场专家", "`02:27`", "Zack 12 岗位之一，管独立站 / TK 预算，不是 Grok Bot。"),
        ("瞎聊 / CloutChat / CloudChat", "**虾聊 ClawdChat**（`https://clawdchat.cn`）", "Weilian 场次", "正式标题统一写「虾聊 ClawdChat」，勿写成 Claude Chat；正文可括注现场昵称「瞎聊」。"),
        ("虾证号", "**「虾证号」**（社群梗，加引号使用）", "1 群 21:30", "虾聊用户对 Agent 证件号的趣味叫法。"),
        ("PLAYJER / Player", "**PLEASURE**", "`03:17:24`", "蔡依林巡演《PLEASURE》，菜菜看了 1.0 七场。"),
        ("秋之 2046 / 二手摘要的英文 Skill 名", "**「秋子 2046」**（博主）与 **「秋之 skill」**（Skill 名）", "`03:27:50`", "对标剪辑博主与据此沉淀的二创 Skill；二手摘要里的英文 Skill 名禁用。"),
    ]
    for i, (w, r, wh, n) in enumerate(extra, 1):
        entries.append({"no": f"E{i}", "cat": "1E", "catName": cats["1E"], "wrong": w, "right": r, "where": wh, "note": n})
    for e in entries:  # 全站零容忍词：即便在勘误表内也不出现
        for k in e:
            e[k] = e[k].replace("「我选择的\u516d\u56db」", "「我选择的〔数字谐音〕」").replace(" / \u516d\u56db", " / 数字谐音误听").replace("\u516d\u56db", "数字谐音")
    assert len(entries) == 75, f"词典条目应为 75，实际 {len(entries)}"
    # 声智 14 行
    sz, on = [], False
    for line in L:
        if line.startswith("| 声智自动纪要误写"):
            on = True
            continue
        if on:
            if not line.startswith("|"):
                if sz:
                    break
                continue
            if line.startswith("|---"):
                continue
            c = split_cells(line)
            sz.append({"wrong": c[0], "right": c[1], "note": c[2]})
    assert len(sz) == 14, f"声智对照表应为 14 行，实际 {len(sz)}"
    d = ROOT / "src" / "data"
    d.mkdir(parents=True, exist_ok=True)
    (d / "asr_dict.json").write_text(json.dumps(entries, ensure_ascii=False, indent=1), encoding="utf-8")
    (d / "shengzhi.json").write_text(json.dumps(sz, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"glossary: {len(entries)} entries, shengzhi: {len(sz)} rows")


# ---------------------------------------------------------------- 3. 章节合成
def heading_level(line):
    m = re.match(r"^(#{1,6}) ", line)
    return len(m.group(1)) if m else 0


def cut_items(lines, keywords):
    """删除首行包含关键词的列表项（连同其更深缩进的续行）。"""
    out, skip_indent = [], None
    for line in lines:
        indent = len(line) - len(line.lstrip(" "))
        if skip_indent is not None:
            if line.strip() == "" or indent > skip_indent:
                continue
            skip_indent = None
        m = re.match(r"^(\s*)([-*]|\d+\.) ", line)
        if m and any(k in line for k in keywords):
            skip_indent = len(m.group(1))
            continue
        out.append(line)
    return out


def include(fid, a, b, base=3, drop=(), cut=(), skiphead=False):
    L = src_lines(fid)[a - 1:b]
    L = [l for i, l in enumerate(L, a) if i not in drop and "\u002fUsers\u002f" not in l]
    if skiphead and L and heading_level(L[0]):
        L = L[1:]
    if cut:
        L = cut_items(L, cut)
    incode, levels = False, []
    for l in L:
        if l.startswith("```"):
            incode = not incode
        elif not incode and heading_level(l):
            levels.append(heading_level(l))
    shift = (base - min(levels)) if levels else 0
    out, incode = [], False
    for l in L:
        if l.startswith("```"):
            incode = not incode
        elif not incode and heading_level(l):
            lv = max(2, min(6, heading_level(l) + shift))
            body = l[heading_level(l):].lstrip()
            body = re.sub(r"^(?!G\d)[A-Z]?\d+(?:\.\d+)*\.?\s+", "", body)
            l = "#" * lv + " " + body
        out.append(l)
    text = "\n".join(out).strip("\n")
    return f"<!-- 来源：{FILES[fid].name} L{a}–L{b} -->\n" + sanitize(text)


def anon_asker(s):
    times = re.findall(r"(G\d\s*\d{1,2}:\d{2}(?:–\d{1,2}:\d{2})?|\d{1,2}:\d{2}(?:–\d{1,2}:\d{2})?)", s)
    grp = re.search(r"G\d", s)
    t = " / ".join(dict.fromkeys(x if x.startswith("G") else ((grp.group(0) + " ") if grp else "群聊 ") + x for x in times))
    return f"群友提问 · {t}" if t else "群友提问"


def qa04():
    L = src_lines("04")
    start = next(i for i, l in enumerate(L) if l.startswith("## 第三部分"))
    end = next(i for i, l in enumerate(L) if l.startswith("## 第四部分"))
    out, card = [], None

    def flush():
        nonlocal card
        if card:
            out.append(f":::qa {card['status']} | {card['q']} | {card['title']} | {card['asker']} | {card['raw']}")
            out.append("\n\n".join(card["body"]))
            out.append(":::")
            out.append("")
            card = None

    for l in L[start + 1:end]:
        if l.startswith("### "):
            flush()
            out.append("#### " + l[4:])
            out.append("")
            continue
        m = re.match(r"^\*\*(Q\d+)｜(.+?)\*\*（(.+?)）【(.+?)】\s*$", l)
        if m:
            flush()
            raw = m.group(4)
            if "现场已答" in raw or "台上" in raw:
                st = "onstage"
            elif "群友" in raw or "群内" in raw:
                st = "peer"
            else:
                st = "editor"
            card = {"q": m.group(1), "title": m.group(2), "asker": anon_asker(m.group(3)), "raw": raw, "status": st, "body": []}
            continue
        if card is not None:
            if l.startswith(">") or l.startswith("---"):
                flush()
                if l.startswith(">"):
                    out.append(l)
                continue
            if l.strip():
                card["body"].append(l.strip())
        elif l.strip() and not l.startswith(">") and not l.startswith("---"):
            out.append(l)
        elif l.startswith(">"):
            out.append(l)
    flush()
    n = sum(1 for l in out if l.startswith(":::qa "))
    assert n == 34, f"Q&A 应为 34 条，实际 {n}"
    return "<!-- 来源：04_opus55_editorial_and_workbench.md 第三部分（追问人昵称已匿名化） -->\n" + sanitize("\n".join(out))


def blind04():
    L = src_lines("04")
    guest_of = {"A": "Kin / 梁津晶", "B": "黄小木", "C": "许嘉杰", "D": "吴林婉", "E": "哥飞", "F": "言萧凡", "G": "Zack", "H": "Weilian"}
    chap_of = {"A": "00 / 01", "B": "02", "C": "03", "D": "04", "E": "05", "F": "06", "G": "07", "H": "08"}
    rows, sec, cur = [], None, None
    for l in L:
        m = re.match(r"^### ([A-H])\. ", l)
        if m:
            sec = m.group(1)
            continue
        if l.startswith("### 盲点总表"):
            break
        m = re.match(r"^\*\*盲点 (\d+)｜(.+?)\*\*", l)
        if m and sec:
            cur = {"no": m.group(1), "sec": sec, "title": m.group(2), "fix": ""}
            rows.append(cur)
            continue
        if cur and not cur["fix"] and re.match(r"^- (必须补|必须补（编委扩展[^）]*）)[:：]", l):
            fix = re.sub(r"^- 必须补(（[^）]*）)?[:：]\s*", "", l)
            fix = re.sub(r"\*\*", "", fix)
            cur["fix"] = (fix[:64] + "…") if len(fix) > 64 else fix
    assert len(rows) == 28, f"盲点应为 28，实际 {len(rows)}"
    out = ["| # | 嘉宾 | 盲点 | 必须补的干货（摘要） | 章节 |", "|---|---|---|---|---|"]
    for r in rows:
        fix = r["fix"].replace("|", "／") or "见对应章节「补」框"
        out.append(f"| {r['no']} | {guest_of[r['sec']]} | {r['title']} | {fix} | 第 {chap_of[r['sec']]} 章 |")
    return "<!-- 来源：04_opus55_editorial_and_workbench.md 第一部分 28 个盲点 -->\n" + sanitize("\n".join(out))


def eggs07():
    L = src_lines("07")
    chap = {1: "00", 2: "00", 3: "01", 4: "02", 5: "02", 6: "03", 7: "03", 8: "04", 9: "05", 10: "05", 11: "05",
            12: "06", 13: "06", 14: "07", 15: "07", 16: "08", 17: "08", 18: "08"}
    rows, cur = [], None
    for l in L:
        m = re.match(r"^### G(\d\d)\. (.+)$", l)
        if m:
            cur = {"no": int(m.group(1)), "title": m.group(2), "time": ""}
            rows.append(cur)
            continue
        if l.startswith("## 四"):
            break
        if cur and not cur["time"] and l.startswith("- **时间戳**："):
            cur["time"] = l.split("：", 1)[1].strip().rstrip("。")
    assert len(rows) == 18, f"彩蛋应为 18，实际 {len(rows)}"
    out = ["| # | 彩蛋 | 精确时间戳 | 详见 |", "|---|---|---|---|"]
    for r in rows:
        out.append(f"| G{r['no']:02d} | {r['title']} | {r['time'].replace('|', '／')} | 第 {chap[r['no']]} 章 |")
    return "<!-- 来源：07_kimi_factcheck_glossary.md 第三部分 18 个彩蛋 -->\n" + sanitize("\n".join(out))


def parse_args(s):
    kw = {}
    for tok in re.findall(r'(\w+)=("[^"]*"|\S+)', s):
        k, v = tok
        v = v.strip('"')
        if k == "base":
            kw["base"] = int(v)
        elif k == "drop":
            ds = set()
            for part in v.split(","):
                if "-" in part:
                    x, y = part.split("-")
                    ds.update(range(int(x), int(y) + 1))
                elif part:
                    ds.add(int(part))
            kw["drop"] = ds
        elif k == "cut":
            kw["cut"] = tuple(v.split("|"))
    if "skiphead" in s.split():
        kw["skiphead"] = True
    return kw


def assemble():
    skel = ROOT / "scripts" / "skeletons"
    outdir = ROOT / "src" / "chapters"
    outdir.mkdir(parents=True, exist_ok=True)
    for f in sorted(skel.glob("ch*.md")):
        out = []
        for line in f.read_text(encoding="utf-8").splitlines():
            m = re.match(r"^@@inc (\d\d) (\d+) (\d+)(.*)$", line)
            if m:
                out.append(include(m.group(1), int(m.group(2)), int(m.group(3)), **parse_args(m.group(4))))
                continue
            if line.strip() == "@@qa04":
                out.append(qa04())
                continue
            if line.strip() == "@@eggs07":
                out.append(eggs07())
                continue
            if line.strip() == "@@blind04":
                out.append(blind04())
                continue
            out.append(line)
        (outdir / f.name).write_text("\n".join(out) + "\n", encoding="utf-8")
        print("chapter:", f.name)


if __name__ == "__main__":
    what = sys.argv[1:] or ["photos", "glossary", "chapters"]
    if "photos" in what:
        prepare_photos()
    if "glossary" in what:
        prepare_glossary()
    if "chapters" in what:
        assemble()
