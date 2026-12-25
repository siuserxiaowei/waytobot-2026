/* WayToBOT 2026 · 深度复盘手册 交互逻辑（零依赖） */
(function () {
  "use strict";
  var KEY = "waytobot-2026:";
  var D = window.WTB_DATA || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(KEY + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) {} }
  };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (res, rej) {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.top = "-1000px";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy") ? res() : rej(); } catch (e) { rej(e); }
      document.body.removeChild(ta);
    });
  }
  function flashBtn(btn, txt) {
    var old = btn.getAttribute("data-label") || btn.textContent;
    btn.setAttribute("data-label", old);
    btn.textContent = txt || "已复制 ✓"; btn.classList.add("is-done");
    setTimeout(function () { btn.textContent = old; btn.classList.remove("is-done"); }, 2000);
  }

  /* ---------------- 主题 ---------------- */
  var THEME_COLOR = { light: "#FAF8F3", sepia: "#F3EBDC", dark: "#0D1020" };
  function setTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    try { localStorage.setItem(KEY + "theme", t); } catch (e) {}
    var m = $('meta[name="theme-color"]'); if (m) m.setAttribute("content", THEME_COLOR[t]);
    $$("[data-theme-set]").forEach(function (b) { var on = b.getAttribute("data-theme-set") === t; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on); });
  }
  $$("[data-theme-set]").forEach(function (b) { b.addEventListener("click", function () { setTheme(b.getAttribute("data-theme-set")); }); });
  setTheme(document.documentElement.getAttribute("data-theme") || "light");

  /* ---------------- 圣诞夜微雪开关 ---------------- */
  var snowBtn = $("#snow-toggle");
  function syncSnow() { if (snowBtn) snowBtn.setAttribute("aria-pressed", document.documentElement.getAttribute("data-snow") !== "off"); }
  if (snowBtn) snowBtn.addEventListener("click", function () {
    var next = document.documentElement.getAttribute("data-snow") === "off" ? "on" : "off";
    document.documentElement.setAttribute("data-snow", next);
    try { localStorage.setItem(KEY + "snow", next); } catch (e) {}
    syncSnow();
  });
  syncSnow();

  /* ---------------- 视图路由 ---------------- */
  var views = $$(".view");
  var chapters = $$(".chapter");
  var current = null;
  function showView(name) {
    views.forEach(function (v) { v.classList.toggle("is-active", v.getAttribute("data-view") === name); });
    document.body.setAttribute("data-view", name);
  }
  function setNav(name) {
    $$("[data-view-link]").forEach(function (a) { a.classList.toggle("is-active", a.getAttribute("data-view-link") === name); });
  }
  function showChapter(id) {
    var el = document.getElementById(id);
    if (!el || !el.classList.contains("chapter")) { id = "ch00"; el = document.getElementById(id); }
    current = el;
    chapters.forEach(function (c) { c.classList.toggle("is-current", c === el); });
    $$(".rail-ch").forEach(function (r) { r.classList.toggle("is-current", r.getAttribute("data-ch") === id); });
    $$(".chip").forEach(function (c) {
      var on = c.getAttribute("data-go") === id;
      c.classList.toggle("is-current", on);
      if (on && c.scrollIntoView && c.parentNode.scrollWidth > c.parentNode.clientWidth) {
        c.parentNode.scrollLeft = c.offsetLeft - 16;
      }
    });
    store.set("last", id);
    setNav(id === "ch11" || id === "ch12" ? "qa" : "reader");
    observeToc();
    return el;
  }
  function route() {
    var h = decodeURIComponent(location.hash || "");
    var m;
    if (!h || h === "#" || h === "#/overview" || h === "#/") { showView("overview"); setNav("overview"); window.scrollTo(0, 0); return; }
    if (h === "#/workbench") { showView("workbench"); setNav("workbench"); window.scrollTo(0, 0); return; }
    if ((m = h.match(/^#\/read\/(ch\d\d)$/))) { showView("reader"); showChapter(m[1]); window.scrollTo(0, 0); return; }
    if ((m = h.match(/^#(ch\d\d)(-s\d+)?$/))) {
      showView("reader"); showChapter(m[1]);
      var t = document.getElementById(h.slice(1));
      if (t) requestAnimationFrame(function () { t.scrollIntoView({ block: "start" }); });
      return;
    }
    if ((m = h.match(/^#(tool-[a-z]+)$/))) {
      showView("workbench"); setNav("workbench");
      var tt = document.getElementById(m[1]);
      if (tt) requestAnimationFrame(function () { tt.scrollIntoView({ block: "start" }); });
      return;
    }
    if (h === "#/read") { showView("reader"); showChapter(store.get("last", "ch00")); window.scrollTo(0, 0); }
  }
  window.addEventListener("hashchange", route);
  route();
  if (!location.hash) { var r0 = $('a[data-view-link="reader"]'); if (r0) r0.setAttribute("href", "#/read/" + store.get("last", "ch00")); }

  /* ---------------- 阅读进度 + 目录联动 ---------------- */
  var bar = $("#progress-bar");
  function onScroll() {
    var p = 0;
    if (document.body.getAttribute("data-view") === "reader" && current) {
      var r = current.getBoundingClientRect();
      var total = current.offsetHeight - window.innerHeight * 0.6;
      p = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
    } else {
      var d = document.documentElement;
      var max = d.scrollHeight - window.innerHeight;
      p = max > 0 ? window.scrollY / max : 0;
    }
    if (bar) bar.style.width = (p * 100).toFixed(2) + "%";
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  var io = null;
  function observeToc() {
    if (!("IntersectionObserver" in window) || !current) return;
    if (io) io.disconnect();
    var links = {};
    $$('.rail-ch[data-ch="' + current.id + '"] .rail-sub a').forEach(function (a) { links[a.getAttribute("data-sec")] = a; });
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && links[en.target.id]) {
          Object.keys(links).forEach(function (k) { links[k].classList.remove("is-active"); });
          links[en.target.id].classList.add("is-active");
        }
      });
    }, { rootMargin: "-80px 0px -70% 0px" });
    $$(".prose > h3", current).forEach(function (h) { io.observe(h); });
  }

  /* ---------------- 角色筛选 ---------------- */
  function applyRole(role) {
    $$(".role-pills .pill").forEach(function (p) { p.classList.toggle("is-on", p.getAttribute("data-role") === role); });
    $$(".bento").forEach(function (b) {
      var rs = (b.getAttribute("data-roles") || "").split(" ");
      b.classList.toggle("is-hidden", role !== "all" && rs.indexOf(role) < 0);
    });
    store.set("role", role);
  }
  $$(".role-pills .pill").forEach(function (p) { p.addEventListener("click", function () { applyRole(p.getAttribute("data-role")); }); });
  applyRole(store.get("role", "all"));

  /* ---------------- Q&A 状态筛选 ---------------- */
  $$("[data-qa]").forEach(function (p) {
    p.addEventListener("click", function () {
      var st = p.getAttribute("data-qa");
      $$("[data-qa]").forEach(function (x) { x.classList.toggle("is-on", x === p); });
      $$(".qa").forEach(function (q) { q.classList.toggle("is-hidden", st !== "all" && q.getAttribute("data-status") !== st); });
    });
  });

  /* ---------------- 勘误词典过滤 ---------------- */
  var glInput = $("#gl-input");
  if (glInput) {
    var glCat = "all";
    var rows = $$(".gl-table tbody tr");
    var cnt = $(".gl-count"), empty = $(".gl-empty");
    var filterGl = function () {
      var q = glInput.value.trim().toLowerCase(); var n = 0;
      rows.forEach(function (tr) {
        var ok = (glCat === "all" || tr.getAttribute("data-cat") === glCat) && (!q || tr.textContent.toLowerCase().indexOf(q) >= 0);
        tr.classList.toggle("is-hidden", !ok); if (ok) n++;
      });
      if (cnt) cnt.textContent = n + " / " + rows.length + " 组";
      if (empty) empty.hidden = n > 0;
    };
    glInput.addEventListener("input", filterGl);
    $$(".gl-cats .pill").forEach(function (p) {
      p.addEventListener("click", function () {
        glCat = p.getAttribute("data-cat");
        $$(".gl-cats .pill").forEach(function (x) { x.classList.toggle("is-on", x === p); });
        filterGl();
      });
    });
  }

  /* ---------------- 代码块复制 ---------------- */
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".copy-btn");
    if (!b) return;
    var pre = b.closest(".code").querySelector("pre");
    copyText(pre.textContent).then(function () { flashBtn(b); }, function () { flashBtn(b, "复制失败"); });
  });

  /* ---------------- 灯箱 ---------------- */
  var lb = $("#lightbox"), lbImg = $("#lb-img"), lbCap = $("#lb-cap"), lbMeta = $("#lb-meta");
  var shots = $$(".chapter [data-lb]");
  var idx = 0, lastFocus = null;
  function lbShow(i) {
    idx = (i + shots.length) % shots.length;
    var btn = shots[idx], img = btn.querySelector("img"), fig = btn.closest("figure");
    var no = fig.querySelector(".ph-no");
    var ch = btn.closest(".chapter");
    lbImg.src = img.getAttribute("src"); lbImg.alt = img.alt;
    lbMeta.textContent = (idx + 1) + " / " + shots.length + " · " + (no ? no.textContent : "") + " · " + (ch ? "第 " + ch.id.slice(2) + " 章" : "");
    lbCap.textContent = img.alt;
  }
  function lbOpen(i) { lastFocus = document.activeElement; lbShow(i); lb.hidden = false; document.body.style.overflow = "hidden"; $(".lb-close", lb).focus(); }
  function lbClose() { lb.hidden = true; document.body.style.overflow = ""; if (lastFocus) lastFocus.focus(); }
  shots.forEach(function (b, i) { b.addEventListener("click", function () { lbOpen(i); }); });
  if (lb) {
    $(".lb-close", lb).addEventListener("click", lbClose);
    $(".lb-prev", lb).addEventListener("click", function () { lbShow(idx - 1); });
    $(".lb-next", lb).addEventListener("click", function () { lbShow(idx + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) lbClose(); });
  }

  /* ---------------- 全文搜索 ---------------- */
  var sm = $("#search-modal"), si = $("#search-input"), sr = $("#search-results");
  var index = null, sel = -1;
  function buildIndex() {
    index = [];
    chapters.forEach(function (ch) {
      var label = "第 " + ch.id.slice(2) + " 章 · " + (ch.querySelector(".ch-head h2") || {}).textContent;
      index.push({ el: ch.querySelector(".ch-head h2"), ch: ch.id, label: label, text: label });
      $$(".prose h3, .prose h4, .prose p, .prose li, .prose td, .qa-q", ch).forEach(function (el) {
        if (el.tagName === "LI" && el.querySelector("p, ul, ol")) return;
        var t = el.textContent.replace(/\s+/g, " ").trim();
        if (t.length > 1) index.push({ el: el, ch: ch.id, label: label, text: t });
      });
    });
  }
  function doSearch() {
    if (!index) buildIndex();
    var q = si.value.trim().toLowerCase();
    sel = -1;
    if (!q) { sr.innerHTML = '<li class="sm-empty">输入关键词，搜索全部 13 章正文、问答与勘误词典。快捷键：/ 打开，Esc 关闭，↑↓ 选择，回车跳转。</li>'; return; }
    var terms = q.split(/\s+/).filter(Boolean);
    var hits = [], seen = {};
    for (var i = 0; i < index.length && hits.length < 40; i++) {
      var it = index[i], low = it.text.toLowerCase();
      if (terms.every(function (t) { return low.indexOf(t) >= 0; })) {
        var key = it.ch + low.slice(0, 60);
        if (seen[key]) continue; seen[key] = 1; hits.push(it);
      }
    }
    if (!hits.length) { sr.innerHTML = '<li class="sm-empty">没有找到「' + esc(q) + '」，换个说法试试（例如：黑板、RPV、A2A、勘误）。</li>'; return; }
    sr.innerHTML = hits.map(function (h, k) {
      var low = h.text.toLowerCase(), p = low.indexOf(terms[0]);
      var s = Math.max(0, p - 36), snip = (s > 0 ? "…" : "") + h.text.slice(s, s + 120) + (h.text.length > s + 120 ? "…" : "");
      var html = esc(snip);
      terms.forEach(function (t) { html = html.replace(new RegExp("(" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"), "<mark>$1</mark>"); });
      return '<li><a href="#" data-k="' + k + '"><b>' + esc(h.label) + "</b><span>" + html + "</span></a></li>";
    }).join("");
    sr._hits = hits;
  }
  function goHit(h) {
    smClose();
    location.hash = "#/read/" + h.ch;
    setTimeout(function () {
      h.el.scrollIntoView({ block: "center" });
      h.el.classList.remove("flash"); void h.el.offsetWidth; h.el.classList.add("flash");
    }, 60);
  }
  function smOpen() { sm.hidden = false; document.body.style.overflow = "hidden"; si.focus(); si.select(); doSearch(); }
  function smClose() { sm.hidden = true; document.body.style.overflow = ""; }
  $("#search-open").addEventListener("click", smOpen);
  $(".sm-close", sm).addEventListener("click", smClose);
  sm.addEventListener("click", function (e) { if (e.target === sm) smClose(); });
  si.addEventListener("input", doSearch);
  sr.addEventListener("click", function (e) {
    var a = e.target.closest("a[data-k]"); if (!a) return;
    e.preventDefault(); goHit(sr._hits[+a.getAttribute("data-k")]);
  });
  si.addEventListener("keydown", function (e) {
    var as = $$("a[data-k]", sr);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault(); if (!as.length) return;
      sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + as.length) % as.length;
      as.forEach(function (a, i) { a.classList.toggle("is-sel", i === sel); });
      as[sel].scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && as.length) {
      e.preventDefault(); goHit(sr._hits[sel >= 0 ? sel : 0]);
    }
  });
  document.addEventListener("keydown", function (e) {
    if (lb && !lb.hidden) {
      if (e.key === "Escape") lbClose();
      else if (e.key === "ArrowLeft") lbShow(idx - 1);
      else if (e.key === "ArrowRight") lbShow(idx + 1);
      return;
    }
    if (!sm.hidden) { if (e.key === "Escape") smClose(); return; }
    var tag = (e.target.tagName || "").toLowerCase();
    if (e.key === "/" && tag !== "input" && tag !== "textarea" && tag !== "select" && !e.target.isContentEditable) { e.preventDefault(); smOpen(); }
  });

  /* ================= 工具 1：选型与预算决策器 ================= */
  (function () {
    var S = D.selector, form = $("#sel-form"), out = $("#sel-out");
    if (!S || !form) return;
    var state = store.get("selector:v1", null) || {};
    S.questions.forEach(function (q) { if (!state[q.id]) state[q.id] = q.def; });
    form.innerHTML = S.questions.map(function (q) {
      return '<fieldset class="sel-q"><legend>' + esc(q.label) + '</legend><div class="opts">' + q.options.map(function (o) {
        return '<label class="opt"><input type="radio" name="' + q.id + '" value="' + o[0] + '"' + (state[q.id] === o[0] ? " checked" : "") + "><span>" + esc(o[1]) + "</span></label>";
      }).join("") + "</div></fieldset>";
    }).join("");
    function compute() {
      var sc = {}; Object.keys(S.candidates).forEach(function (k) { sc[k] = 0; });
      S.rules.forEach(function (r) { if (state[r.q] === r.v) Object.keys(r.add).forEach(function (k) { sc[k] += r.add[k]; }); });
      var order = Object.keys(sc).sort(function (a, b) { return sc[b] - sc[a]; });
      return { sc: sc, order: order };
    }
    function label(qid) { var q = S.questions.filter(function (x) { return x.id === qid; })[0]; var o = q.options.filter(function (x) { return x[0] === state[qid]; })[0]; return o ? o[1] : ""; }
    var lastMd = "";
    function render() {
      var r = compute(), a = r.order[0], b = r.order[1];
      var A = S.candidates[a], B = S.candidates[b];
      var key = [a, b].sort().join("+");
      var combo = S.combos[key] || (A.name + " 为主，" + B.name + " 补位");
      if (state.privacy === "secret" && a !== "local") combo = "数据不出本机：本地小主机必须在方案中";
      var max = Math.max.apply(null, r.order.map(function (k) { return Math.abs(r.sc[k]); }).concat([1]));
      var bars = r.order.map(function (k) {
        var v = r.sc[k], w = Math.max(4, Math.round(Math.abs(v) / max * 100));
        var bad = state.privacy === "secret" && S.candidates[k].cloud;
        return '<div class="bar' + (v < 0 || bad ? " is-bad" : "") + '"><span>' + esc(S.candidates[k].name) + '</span><i><b style="width:' + w + '%"></b></i><span>' + (v > 0 ? "+" : "") + v + "</span></div>";
      }).join("");
      var warn = (S.pitfalls[a] || []).slice(0, 1).concat((S.pitfalls[b] || []).slice(0, 1));
      if (state.privacy === "secret") warn = [S.pitfalls.local[0], "云端方案一律不建议承载绝密数据；只把脱敏后的汇总发给云端 Agent"];
      out.innerHTML =
        '<p class="so-combo">组合推荐 · ' + esc(combo) + "</p>" +
        '<div class="so-main"><h4>' + esc(A.name) + '</h4><span class="so-tag">主推</span><span class="so-pair">搭配：<b>' + esc(B.name) + "</b> · " + esc(B.tag) + "</span></div>" +
        '<p class="so-pair">' + esc(A.tag) + "</p>" +
        '<div class="so-block"><h5>为什么（锚定大会原话）</h5><ul>' + S.reasons[a].map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>" +
        '<div class="so-block so-warn"><h5>红队避坑</h5><ul>' + warn.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>" +
        '<div class="so-budget"><b>预算档位：</b>' + esc(S.budgets[state.budget]) + "<br><b>硬件建议：</b>" + esc(S.hardware[state.privacy]) + "</div>" +
        '<div class="so-block"><h5>六个方案的得分</h5><div class="so-scores">' + bars + "</div></div>" +
        '<div class="tool-actions"><button type="button" class="btn btn-sm" id="sel-copy">复制为 Markdown</button><span class="toast" id="sel-toast" role="status"></span></div>';
      lastMd = "# 我的 Personal Agent 选型（WayToBOT 2026 工作台导出）\n\n" +
        S.questions.map(function (q) { return "- " + q.label + "：" + label(q.id); }).join("\n") +
        "\n\n## 结论\n- 主推：**" + A.name + "**（" + A.tag + "）\n- 搭配：**" + B.name + "**（" + B.tag + "）\n- 组合：" + combo +
        "\n\n## 理由（大会原话）\n" + S.reasons[a].map(function (x) { return "- " + x; }).join("\n") +
        "\n\n## 红队避坑\n" + warn.map(function (x) { return "- " + x; }).join("\n") +
        "\n\n## 预算与硬件\n- " + S.budgets[state.budget] + "\n- " + S.hardware[state.privacy] +
        "\n\n> 规则来自 8 位嘉宾的公开分享，仅供参考；各平台定价与额度以官方为准。\n";
      $("#sel-copy").addEventListener("click", function () {
        var t = $("#sel-toast");
        copyText(lastMd).then(function () { t.textContent = "已复制，可直接粘贴进飞书或笔记"; setTimeout(function () { t.textContent = ""; }, 2000); });
      });
    }
    form.addEventListener("change", function (e) { if (e.target.name) { state[e.target.name] = e.target.value; store.set("selector:v1", state); render(); } });
    render();
  })();

  /* ================= 工具 2：12 岗位 Bot 自查 ================= */
  (function () {
    var B = D.bots, wrap = $("#bots-groups");
    if (!B || !wrap) return;
    var uid = function () { return "b" + Math.random().toString(36).slice(2, 9); };
    function defaults() {
      return { captain: B.captain.name, groups: B.groups.map(function (g) {
        return { id: g.id, name: g.name, bots: g.bots.map(function (n) { return { id: uid(), name: n, checks: B.checks.map(function () { return false; }), pain: 3, hours: 2, owner: "" }; }) };
      }) };
    }
    var st = store.get("bots:v1", null) || defaults();
    function save() { store.set("bots:v1", st); }
    function allBots() { var a = []; st.groups.forEach(function (g) { g.bots.forEach(function (b) { a.push({ g: g, b: b }); }); }); return a; }
    function top2() {
      return allBots().filter(function (x) { return x.b.checks.filter(Boolean).length < 8; })
        .sort(function (x, y) { return (y.b.pain * y.b.hours) - (x.b.pain * x.b.hours) || (x.b.checks.filter(Boolean).length - y.b.checks.filter(Boolean).length); })
        .slice(0, 2).map(function (x) { return x.b.id; });
    }
    function render() {
      var tops = top2();
      $("#bots-captain").innerHTML = "<b>入口 · " + esc(st.captain) + "</b><span>" + esc(B.captain.role) + "</span>";
      var tl = allBots().filter(function (x) { return tops.indexOf(x.b.id) >= 0; });
      $("#bots-top").innerHTML = tl.length ? "建议先落地：" + tl.map(function (x) {
        return "<b>" + esc(x.b.name || "未命名岗位") + "</b>（痛点 " + x.b.pain + " × 每周省 " + x.b.hours + " 小时 = " + (x.b.pain * x.b.hours) + "）";
      }).join("、") + "。0→1 阶段别一口气搭 12 个 Bot。" : "全部岗位都已勾满 8 项，可以上线了。";
      wrap.innerHTML = st.groups.map(function (g, gi) {
        return '<div class="bgroup" data-g="' + gi + '"><div class="bgroup-head"><h4>' + esc(g.name) + '</h4><button type="button" class="btn btn-ghost btn-sm" data-act="add">+ 新增岗位</button></div>' +
          g.bots.map(function (b, bi) {
            var done = b.checks.filter(Boolean).length;
            return '<div class="bot' + (tops.indexOf(b.id) >= 0 ? " is-top" : "") + '" data-b="' + bi + '">' +
              '<div class="bot-row"><input class="bot-name" data-f="name" value="' + esc(b.name) + '" aria-label="岗位名称"><span class="bot-prog">' + done + '/8</span><button type="button" class="bot-del" data-act="del" aria-label="删除岗位">×</button></div>' +
              '<div class="bot-meta"><label>痛点（1–5）<select data-f="pain">' + [1, 2, 3, 4, 5].map(function (n) { return "<option" + (n === +b.pain ? " selected" : "") + ">" + n + "</option>"; }).join("") + "</select></label>" +
              '<label>每周省工时<input type="number" min="0" max="80" step="0.5" data-f="hours" value="' + esc(b.hours) + '"></label>' +
              '<label>负责人<input data-f="owner" value="' + esc(b.owner) + '" placeholder="可选"></label></div>' +
              '<ul class="bot-checks">' + B.checks.map(function (c, ci) {
                return '<li><label><input type="checkbox" data-c="' + ci + '"' + (b.checks[ci] ? " checked" : "") + "><span>" + esc(c) + "</span></label></li>";
              }).join("") + "</ul></div>";
          }).join("") + "</div>";
      }).join("");
    }
    function locate(el) {
      var g = el.closest(".bgroup"), b = el.closest(".bot");
      return { g: g ? st.groups[+g.getAttribute("data-g")] : null, b: b && g ? st.groups[+g.getAttribute("data-g")].bots[+b.getAttribute("data-b")] : null, bi: b ? +b.getAttribute("data-b") : -1 };
    }
    wrap.addEventListener("change", function (e) {
      var t = e.target, L = locate(t); if (!L.b) return;
      if (t.hasAttribute("data-c")) L.b.checks[+t.getAttribute("data-c")] = t.checked;
      else if (t.getAttribute("data-f") === "pain") L.b.pain = +t.value;
      else if (t.getAttribute("data-f") === "hours") L.b.hours = Math.max(0, +t.value || 0);
      else if (t.getAttribute("data-f")) L.b[t.getAttribute("data-f")] = t.value;
      save(); render();
    });
    wrap.addEventListener("input", function (e) {
      var t = e.target, L = locate(t);
      if (L.b && (t.getAttribute("data-f") === "name" || t.getAttribute("data-f") === "owner")) { L.b[t.getAttribute("data-f")] = t.value; save(); }
    });
    wrap.addEventListener("click", function (e) {
      var t = e.target.closest("[data-act]"); if (!t) return;
      var L = locate(t);
      if (t.getAttribute("data-act") === "add" && L.g) L.g.bots.push({ id: uid(), name: "新岗位", checks: B.checks.map(function () { return false; }), pain: 3, hours: 1, owner: "" });
      if (t.getAttribute("data-act") === "del" && L.g && L.bi >= 0) { if (!confirm("删除这个岗位？")) return; L.g.bots.splice(L.bi, 1); }
      save(); render();
    });
    function toMd() {
      var tops = top2(), lines = ["# 我的 Bot 公司自查清单（WayToBOT 2026 工作台导出）", "", "入口：" + st.captain, "", "## 优先上线（痛点 × 工时 Top 2）"];
      allBots().filter(function (x) { return tops.indexOf(x.b.id) >= 0; }).forEach(function (x) {
        var miss = B.checks.filter(function (c, i) { return !x.b.checks[i]; });
        lines.push("- [ ] " + x.b.name + " —— 已完成 " + (8 - miss.length) + "/8" + (miss.length ? "：缺 " + miss.join("、") : ""));
      });
      lines.push("", "## 全部岗位");
      st.groups.forEach(function (g) {
        lines.push("### " + g.name);
        g.bots.forEach(function (b) {
          var n = b.checks.filter(Boolean).length;
          lines.push("- [" + (n === 8 ? "x" : " ") + "] " + b.name + " " + n + "/8 · 痛点 " + b.pain + " · 每周省 " + b.hours + " 小时" + (b.owner ? " · 负责人 " + b.owner : ""));
        });
      });
      lines.push("", "> 防幻觉三件套：HTML 给人看 · Markdown 给下一棒 · Excel 留过程（Zack，02:41:42）");
      return lines.join("\n") + "\n";
    }
    var toast = $("#bots-toast");
    function say(t) { toast.textContent = t; setTimeout(function () { toast.textContent = ""; }, 2000); }
    $("#bots-export").addEventListener("click", function () { copyText(toMd()).then(function () { say("已复制 Markdown 清单"); }); });
    $("#bots-download").addEventListener("click", function () {
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([toMd()], { type: "text/markdown;charset=utf-8" }));
      a.download = "waytobot-2026-bot-checklist.md"; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); say("已下载");
    });
    $("#bots-reset").addEventListener("click", function () { if (confirm("重置为 Zack 默认 12 岗位？当前勾选会被覆盖。")) { st = defaults(); save(); render(); say("已重置"); } });
    $("#bots-clear").addEventListener("click", function () { if (confirm("确定清空全部岗位与勾选？此操作不可撤销。")) { st.groups.forEach(function (g) { g.bots = []; }); save(); render(); say("已清空"); } });
    render();
  })();

  /* ================= 工具 3：Prompt & Skill 模板库 ================= */
  (function () {
    var P = D.prompts, grid = $("#pr-grid"), bar = $("#pr-filter");
    if (!P || !grid) return;
    var copied = store.get("prompts:v1", {}) || {};
    var whos = [];
    P.items.forEach(function (it) { if (whos.indexOf(it.who) < 0) whos.push(it.who); });
    bar.innerHTML = '<button type="button" class="pill is-on" data-who="all">全部 <i>' + P.items.length + "</i></button>" + whos.map(function (w) {
      return '<button type="button" class="pill" data-who="' + esc(w) + '">' + esc(w) + " <i>" + P.items.filter(function (x) { return x.who === w; }).length + "</i></button>";
    }).join("");
    grid.innerHTML = P.items.map(function (it, i) {
      return '<article class="pr-card" data-who="' + esc(it.who) + '" data-i="' + i + '">' +
        (copied[it.id] ? '<span class="pr-done">已复制</span>' : "") +
        "<h4>" + esc(it.title) + '</h4><p class="pr-src"><span>' + esc(it.who) + "</span>" + (/^\d/.test(it.src) ? '<span class="tc">' + esc(it.src) + "</span>" : "<span>· " + esc(it.src) + "</span>") + "</p>" +
        '<p class="pr-use">' + esc(it.use) + "</p>" +
        "<details" + (i < 2 ? " open" : "") + "><summary>模板正文</summary><pre>" + esc(it.body) + "</pre></details>" +
        '<div class="pr-foot"><button type="button" class="btn btn-sm" data-copy="' + i + '">一键复制</button><span class="toast"></span></div></article>';
    }).join("") + '<p class="wb-note">所有模板均为编委根据现场原话整理，不是嘉宾原文；【】内为需要替换的变量。</p>';
    bar.addEventListener("click", function (e) {
      var p = e.target.closest("[data-who]"); if (!p) return;
      var w = p.getAttribute("data-who");
      $$("[data-who]", bar).forEach(function (x) { x.classList.toggle("is-on", x === p); });
      $$(".pr-card", grid).forEach(function (c) { c.classList.toggle("is-hidden", w !== "all" && c.getAttribute("data-who") !== w); });
    });
    grid.addEventListener("click", function (e) {
      var b = e.target.closest("[data-copy]"); if (!b) return;
      var it = P.items[+b.getAttribute("data-copy")], card = b.closest(".pr-card");
      copyText(it.body).then(function () {
        flashBtn(b);
        copied[it.id] = Date.now(); store.set("prompts:v1", copied);
        if (!card.querySelector(".pr-done")) card.insertAdjacentHTML("afterbegin", '<span class="pr-done">已复制</span>');
      }, function () { flashBtn(b, "复制失败"); });
    });
  })();

  onScroll();
})();
