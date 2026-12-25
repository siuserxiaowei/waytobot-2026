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
  function escRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function num(v, d) { var n = Number(v); return isFinite(n) ? n : d; }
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
    if (btn._flashT) clearTimeout(btn._flashT);
    btn.textContent = txt || "已复制 ✓"; btn.classList.add("is-done");
    btn._flashT = setTimeout(function () { btn.textContent = old; btn.classList.remove("is-done"); }, 2000);
  }
  function focusEl(el) { if (el && el.focus) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } } }
  function trapTab(e, box) {
    if (e.key !== "Tab" || !box) return;
    var list = $$('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])', box).filter(function (el) {
      return el.getClientRects().length > 0;
    });
    if (!list.length) { e.preventDefault(); return; }
    var first = list[0], last = list[list.length - 1];
    if (e.shiftKey && (document.activeElement === first || !box.contains(document.activeElement))) { e.preventDefault(); focusEl(last); }
    else if (!e.shiftKey && (document.activeElement === last || !box.contains(document.activeElement))) { e.preventDefault(); focusEl(first); }
  }

  /* ---------------- 主题 ---------------- */
  var THEME_COLOR = { light: "#FAF8F3", sepia: "#F3EBDC", dark: "#0D1020" };
  function setTheme(t) {
    if (!THEME_COLOR[t]) t = "dark";
    document.documentElement.setAttribute("data-theme", t);
    try { localStorage.setItem(KEY + "theme", t); } catch (e) {}
    var m = $('meta[name="theme-color"]'); if (m) m.setAttribute("content", THEME_COLOR[t]);
    $$("[data-theme-set]").forEach(function (b) { var on = b.getAttribute("data-theme-set") === t; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
  }
  $$("[data-theme-set]").forEach(function (b) { b.addEventListener("click", function () { setTheme(b.getAttribute("data-theme-set")); }); });
  setTheme(document.documentElement.getAttribute("data-theme") || "dark");

  /* ---------------- 圣诞夜微雪开关 ---------------- */
  var snowBtn = $("#snow-toggle");
  function syncSnow() {
    var on = document.documentElement.getAttribute("data-snow") !== "off";
    if (snowBtn) {
      snowBtn.setAttribute("aria-pressed", on ? "true" : "false");
      snowBtn.title = on ? "关闭圣诞夜微雪（当前已开启）" : "开启圣诞夜微雪（当前已关闭）";
    }
  }
  if (snowBtn) snowBtn.addEventListener("click", function () {
    var next = document.documentElement.getAttribute("data-snow") === "off" ? "on" : "off";
    document.documentElement.setAttribute("data-snow", next);
    try { localStorage.setItem(KEY + "snow", next); } catch (e) {}
    syncSnow();
  });
  syncSnow();

  /* ---------------- 弹层与滚动锁 ---------------- */
  var lb = $("#lightbox"), sm = $("#search-modal"), td = $("#toc-drawer"), tBackdrop = $("#toc-backdrop"), backTop = $("#back-top");
  function anyOpen() { return (lb && !lb.hidden) || (sm && !sm.hidden) || (td && !td.hidden); }
  function syncBodyLock() {
    var open = anyOpen();
    document.documentElement.classList.toggle("is-locked", open);
    document.body.style.overflow = open ? "hidden" : "";
    if (backTop && open) backTop.hidden = true;
  }

  /* ---------------- 视图路由 ---------------- */
  var views = $$(".view");
  var chapters = $$(".chapter");
  var current = null, pendingEl = null;
  function showView(name) {
    views.forEach(function (v) { v.classList.toggle("is-active", v.getAttribute("data-view") === name); });
    document.body.setAttribute("data-view", name);
  }
  function setNav(name) {
    $$("[data-view-link]").forEach(function (a) {
      var on = a.getAttribute("data-view-link") === name;
      a.classList.toggle("is-active", on);
      if (on && a.closest(".nav-group")) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }
  function showChapter(id) {
    var el = document.getElementById(id);
    if (!el || !el.classList.contains("chapter")) { id = "ch00"; el = document.getElementById(id); }
    if (!el) return null;
    current = el;
    chapters.forEach(function (c) { c.classList.toggle("is-current", c === el); });
    $$(".rail-ch").forEach(function (r) { r.classList.toggle("is-current", r.getAttribute("data-ch") === id); });
    $$(".chip").forEach(function (c) {
      var on = c.getAttribute("data-go") === id;
      c.classList.toggle("is-current", on);
      if (on) c.setAttribute("aria-current", "true"); else c.removeAttribute("aria-current");
      if (on && c.parentNode) {
        requestAnimationFrame(function () {
          var p = c.parentNode;
          if (p && p.scrollWidth > p.clientWidth) {
            p.scrollLeft = Math.max(0, c.offsetLeft - p.clientWidth / 2 + c.offsetWidth / 2);
          }
        });
      }
    });
    var rNav = $('a[data-view-link="reader"]');
    if (rNav) rNav.setAttribute("href", "#/read/" + id);
    store.set("last", id);
    setNav(id === "ch10" || id === "ch11" ? "qa" : "reader");
    refreshTocLinks();
    updateTocActive(true);
    return el;
  }
  function flashTarget(el) {
    if (!el) return;
    el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
    setTimeout(function () { el.classList.remove("flash"); }, 1900);
  }
  function route() {
    if (td && !td.hidden) closeDrawer(false);
    var h = decodeURIComponent(location.hash || "");
    var m;
    if (!h || h === "#" || h === "#/overview" || h === "#/") { showView("overview"); setNav("overview"); if (!pendingEl) window.scrollTo(0, 0); afterRouteScroll(); return; }
    if (h === "#/workbench" || h === "#/tools") { showView("workbench"); setNav("workbench"); if (!pendingEl) window.scrollTo(0, 0); afterRouteScroll(); return; }
    if ((m = h.match(/^#\/read\/(ch\d\d)$/))) { showView("reader"); showChapter(m[1]); if (!pendingEl) window.scrollTo(0, 0); afterRouteScroll(); return; }
    if ((m = h.match(/^#(ch\d\d)(-s\d+)?$/))) {
      showView("reader"); showChapter(m[1]);
      var t = document.getElementById(h.slice(1));
      requestAnimationFrame(function () { if (t) t.scrollIntoView({ block: "start" }); });
      return;
    }
    if ((m = h.match(/^#(tool-[a-z]+)$/))) {
      showView("workbench"); setNav("workbench");
      var tt = document.getElementById(m[1]);
      if (tt) requestAnimationFrame(function () { tt.scrollIntoView({ block: "start" }); });
      return;
    }
    if (h === "#/read") { showView("reader"); showChapter(store.get("last", "ch00")); window.scrollTo(0, 0); afterRouteScroll(); return; }
    showView("overview"); setNav("overview"); if (!pendingEl) window.scrollTo(0, 0); afterRouteScroll();
  }
  function afterRouteScroll() {
    if (pendingEl) {
      var el = pendingEl; pendingEl = null;
      requestAnimationFrame(function () {
        el.scrollIntoView({ block: "center" });
        flashTarget(el);
      });
    }
    requestAnimationFrame(function () { updateTables(); onScroll(); });
  }
  window.addEventListener("hashchange", route);
  route();
  if (!location.hash) { var r0 = $('a[data-view-link="reader"]'); if (r0) r0.setAttribute("href", "#/read/" + store.get("last", "ch00")); }

  /* ---------------- 阅读进度 + 目录联动（确定性滚动高亮） ---------------- */
  var bar = $("#progress-bar");
  var rail = $(".rail");
  var tocPairs = [], activeSec = null;
  function refreshTocLinks() {
    tocPairs = [];
    activeSec = null;
    if (!current) return;
    var links = {};
    $$('.rail-ch[data-ch="' + current.id + '"] .rail-sub a').forEach(function (a) { links[a.getAttribute("data-sec")] = [a]; });
    $$(".prose > h3[id]", current).forEach(function (h) {
      if (links[h.id]) tocPairs.push({ el: h, id: h.id, links: links[h.id] });
    });
  }
  function updateTocActive(force) {
    if (!current || document.body.getAttribute("data-view") !== "reader") return;
    if (!tocPairs.length) refreshTocLinks();
    var cur = tocPairs.length ? tocPairs[0].id : null;
    var line = Math.min(180, window.innerHeight * 0.28);
    for (var i = 0; i < tocPairs.length; i++) {
      if (tocPairs[i].el.getBoundingClientRect().top <= line) cur = tocPairs[i].id;
      else break;
    }
    if (tocPairs.length) {
      var cr = current.getBoundingClientRect();
      if (cr.bottom <= window.innerHeight + 60) cur = tocPairs[tocPairs.length - 1].id;
    }
    if (cur === activeSec && !force) return;
    activeSec = cur;
    tocPairs.forEach(function (p) { p.links.forEach(function (a) { a.classList.toggle("is-active", a.getAttribute("data-sec") === cur); }); });
    if (td && !td.hidden) $$(".tdd-secs a", td).forEach(function (a) { a.classList.toggle("is-active", a.getAttribute("data-sec") === cur); });
    if (rail && cur) {
      var active = rail.querySelector('.rail-sub a.is-active');
      if (active) {
        var lr = active.getBoundingClientRect(), rr = rail.getBoundingClientRect();
        if (lr.top < rr.top + 48 || lr.bottom > rr.bottom - 24) rail.scrollTop += lr.top - rr.top - rr.height / 2;
      }
    }
  }
  var ticking = false;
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
    if (backTop) backTop.hidden = anyOpen() || window.scrollY < 520;
  }
  if (backTop) backTop.addEventListener("click", function () {
    var rm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: rm ? "auto" : "smooth" });
  });
  function scheduleScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; onScroll(); updateTocActive(false); });
  }
  window.addEventListener("scroll", scheduleScroll, { passive: true });
  window.addEventListener("resize", function () { scheduleScroll(); updateTables(); if (window.innerWidth > 1023 && td && !td.hidden) closeDrawer(true); });

  /* ---------------- 移动端目录抽屉 ---------------- */
  var tocOpenBtn = $("#toc-open"), tocBody = $("#toc-drawer-body"), tocLastFocus = null;
  function renderDrawerBody() {
    if (!tocBody || !current) return;
    var subLinks = $$('.rail-ch[data-ch="' + current.id + '"] .rail-sub a');
    var chTitle = (current.querySelector(".ch-head h2") || {}).textContent || current.id;
    var html = '<p class="tdd-label">本章 · ' + esc(chTitle.length > 24 ? chTitle.slice(0, 24) + "…" : chTitle) + "</p>";
    if (subLinks.length) {
      html += '<ol class="tdd-secs">' + subLinks.map(function (a) {
        return '<li><a href="#' + esc(a.getAttribute("data-sec")) + '" data-sec="' + esc(a.getAttribute("data-sec")) + '">' + esc(a.textContent) + "</a></li>";
      }).join("") + "</ol>";
    }
    html += '<p class="tdd-label">全部 ' + $$(".rail-list .rail-link").length + ' 章</p><div class="tdd-chs">' + $$(".rail-list .rail-link").map(function (a) {
      var cid = a.getAttribute("data-go");
      var titleNode = a.childNodes[a.childNodes.length - 1];
      return '<a href="' + esc(a.getAttribute("href")) + '" data-ch-go="' + esc(cid) + '"' + (cid === current.id ? ' class="is-current"' : "") + '><span>' + esc((a.querySelector("span") || {}).textContent || "") + "</span>" + esc(titleNode ? titleNode.textContent : a.textContent) + "</a>";
    }).join("") + "</div>";
    tocBody.innerHTML = html;
    $$(".tdd-secs a", tocBody).forEach(function (a) { a.classList.toggle("is-active", a.getAttribute("data-sec") === activeSec); });
  }
  function openDrawer() {
    if (!td || !tocOpenBtn || document.body.getAttribute("data-view") !== "reader") return;
    tocLastFocus = document.activeElement;
    renderDrawerBody();
    td.hidden = false; if (tBackdrop) tBackdrop.hidden = false;
    tocOpenBtn.setAttribute("aria-expanded", "true");
    syncBodyLock();
    focusEl($(".toc-d-close", td));
  }
  function closeDrawer(restoreFocus) {
    if (!td || td.hidden) return;
    td.hidden = true; if (tBackdrop) tBackdrop.hidden = true;
    if (tocOpenBtn) tocOpenBtn.setAttribute("aria-expanded", "false");
    syncBodyLock();
    if (restoreFocus !== false) focusEl(tocLastFocus || tocOpenBtn);
  }
  if (tocOpenBtn) tocOpenBtn.addEventListener("click", function () { if (td.hidden) openDrawer(); else closeDrawer(true); });
  if (tBackdrop) tBackdrop.addEventListener("click", function () { closeDrawer(true); });
  if (td) {
    $(".toc-d-close", td).addEventListener("click", function () { closeDrawer(true); });
    tocBody.addEventListener("click", function (e) {
      var a = e.target.closest("a"); if (!a) return;
      e.preventDefault();
      var href = a.getAttribute("href");
      closeDrawer(false);
      if (location.hash === href) { route(); }
      else location.hash = href;
    });
  }

  /* ---------------- 表格横向滚动可达性 ---------------- */
  function updateTables() {
    $$(".table-wrap").forEach(function (w) {
      if (w.clientWidth === 0) return;
      if (w.scrollWidth > w.clientWidth + 1) {
        if (!w.hasAttribute("tabindex")) w.setAttribute("tabindex", "0");
        w.setAttribute("role", "region");
        if (!w.hasAttribute("aria-label")) w.setAttribute("aria-label", "数据表格（可左右滑动查看）");
      } else {
        w.removeAttribute("tabindex");
        if (w.getAttribute("role") === "region") w.removeAttribute("role");
      }
    });
  }
  updateTables();

  /* ---------------- 角色筛选 ---------------- */
  function applyRole(role) {
    $$(".role-pills .pill").forEach(function (p) {
      var on = p.getAttribute("data-role") === role;
      p.classList.toggle("is-on", on); p.setAttribute("aria-pressed", on ? "true" : "false");
    });
    $$(".bento").forEach(function (b) {
      var rs = (b.getAttribute("data-roles") || "").split(" ");
      b.classList.toggle("is-hidden", role !== "all" && rs.indexOf(role) < 0);
    });
    store.set("role", role);
  }
  $$(".role-pills .pill").forEach(function (p) { p.addEventListener("click", function () { applyRole(p.getAttribute("data-role")); }); });
  applyRole(store.get("role", "all"));

  /* ---------------- Q&A 状态筛选 ---------------- */
  function applyQa(st) {
    $$("[data-qa]").forEach(function (x) {
      var on = x.getAttribute("data-qa") === st;
      x.classList.toggle("is-on", on); x.setAttribute("aria-pressed", on ? "true" : "false");
    });
    $$(".qa").forEach(function (q) { q.classList.toggle("is-hidden", st !== "all" && q.getAttribute("data-status") !== st); });
  }
  $$("[data-qa]").forEach(function (p) { p.addEventListener("click", function () { applyQa(p.getAttribute("data-qa")); }); });

  /* ---------------- 勘误词典过滤（支持中文输入法组合态） ---------------- */
  var glInput = $("#gl-input"), glComposing = false, glCat = "all", filterGl = function () {};
  if (glInput) {
    var rows = $$(".gl-table tbody tr");
    var cnt = $(".gl-count"), empty = $(".gl-empty");
    filterGl = function () {
      var q = glInput.value.trim().toLowerCase(), n = 0;
      rows.forEach(function (tr) {
        var ok = (glCat === "all" || tr.getAttribute("data-cat") === glCat) && (!q || tr.textContent.toLowerCase().indexOf(q) >= 0);
        tr.classList.toggle("is-hidden", !ok); if (ok) n++;
      });
      if (cnt) cnt.textContent = n + " / " + rows.length + " 组";
      if (empty) empty.hidden = n > 0;
    };
    glInput.addEventListener("compositionstart", function () { glComposing = true; });
    glInput.addEventListener("compositionend", function () { glComposing = false; filterGl(); });
    glInput.addEventListener("input", function (e) { if (!glComposing && !e.isComposing) filterGl(); });
    $$(".gl-cats .pill").forEach(function (p) {
      p.addEventListener("click", function () {
        glCat = p.getAttribute("data-cat");
        $$(".gl-cats .pill").forEach(function (x) { var on = x === p; x.classList.toggle("is-on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
        filterGl();
      });
    });
  }
  function resetGlossary() {
    if (!glInput) return;
    glInput.value = ""; glCat = "all";
    $$(".gl-cats .pill").forEach(function (x) { var on = x.getAttribute("data-cat") === "all"; x.classList.toggle("is-on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
    filterGl();
  }

  /* ---------------- 代码块复制 ---------------- */
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".copy-btn");
    if (!b) return;
    var box = b.closest(".code"), pre = box && box.querySelector("pre");
    if (!pre) return;
    copyText(pre.textContent).then(function () { flashBtn(b); }, function () { flashBtn(b, "复制失败"); });
  });

  /* ---------------- 灯箱（键盘 + 触屏滑动 + 焦点还原） ---------------- */
  var lbImg = $("#lb-img"), lbCap = $("#lb-cap"), lbMeta = $("#lb-meta"), lbLive = $("#lb-live");
  var shots = $$(".chapter [data-lb]");
  var idx = 0, lbLastFocus = null;
  function lbShow(i) {
    if (!shots.length) return;
    idx = (i + shots.length) % shots.length;
    var btn = shots[idx], img = btn.querySelector("img"), fig = btn.closest("figure");
    var no = fig.querySelector(".ph-no");
    var ch = btn.closest(".chapter");
    lbImg.src = img.getAttribute("src"); lbImg.alt = img.alt;
    var meta = (idx + 1) + " / " + shots.length + " · " + (no ? no.textContent : "") + " · " + (ch ? "第 " + ch.id.slice(2) + " 章" : "");
    lbMeta.textContent = meta;
    lbCap.textContent = img.alt;
    if (lbLive) lbLive.textContent = meta + " " + img.alt;
    [1, -1].forEach(function (d) { var pre = new Image(); pre.src = shots[(idx + d + shots.length) % shots.length].querySelector("img").getAttribute("src"); });
  }
  function lbOpen(i) { lbLastFocus = document.activeElement; lbShow(i); lb.hidden = false; syncBodyLock(); focusEl($(".lb-close", lb)); }
  function lbClose() { if (!lb || lb.hidden) return; lb.hidden = true; syncBodyLock(); focusEl(lbLastFocus); }
  function idxByPid(pid) { for (var i = 0; i < shots.length; i++) if (shots[i].getAttribute("data-lb") === pid) return i; return 0; }
  $$("[data-lb]").forEach(function (b) { b.addEventListener("click", function () { lbOpen(idxByPid(b.getAttribute("data-lb"))); }); });
  if (lb) {
    $(".lb-close", lb).addEventListener("click", lbClose);
    $(".lb-prev", lb).addEventListener("click", function () { lbShow(idx - 1); });
    $(".lb-next", lb).addEventListener("click", function () { lbShow(idx + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) lbClose(); });
    var tx = 0, ty = 0, tracking = false;
    lb.addEventListener("touchstart", function (e) {
      if (!e.touches || e.touches.length !== 1) return;
      tx = e.touches[0].clientX; ty = e.touches[0].clientY; tracking = true;
    }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (!tracking || !e.changedTouches || !e.changedTouches.length) return;
      tracking = false;
      var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) lbShow(dx < 0 ? idx + 1 : idx - 1);
      else if (dy > 95 && Math.abs(dy) > Math.abs(dx) * 1.4) lbClose();
    }, { passive: true });
  }

  /* ---------------- 全文搜索（IME 安全 + 单遍高亮 + 焦点还原） ---------------- */
  var si = $("#search-input"), sr = $("#search-results");
  var index = null, sel = -1, smComposing = false, smLastFocus = null;
  function buildIndex() {
    index = [];
    chapters.forEach(function (ch) {
      var h2 = ch.querySelector(".ch-head h2");
      var label = "第 " + ch.id.slice(2) + " 章 · " + (h2 ? h2.textContent : ch.id);
      if (h2) index.push({ el: h2, ch: ch.id, label: label, text: label });
      $$(".prose h3, .prose h4, .prose p, .prose li, .prose td, .qa-q", ch).forEach(function (el) {
        if (el.tagName === "LI" && el.querySelector("p, ul, ol")) return;
        var t = el.textContent.replace(/\s+/g, " ").trim();
        if (t.length > 1) index.push({ el: el, ch: ch.id, label: label, text: t });
      });
    });
  }
  function highlightSnippet(text, terms) {
    var valid = terms.filter(Boolean).sort(function (a, b) { return b.length - a.length; });
    if (!valid.length) return esc(text);
    var rx = new RegExp("(" + valid.map(escRe).join("|") + ")", "ig");
    return text.split(rx).map(function (part, i) { return i % 2 ? "<mark>" + esc(part) + "</mark>" : esc(part); }).join("");
  }
  function doSearch() {
    if (!index) buildIndex();
    var q = si.value.trim().toLowerCase();
    sel = -1; sr._hits = [];
    si.removeAttribute("aria-activedescendant");
    if (!q) { sr.innerHTML = '<li class="sm-empty">输入关键词，搜索全部 ' + chapters.length + ' 章正文、问答与勘误词典。快捷键：/ 打开，Esc 关闭，↑↓ 选择，回车跳转。</li>'; return; }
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
      var s = Math.max(0, (p < 0 ? 0 : p) - 36), snip = (s > 0 ? "…" : "") + h.text.slice(s, s + 120) + (h.text.length > s + 120 ? "…" : "");
      return '<li><a id="sr-item-' + k + '" href="#/read/' + h.ch + '" data-k="' + k + '"><b>' + esc(h.label) + "</b><span>" + highlightSnippet(snip, terms) + "</span></a></li>";
    }).join("");
    sr._hits = hits;
  }
  function goHit(h) {
    if (!h || !h.el) return;
    smClose(true);
    if (h.el.closest(".qa.is-hidden")) applyQa("all");
    if (h.el.closest(".gl-table") && h.el.closest("tr.is-hidden")) resetGlossary();
    pendingEl = h.el;
    var target = "#/read/" + h.ch;
    if (location.hash !== target) location.hash = target;
    else route();
    showView("reader"); showChapter(h.ch);
    setTimeout(function () { if (pendingEl === h.el) { pendingEl = null; h.el.scrollIntoView({ block: "center" }); flashTarget(h.el); } }, 120);
  }
  function smOpen() {
    if (!sm.hidden) { focusEl(si); return; }
    smLastFocus = document.activeElement;
    sm.hidden = false; syncBodyLock();
    focusEl(si); si.select(); doSearch();
  }
  function smClose(restore) {
    if (sm.hidden) return;
    sm.hidden = true; syncBodyLock();
    si.removeAttribute("aria-activedescendant");
    if (restore !== false) focusEl(smLastFocus && document.contains(smLastFocus) ? smLastFocus : $("#search-open"));
  }
  $("#search-open").addEventListener("click", smOpen);
  $(".sm-close", sm).addEventListener("click", function () { smClose(true); });
  sm.addEventListener("click", function (e) { if (e.target === sm) smClose(true); });
  si.addEventListener("compositionstart", function () { smComposing = true; });
  si.addEventListener("compositionend", function () { smComposing = false; doSearch(); });
  si.addEventListener("input", function (e) { if (!smComposing && !e.isComposing) doSearch(); });
  sr.addEventListener("click", function (e) {
    var a = e.target.closest("a[data-k]"); if (!a) return;
    e.preventDefault(); goHit(sr._hits[+a.getAttribute("data-k")]);
  });
  si.addEventListener("keydown", function (e) {
    if (e.isComposing || smComposing || e.keyCode === 229) return;
    var as = $$("a[data-k]", sr);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault(); if (!as.length) return;
      sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + as.length) % as.length;
      as.forEach(function (a, i) { a.classList.toggle("is-sel", i === sel); });
      si.setAttribute("aria-activedescendant", as[sel].id);
      as[sel].scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && as.length) {
      e.preventDefault(); goHit(sr._hits[sel >= 0 ? sel : 0]);
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && e.isComposing) return;
    if (td && !td.hidden) { if (e.key === "Escape") { e.preventDefault(); closeDrawer(true); } else trapTab(e, td); return; }
    if (lb && !lb.hidden) {
      if (e.key === "Escape") { e.preventDefault(); lbClose(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); lbShow(idx - 1); }
      else if (e.key === "ArrowRight") { e.preventDefault(); lbShow(idx + 1); }
      else trapTab(e, lb);
      return;
    }
    if (sm && !sm.hidden) { if (e.key === "Escape") { e.preventDefault(); smClose(true); } else trapTab(e, sm); return; }
    var tag = (e.target.tagName || "").toLowerCase();
    if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey && !e.isComposing && tag !== "input" && tag !== "textarea" && tag !== "select" && !e.target.isContentEditable) {
      e.preventDefault(); smOpen();
    }
  });

  /* ================= 工具 1：选型与预算决策器 ================= */
  (function () {
    var S = D.selector, form = $("#sel-form"), out = $("#sel-out");
    if (!S || !form || !out) return;
    var rawState = store.get("selector:v1", null);
    var state = (rawState && typeof rawState === "object") ? rawState : {};
    S.questions.forEach(function (q) {
      var ok = q.options.some(function (o) { return o[0] === state[q.id]; });
      if (!ok) state[q.id] = q.def;
    });
    form.innerHTML = S.questions.map(function (q) {
      return '<fieldset class="sel-q"><legend>' + esc(q.label) + '</legend><div class="opts">' + q.options.map(function (o) {
        return '<label class="opt"><input type="radio" name="' + q.id + '" value="' + o[0] + '"' + (state[q.id] === o[0] ? " checked" : "") + "><span>" + esc(o[1]) + "</span></label>";
      }).join("") + "</div></fieldset>";
    }).join("");
    function compute() {
      var sc = {}; Object.keys(S.candidates).forEach(function (k) { sc[k] = 0; });
      S.rules.forEach(function (r) { if (state[r.q] === r.v) Object.keys(r.add).forEach(function (k) { sc[k] = (sc[k] || 0) + r.add[k]; }); });
      var order = Object.keys(sc).sort(function (a, b) { return sc[b] - sc[a]; });
      return { sc: sc, order: order };
    }
    function label(qid) {
      var q = S.questions.filter(function (x) { return x.id === qid; })[0];
      if (!q) return "";
      var o = q.options.filter(function (x) { return x[0] === state[qid]; })[0];
      return o ? o[1] : q.def;
    }
    var lastMd = "";
    function render() {
      var r = compute(), a = r.order[0], b = r.order[1];
      var secret = state.privacy === "secret";
      if (secret && a !== "local") { b = a; a = "local"; }
      var A = S.candidates[a] || S.candidates.local, B = S.candidates[b] || S.candidates.web;
      var key = [a, b].sort().join("+");
      var combo = S.combos[key] || (A.name + " 为主，" + B.name + " 补位");
      if (secret) combo = "本地小主机离线主算 + " + B.name + " 仅处理脱敏后非敏感任务（数据不出本机）";
      var max = Math.max.apply(null, r.order.map(function (k) { return Math.abs(r.sc[k] || 0); }).concat([1]));
      var bars = r.order.map(function (k) {
        var v = num(r.sc[k], 0), w = Math.max(4, Math.round(Math.abs(v) / max * 100));
        var bad = secret && S.candidates[k].cloud;
        return '<div class="bar' + (v < 0 || bad ? " is-bad" : "") + '"><span>' + esc(S.candidates[k].name) + '</span><i><b data-w="' + w + '" style="width:0"></b></i><span>' + (v > 0 ? "+" : "") + v + "</span></div>";
      }).join("");
      var warn = (S.pitfalls[a] || []).slice(0, 1).concat((S.pitfalls[b] || []).slice(0, 1));
      if (secret) warn = [(S.pitfalls.local || [""])[0] || "绝密数据不接入任何外部模型", "云端方案一律不建议承载绝密数据；只把脱敏后的汇总发给云端 Agent"];
      var reasons = (S.reasons[a] || []).slice();
      var budgetText = S.budgets[state.budget] || S.budgets["200"] || "按实际订阅档位控制月度上限";
      var hardwareText = S.hardware[state.privacy] || S.hardware.normal || "";
      var pairLabel = secret ? "脱敏任务补位" : "搭配";
      out.innerHTML =
        '<p class="so-combo">组合推荐 · ' + esc(combo) + "</p>" +
        '<div class="so-main"><h4>' + esc(A.name) + '</h4><span class="so-tag">主推</span><span class="so-pair">' + pairLabel + '：<b>' + esc(B.name) + "</b> · " + esc(B.tag) + "</span></div>" +
        '<p class="so-pair">' + esc(A.tag) + "</p>" +
        '<div class="so-block"><h5>为什么（锚定大会原话）</h5><ul>' + reasons.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>" +
        '<div class="so-block so-warn"><h5>红队避坑</h5><ul>' + warn.filter(Boolean).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>" +
        '<div class="so-budget"><b>预算档位：</b>' + esc(budgetText) + "<br><b>硬件建议：</b>" + esc(hardwareText) + "</div>" +
        '<div class="so-block"><h5>六个方案的得分</h5><div class="so-scores">' + bars + "</div></div>" +
        '<div class="tool-actions"><button type="button" class="btn btn-sm" id="sel-copy">复制为 Markdown</button><span class="toast" id="sel-toast" role="status"></span></div>';
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          $$(".bar i b", out).forEach(function (el) { el.style.width = el.getAttribute("data-w") + "%"; });
        });
      });
      lastMd = "# 我的 Personal Agent 选型（WayToBOT 2026 工作台导出）\n\n" +
        S.questions.map(function (q) { return "- " + q.label + "：" + label(q.id); }).join("\n") +
        "\n\n## 结论\n- 主推：**" + A.name + "**（" + A.tag + "）\n- " + pairLabel + "：**" + B.name + "**（" + B.tag + "）\n- 组合：" + combo +
        "\n\n## 理由（大会原话）\n" + reasons.map(function (x) { return "- " + x; }).join("\n") +
        "\n\n## 红队避坑\n" + warn.filter(Boolean).map(function (x) { return "- " + x; }).join("\n") +
        "\n\n## 预算与硬件\n- " + budgetText + "\n- " + hardwareText +
        "\n\n> 规则来自 8 位嘉宾的公开分享，仅供参考；各平台定价与额度以官方为准。\n";
      $("#sel-copy").addEventListener("click", function () {
        var t = $("#sel-toast");
        copyText(lastMd).then(function () {
          t.textContent = "已复制，可直接粘贴进飞书或笔记";
          setTimeout(function () { t.textContent = ""; }, 2000);
        }, function () { t.textContent = "复制失败，请重试"; });
      });
    }
    form.addEventListener("change", function (e) { if (e.target.name) { state[e.target.name] = e.target.value; store.set("selector:v1", state); render(); } });
    render();
  })();

  /* ================= 工具 2：12 岗位 Bot 自查 ================= */
  (function () {
    var B = D.bots, wrap = $("#bots-groups"), captainBox = $("#bots-captain"), topBox = $("#bots-top");
    if (!B || !wrap || !captainBox || !topBox) return;
    var CHECK_N = B.checks.length || 8;
    var uid = function () { return "b" + Math.random().toString(36).slice(2, 9); };
    function mkBot(name, pain, hours) {
      return { id: uid(), name: String(name || "未命名岗位"), checks: B.checks.map(function () { return false; }), pain: pain || 3, hours: hours == null ? 2 : hours, owner: "" };
    }
    function defaults() {
      return { captain: B.captain.name, groups: B.groups.map(function (g) {
        return { id: g.id, name: g.name, bots: g.bots.map(function (n) { return mkBot(n, 3, 2); }) };
      }) };
    }
    function sanitize(raw) {
      if (!raw || typeof raw !== "object" || !Array.isArray(raw.groups)) return defaults();
      var clean = { captain: typeof raw.captain === "string" && raw.captain ? raw.captain : B.captain.name, groups: [] };
      raw.groups.forEach(function (g, gi) {
        if (!g || typeof g !== "object") return;
        var bots = [];
        (Array.isArray(g.bots) ? g.bots : []).forEach(function (b) {
          if (!b || typeof b !== "object") return;
          var checks = B.checks.map(function (_, ci) { return !!(Array.isArray(b.checks) && b.checks[ci]); });
          bots.push({
            id: typeof b.id === "string" && b.id ? b.id : uid(),
            name: typeof b.name === "string" ? b.name : "未命名岗位",
            checks: checks,
            pain: Math.min(5, Math.max(1, num(b.pain, 3))),
            hours: Math.min(80, Math.max(0, num(b.hours, 0))),
            owner: typeof b.owner === "string" ? b.owner : ""
          });
        });
        clean.groups.push({ id: typeof g.id === "string" ? g.id : "g" + gi, name: typeof g.name === "string" && g.name ? g.name : "分组 " + (gi + 1), bots: bots });
      });
      if (!clean.groups.length) clean.groups = defaults().groups;
      return clean;
    }
    var st = sanitize(store.get("bots:v1", null));
    function save() { store.set("bots:v1", st); }
    function allBots() { var a = []; st.groups.forEach(function (g) { g.bots.forEach(function (b) { a.push({ g: g, b: b }); }); }); return a; }
    function doneCount(b) { return b.checks.filter(Boolean).length; }
    function top2() {
      return allBots().filter(function (x) { return doneCount(x.b) < CHECK_N; })
        .sort(function (x, y) { return (num(y.b.pain, 3) * num(y.b.hours, 0)) - (num(x.b.pain, 3) * num(x.b.hours, 0)) || (doneCount(x.b) - doneCount(y.b)); })
        .slice(0, 2).map(function (x) { return x.b.id; });
    }
    function renderTop(tops) {
      var items = [];
      tops.forEach(function (id, i) { allBots().forEach(function (x) { if (x.b.id === id) items.push({ x: x, rank: i + 1 }); }); });
      topBox.innerHTML = items.length ? "建议先落地：" + items.map(function (it) {
        var b = it.x.b;
        return '<span class="top-item"><span class="bot-rank">Top ' + it.rank + "</span> <b>" + esc(b.name || "未命名岗位") + "</b>（痛点 " + num(b.pain, 3) + " × 每周省 " + num(b.hours, 0) + " 小时 = " + (num(b.pain, 3) * num(b.hours, 0)) + "）</span>";
      }).join("，") + "。0→1 阶段别一口气搭 12 个 Bot。" : "全部岗位都已勾满 " + CHECK_N + " 项（或岗位已清空），可以上线了。";
    }
    function render() {
      var tops = top2();
      var all = allBots(), doneAll = all.reduce(function (s, x) { return s + doneCount(x.b); }, 0), totalAll = all.length * CHECK_N;
      var pct = totalAll ? Math.round(doneAll / totalAll * 100) : 0;
      captainBox.innerHTML = "<b>入口 · " + esc(st.captain) + "</b><span>" + esc(B.captain.role) + "</span>" +
        '<div class="bots-overall"><span>整体自查完成度 <b>' + doneAll + " / " + totalAll + "</b></span><div class=\"pbar\" role=\"progressbar\" aria-label=\"整体自查完成度\" aria-valuenow=\"" + pct + "\" aria-valuemin=\"0\" aria-valuemax=\"100\"><i style=\"width:" + pct + '%"></i></div><span>' + pct + "%</span></div>";
      renderTop(tops);
      wrap.innerHTML = st.groups.map(function (g, gi) {
        var gDone = g.bots.reduce(function (s, b) { return s + doneCount(b); }, 0), gMax = g.bots.length * CHECK_N;
        return '<div class="bgroup" data-g="' + gi + '"><div class="bgroup-head"><h4>' + esc(g.name) + '<span class="bgroup-count">' + gDone + "/" + gMax + '</span></h4><button type="button" class="btn btn-ghost btn-sm" data-act="add">+ 新增岗位</button></div>' +
          g.bots.map(function (b, bi) {
            var done = doneCount(b), rk = tops.indexOf(b.id);
            return '<div class="bot' + (rk >= 0 ? " is-top" : "") + '" data-b="' + bi + '">' +
              '<div class="bot-row"><input class="bot-name" data-f="name" value="' + esc(b.name) + '" aria-label="岗位名称"><div class="bot-prog-wrap">' + (rk >= 0 ? '<span class="bot-rank">优先 ' + (rk + 1) + "</span>" : "") + '<span class="bot-prog">' + done + "/" + CHECK_N + '</span><button type="button" class="bot-del" data-act="del" aria-label="删除岗位 ' + esc(b.name || "") + '">×</button></div></div>' +
              '<div class="bot-pbar" role="progressbar" aria-label="岗位上线检查进度" aria-valuenow="' + done + '" aria-valuemin="0" aria-valuemax="' + CHECK_N + '"><i style="width:' + Math.round(done / CHECK_N * 100) + '%"></i></div>' +
              '<div class="bot-meta"><label>痛点（1–5）<select data-f="pain">' + [1, 2, 3, 4, 5].map(function (n) { return "<option" + (n === +b.pain ? " selected" : "") + ">" + n + "</option>"; }).join("") + "</select></label>" +
              '<label>每周省工时<input type="number" min="0" max="80" step="0.5" data-f="hours" value="' + num(b.hours, 0) + '"></label>' +
              '<label>负责人<input data-f="owner" value="' + esc(b.owner) + '" placeholder="可选"></label></div>' +
              '<ul class="bot-checks">' + B.checks.map(function (c, ci) {
                return '<li><label><input type="checkbox" data-c="' + ci + '"' + (b.checks[ci] ? " checked" : "") + "><span>" + esc(c) + "</span></label></li>";
              }).join("") + "</ul></div>";
          }).join("") + "</div>";
      }).join("");
    }
    function captureFocus() {
      var el = document.activeElement;
      if (!el || !wrap.contains(el)) return null;
      var bot = el.closest(".bot"), grp = el.closest(".bgroup");
      if (!bot || !grp) return null;
      return { g: grp.getAttribute("data-g"), b: bot.getAttribute("data-b"), c: el.getAttribute("data-c"), f: el.getAttribute("data-f") };
    }
    function restoreFocus(f) {
      if (!f) return;
      var sel = '.bgroup[data-g="' + f.g + '"] .bot[data-b="' + f.b + '"]';
      sel += f.c !== null ? ' [data-c="' + f.c + '"]' : (f.f ? ' [data-f="' + f.f + '"]' : "");
      focusEl($(sel, wrap));
    }
    function locate(el) {
      var g = el.closest(".bgroup"), b = el.closest(".bot");
      return { g: g ? st.groups[+g.getAttribute("data-g")] : null, b: b && g ? st.groups[+g.getAttribute("data-g")].bots[+b.getAttribute("data-b")] : null, bi: b ? +b.getAttribute("data-b") : -1 };
    }
    wrap.addEventListener("change", function (e) {
      var t = e.target, L = locate(t); if (!L.b) return;
      var f = captureFocus();
      if (t.hasAttribute("data-c")) L.b.checks[+t.getAttribute("data-c")] = t.checked;
      else if (t.getAttribute("data-f") === "pain") L.b.pain = Math.min(5, Math.max(1, num(t.value, 3)));
      else if (t.getAttribute("data-f") === "hours") L.b.hours = Math.min(80, Math.max(0, num(t.value, 0)));
      else if (t.getAttribute("data-f")) L.b[t.getAttribute("data-f")] = t.value;
      save(); render(); restoreFocus(f);
    });
    wrap.addEventListener("input", function (e) {
      var t = e.target, L = locate(t);
      if (L.b && t.getAttribute("data-f") === "name") { L.b.name = t.value; save(); renderTop(top2()); }
      else if (L.b && t.getAttribute("data-f") === "owner") { L.b.owner = t.value; save(); }
    });
    wrap.addEventListener("click", function (e) {
      var t = e.target.closest("[data-act]"); if (!t) return;
      var L = locate(t), gi = L.g ? st.groups.indexOf(L.g) : -1;
      if (t.getAttribute("data-act") === "add" && L.g) {
        L.g.bots.push(mkBot("新岗位", 3, 1)); save(); render();
        var gEl = $('.bgroup[data-g="' + gi + '"]', wrap);
        if (gEl) focusEl(gEl.querySelector(".bot:last-child .bot-name"));
      }
      if (t.getAttribute("data-act") === "del" && L.g && L.bi >= 0) {
        if (!confirm("删除岗位「" + (L.b.name || "未命名岗位") + "」？")) return;
        L.g.bots.splice(L.bi, 1); save(); render();
      }
    });
    function toMd() {
      var tops = top2(), lines = ["# 我的 Bot 公司自查清单（WayToBOT 2026 工作台导出）", "", "入口：" + (st.captain || B.captain.name), "", "## 优先上线（痛点 × 工时 Top 2）"];
      var rankItems = [];
      tops.forEach(function (id, i) { allBots().forEach(function (x) { if (x.b.id === id) rankItems.push({ x: x, rank: i + 1 }); }); });
      if (!rankItems.length) lines.push("- （暂无未完成的岗位）");
      rankItems.forEach(function (it) {
        var b = it.x.b, miss = B.checks.filter(function (c, i) { return !b.checks[i]; });
        lines.push("- [ ] Top " + it.rank + "：" + (b.name || "未命名岗位") + "（痛点 " + num(b.pain, 3) + " × 工时 " + num(b.hours, 0) + " = " + (num(b.pain, 3) * num(b.hours, 0)) + "）—— 已完成 " + doneCount(b) + "/" + CHECK_N + (miss.length ? "：缺 " + miss.join("、") : ""));
      });
      lines.push("", "## 全部岗位");
      st.groups.forEach(function (g) {
        lines.push("### " + (g.name || "未命名分组"));
        g.bots.forEach(function (b) {
          var n = doneCount(b);
          lines.push("- [" + (n === CHECK_N ? "x" : " ") + "] " + (b.name || "未命名岗位") + " " + n + "/" + CHECK_N + " · 痛点 " + num(b.pain, 3) + " · 每周省 " + num(b.hours, 0) + " 小时" + (b.owner ? " · 负责人 " + b.owner : ""));
        });
      });
      lines.push("", "> 防幻觉三件套：HTML 给人看 · Markdown 给下一棒 · Excel 留过程（Zack，02:41:42）");
      return lines.join("\n") + "\n";
    }
    var toast = $("#bots-toast"), sayT = null;
    function say(t) { toast.textContent = t; if (sayT) clearTimeout(sayT); sayT = setTimeout(function () { toast.textContent = ""; }, 2000); }
    $("#bots-export").addEventListener("click", function () { copyText(toMd()).then(function () { say("已复制 Markdown 清单"); }, function () { say("复制失败，请重试"); }); });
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
    if (!P || !grid || !bar) return;
    var rawCopied = store.get("prompts:v1", {});
    var copied = (rawCopied && typeof rawCopied === "object") ? rawCopied : {};
    var whos = [];
    P.items.forEach(function (it) { if (whos.indexOf(it.who) < 0) whos.push(it.who); });
    bar.innerHTML = '<button type="button" class="pill is-on" data-who="all" aria-pressed="true">全部 <i>' + P.items.length + "</i></button>" + whos.map(function (w) {
      return '<button type="button" class="pill" data-who="' + esc(w) + '" aria-pressed="false">' + esc(w) + " <i>" + P.items.filter(function (x) { return x.who === w; }).length + "</i></button>";
    }).join("");
    grid.innerHTML = P.items.map(function (it, i) {
      return '<article class="pr-card" data-who="' + esc(it.who) + '" data-i="' + i + '">' +
        (copied[it.id] ? '<span class="pr-done">已复制</span>' : "") +
        "<h4>" + esc(it.title) + '</h4><p class="pr-src"><span>' + esc(it.who) + "</span>" + (/^\d/.test(it.src) ? '<span class="tc">' + esc(it.src) + "</span>" : "<span>· " + esc(it.src) + "</span>") + "</p>" +
        '<p class="pr-use">' + esc(it.use) + "</p>" +
        "<details" + (i < 2 ? " open" : "") + "><summary>模板正文</summary><pre>" + esc(it.body) + "</pre></details>" +
        '<div class="pr-foot"><button type="button" class="btn btn-sm" data-copy="' + i + '">一键复制</button><span class="toast" role="status"></span></div></article>';
    }).join("") + '<p class="wb-note">所有模板均为编委根据现场原话整理，不是嘉宾原文；【】内为需要替换的变量。</p>';
    bar.addEventListener("click", function (e) {
      var p = e.target.closest("[data-who]"); if (!p) return;
      var w = p.getAttribute("data-who");
      $$("[data-who]", bar).forEach(function (x) { var on = x === p; x.classList.toggle("is-on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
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

  /* ---------------- 圣诞夜嘉宾星树（彩球金句浮卡） ---------------- */
  (function () {
    var scene = $("#tree-scene"), pop = $("#tree-pop"), card = scene && scene.closest(".tree-card");
    if (!scene || !pop || !card) return;
    var nameEl = $("#tp-name"), tcEl = $("#tp-tc"), qEl = $("#tp-q"), goEl = $("#tp-go");
    var G = [
      { name: "梁津晶", ch: "ch01", tc: "00:20:55–00:28:19", q: "「连续、可共享的任务交给 Bot，1 小时内要频繁互动的交给 Workspace。」" },
      { name: "黄小木", ch: "ch02", tc: "00:46:13", q: "「没有人希望自己的财务数据会被腾讯或者是字节知道。」" },
      { name: "许嘉杰", ch: "ch03", tc: "00:58:50", q: "「你不可能让 AI 去帮你挨骂。」" },
      { name: "吴林婉", ch: "ch04", tc: "01:06:06", q: "「我们这个叫赛博泡啊。」" },
      { name: "哥飞", ch: "ch05", tc: "01:41:51", q: "「决策不要停下来等我」" },
      { name: "言萧凡", ch: "ch06", tc: "02:09:25–02:15:53", q: "「改动的原因在之前的记忆里。」" },
      { name: "Zack", ch: "ch07", tc: "02:30:44–02:31:43", q: "「在高速上面一路开着自驾，就跟我的 Bot 聊天」" },
      { name: "Weilian", ch: "ch08", tc: "02:58:37", q: "「我们两个人中间的这个存在纯粹是多余的，而且我们的传话会导致信息的失真。」" }
    ];
    var btns = $$(".bauble", scene), pinnedBi = -1, viewBi = -1;
    function isMobilePop() { return window.innerWidth <= 720; }
    function placePop(btn) {
      if (isMobilePop()) {
        pop.style.top = "";
        pop.style.left = "";
        return;
      }
      var cr = card.getBoundingClientRect(), sr = scene.getBoundingClientRect(), br = btn.getBoundingClientRect();
      var ph = pop.offsetHeight;
      var above = br.top - sr.top - ph - 10;
      var topInScene = above >= 4 ? above : (br.bottom - sr.top + 10);
      var maxTop = Math.max(4, sr.height - ph - 4);
      topInScene = Math.min(Math.max(4, topInScene), maxTop);
      var w = pop.offsetWidth;
      var leftInScene = br.left - sr.left + br.width / 2 - w / 2;
      leftInScene = Math.min(Math.max(8, leftInScene), Math.max(8, sr.width - w - 8));
      pop.style.top = Math.round((sr.top - cr.top) + topInScene) + "px";
      pop.style.left = Math.round((sr.left - cr.left) + leftInScene) + "px";
    }
    function render(i, activeBi) {
      var g = G[i]; if (!g) return;
      viewBi = i;
      nameEl.textContent = g.name;
      tcEl.textContent = g.tc;
      qEl.textContent = g.q;
      goEl.setAttribute("href", "#/read/" + g.ch);
      goEl.textContent = "精读 " + g.name + " 的章节 →";
      pop.hidden = false;
      if (activeBi != null && btns[activeBi]) placePop(btns[activeBi]);
      btns.forEach(function (b, bi) {
        var on = bi === activeBi;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-expanded", on && pinnedBi >= 0 ? "true" : "false");
      });
    }
    function closePop(restoreFocus) {
      pinnedBi = -1; viewBi = -1; pop.hidden = true;
      btns.forEach(function (b) { b.classList.remove("is-active"); b.setAttribute("aria-expanded", "false"); });
      if (restoreFocus !== false && document.activeElement && card.contains(document.activeElement)) focusEl(btns[0]);
    }
    btns.forEach(function (b, i) {
      b.addEventListener("mouseenter", function () { if (!isMobilePop() && window.matchMedia && matchMedia("(hover:hover)").matches) render(i, i); });
      b.addEventListener("focus", function () { if (pinnedBi < 0 && !isMobilePop()) render(i, i); });
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        if (pinnedBi === i) { var ch = G[i].ch; closePop(false); location.hash = "#/read/" + ch; }
        else { pinnedBi = i; render(i, i); }
      });
    });
    card.addEventListener("mouseleave", function () {
      if (isMobilePop() || (window.matchMedia && !matchMedia("(hover:hover)").matches)) return;
      if (pinnedBi >= 0) render(pinnedBi, pinnedBi); else closePop(false);
    });
    card.addEventListener("focusout", function (e) {
      if (pinnedBi < 0 && !card.contains(e.relatedTarget)) closePop(false);
    });
    $(".tp-close", pop).addEventListener("click", function (e) {
      e.stopPropagation();
      var prev = viewBi >= 0 ? viewBi : 0;
      closePop(false); focusEl(btns[prev]);
    });
    goEl.addEventListener("click", function () { closePop(false); });
    document.addEventListener("click", function (e) {
      if (pinnedBi >= 0 && !pop.hidden && !card.contains(e.target)) closePop(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !pop.hidden && (lb.hidden && sm.hidden && (!td || td.hidden))) {
        e.stopPropagation(); closePop(false); focusEl(btns[viewBi >= 0 ? viewBi : 0]);
      }
    }, true);
    window.addEventListener("resize", function () {
      if (!pop.hidden && viewBi >= 0 && btns[viewBi]) placePop(btns[viewBi]);
    });
    window.addEventListener("hashchange", function () { if (!pop.hidden) closePop(false); });
  })();

  /* ---------------- 八音盒圣诞旋律（Web Audio 原生合成，默认关闭） ---------------- */
  (function () {
    var btn = $("#music-toggle");
    if (!btn) return;
    var actx = null, master = null, timer = null, playing = false;
    function freq(m) { return 440 * Math.pow(2, (m - 69) / 12); }
    // 《Jingle Bells》副歌公开领域旋律（MIDI 音高, 拍数；0 为休止）
    var NOTES = [
      [64, .5], [64, .5], [64, 1], [64, .5], [64, .5], [64, 1], [64, .5], [67, .5], [60, .75], [62, .25], [64, 1.75], [0, .35],
      [65, .5], [65, .5], [65, .5], [65, .5], [65, .5], [64, .5], [64, .5], [67, .5], [67, .5], [65, .5], [62, .5], [60, 2.2]
    ];
    var BEAT = 0.42;
    function makeReverb(ctx) {
      var len = Math.floor(ctx.sampleRate * 1.4), buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (var c = 0; c < 2; c++) {
        var d = buf.getChannelData(c);
        for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8);
      }
      var conv = ctx.createConvolver(); conv.buffer = buf; return conv;
    }
    function scheduleMelody(ctx, out, t0) {
      var t = t0 + 0.06, total = 0;
      NOTES.forEach(function (nd) {
        var dur = nd[1] * BEAT; total += dur;
        if (nd[0] === 0) { t += dur; return; }
        var f = freq(nd[0]);
        var o1 = ctx.createOscillator(), g1 = ctx.createGain();
        o1.type = "sine"; o1.frequency.value = f;
        g1.gain.setValueAtTime(0.0001, t);
        g1.gain.linearRampToValueAtTime(0.14, t + 0.008);
        g1.gain.exponentialRampToValueAtTime(0.0008, t + 1.35);
        o1.connect(g1); g1.connect(out); o1.start(t); o1.stop(t + 1.4);
        var o2 = ctx.createOscillator(), g2 = ctx.createGain();
        o2.type = "sine"; o2.frequency.value = f * 3;
        g2.gain.setValueAtTime(0.0001, t);
        g2.gain.linearRampToValueAtTime(0.032, t + 0.004);
        g2.gain.exponentialRampToValueAtTime(0.0005, t + 0.32);
        o2.connect(g2); g2.connect(out); o2.start(t); o2.stop(t + 0.36);
        t += dur;
      });
      return total;
    }
    function stopMusic() {
      playing = false; btn.setAttribute("aria-pressed", "false");
      if (timer) { clearTimeout(timer); timer = null; }
      var ctx = actx, m = master;
      actx = null; master = null;
      if (ctx && m) {
        try {
          m.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
          setTimeout(function () { ctx.close().catch(function () {}); }, 350);
        } catch (e) {}
      }
    }
    function startMusic() {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { btn.title = "当前浏览器不支持 Web Audio 音频合成"; return; }
      try {
        var ctx = new AC(); actx = ctx;
        master = ctx.createGain(); master.gain.value = 0.85;
        var dry = ctx.createGain(); dry.gain.value = 0.78;
        var wet = ctx.createGain(); wet.gain.value = 0.3;
        var rev = makeReverb(ctx);
        master.connect(dry); dry.connect(ctx.destination);
        master.connect(rev); rev.connect(wet); wet.connect(ctx.destination);
        if (ctx.state === "suspended") ctx.resume();
        var out = master;
        function loop() {
          if (!playing || actx !== ctx) return;
          var dur = scheduleMelody(ctx, out, ctx.currentTime);
          timer = setTimeout(loop, (dur + 1.6) * 1000);
        }
        playing = true; btn.setAttribute("aria-pressed", "true");
        loop();
      } catch (e) { stopMusic(); }
    }
    btn.addEventListener("click", function () { if (playing) stopMusic(); else startMusic(); });
    window.addEventListener("pagehide", function () { if (playing) stopMusic(); });
  })();

  onScroll();
})();
