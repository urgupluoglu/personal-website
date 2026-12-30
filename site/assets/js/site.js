(() => {
  "use strict";
  const doc = document.documentElement;
  doc.classList.add("js");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ---------- year ---------- */
  const y = $("#year"); if (y) y.textContent = String(new Date().getFullYear());

  /* ---------- top bar ---------- */
  const topbar = $(".topbar");
  const narrow = window.matchMedia("(max-width: 1080px)");
  let lastY = window.scrollY;
  // Folding the strip shrinks the sticky bar. The lost height is added back as
  // margin below the bar, so the content underneath doesn't move.
  const setCompact = (on) => {
    if (on === topbar.classList.contains("is-compact")) return;
    if (on) {
      const before = topbar.offsetHeight;
      topbar.classList.add("is-compact");
      topbar.style.marginBottom = (before - topbar.offsetHeight) + "px";
    } else {
      topbar.classList.remove("is-compact");
      topbar.style.marginBottom = "";
    }
  };
  narrow.addEventListener("change", () => { if (!narrow.matches) setCompact(false); });
  const onScroll = () => {
    const yNow = window.scrollY;
    topbar.classList.toggle("is-scrolled", yNow > 8);
    // on small screens, fold the section strip away while scrolling down; bring it back on scroll up
    if (narrow.matches && Math.abs(yNow - lastY) > 6) {
      setCompact(yNow > lastY && yNow > 240);
      lastY = yNow;
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* ---------- active nav ---------- */
  const navLinks = $$(".nav a");
  const sections = navLinks.map(a => $(a.getAttribute("href"))).filter(Boolean);
  if ("IntersectionObserver" in window) {
    const navIO = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          navLinks.forEach(a => {
            const on = a.getAttribute("href") === "#" + e.target.id;
            a.classList.toggle("is-active", on);
            if (on && narrow.matches) { const nav = a.parentElement; nav.scrollTo({ left: a.offsetLeft - 16, behavior: reduceMotion ? "auto" : "smooth" }); }
          });
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(s => navIO.observe(s));
  }

  /* ---------- reveal on scroll ---------- */
  const revealTargets = $$(".section__head, .lens, .thinking__photo, .tracebox, .loop, .built, .contact__copy, .contact__photo, .adrs");
  revealTargets.forEach(el => el.classList.add("reveal"));
  const inView = (el, cb, opts = { threshold: 0.18 }) => {
    if (!("IntersectionObserver" in window)) { cb(); return; }
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach(e => { if (e.isIntersecting) { cb(e.target); obs.unobserve(e.target); } });
    }, opts);
    io.observe(el);
  };
  revealTargets.forEach(el => inView(el, () => el.classList.add("is-in"), { threshold: 0.08 }));

  /* ---------- human / machine view ---------- */
  const machine = $("#machine");
  const switchBtns = $$(".viewswitch__btn");
  const setView = (view, push) => {
    const isMachine = view === "machine";
    document.body.classList.toggle("is-machine", isMachine);
    machine.hidden = !isMachine;
    switchBtns.forEach(b => {
      const on = b.dataset.view === view;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", String(on));
    });
    if (push) history.replaceState(null, "", isMachine ? "#machine" : location.pathname);
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  $$("[data-view]").forEach(b => b.addEventListener("click", () => setView(b.dataset.view, true)));

  /* ---------- ADR filters ---------- */
  const chips = $$(".chip");
  const adrs = $$(".adr");
  chips.forEach(chip => chip.addEventListener("click", () => {
    const f = chip.dataset.filter;
    chips.forEach(c => { const on = c === chip; c.classList.toggle("is-on", on); c.setAttribute("aria-pressed", String(on)); });
    adrs.forEach(a => { a.hidden = !(f === "all" || a.dataset.tags.split(" ").includes(f)); });
  }));

  /* ---------- trace waterfall ---------- */
  const wf = $("#waterfall");
  if (wf) {
    const now = new Date();
    const nowYear = now.getFullYear() + now.getMonth() / 12 + now.getDate() / 365;
    const START = 1999, END = Math.max(2027, Math.ceil(nowYear + 0.4));
    const pct = v => ((v - START) / (END - START)) * 100;
    const axis = $(".waterfall__axis", wf);

    const drawTicks = () => {
      axis.innerHTML = "";
      const step = window.innerWidth < 560 ? 6 : window.innerWidth < 900 ? 4 : 2;
      for (let yr = Math.ceil(START / step) * step; yr < END; yr += step) {
        if (Math.abs(nowYear - yr) < step * 0.6) continue; // keep "now" label readable
        const t = document.createElement("div");
        t.className = "tick"; t.style.left = pct(yr) + "%";
        const s = document.createElement("span"); s.textContent = String(yr); t.appendChild(s);
        axis.appendChild(t);
      }
      const n = document.createElement("div");
      n.className = "tick tick--now"; n.style.left = pct(nowYear) + "%";
      const ns = document.createElement("span"); ns.textContent = "now"; n.appendChild(ns);
      axis.appendChild(n);
    };
    drawTicks();
    let rt; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(drawTicks, 150); });

    $$(".span", wf).forEach((span, i) => {
      // a row may hold several bars (e.g. two degrees); each bar can carry its own start/end
      $$(".span__bar", span).forEach(bar => {
        const src = bar.dataset.start ? bar.dataset : span.dataset;
        const s = parseFloat(src.start);
        const e = src.end === "now" ? nowYear : parseFloat(src.end);
        bar.style.left = pct(s) + "%";
        bar.style.width = (pct(e) - pct(s)) + "%";
        bar.style.transitionDelay = (reduceMotion ? 0 : i * 70) + "ms";
      });
      $$(".span__event", span).forEach(ev => { ev.style.left = pct(parseFloat(ev.dataset.at)) + "%"; });

      const row = $(".span__row", span);
      const attrs = $(".span__attrs", span);
      row.addEventListener("click", () => {
        const open = row.getAttribute("aria-expanded") === "true";
        $$(".span__row[aria-expanded='true']", wf).forEach(r => {
          if (r !== row) { r.setAttribute("aria-expanded", "false"); r.nextElementSibling.hidden = true; }
        });
        row.setAttribute("aria-expanded", String(!open));
        attrs.hidden = open;
      });
    });
    inView(wf, () => wf.classList.add("is-in"), { threshold: 0.25 });
  }

  /* ---------- agent loop highlight ---------- */
  const steps = $$(".loop__step");
  if (steps.length && !reduceMotion) {
    let idx = 0, timer = null;
    const tick = () => { steps.forEach((s, i) => s.classList.toggle("is-active", i === idx)); idx = (idx + 1) % steps.length; };
    inView($(".loop"), () => { tick(); timer = setInterval(tick, 1400); });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && timer) { clearInterval(timer); timer = null; }
      else if (!document.hidden && !timer && idx) { timer = setInterval(tick, 1400); }
    });
  }

  /* ---------- Flow a Change ---------- */
  // Without JavaScript every stage is a readable list. Here each case becomes
  // a tab list of stages with one open stage, previous and next.
  const flow = $("#flow");
  if (flow) {
    flow.classList.add("is-enhanced");
    // An address that points into this section follows the selected stage. It
    // replaces the history entry, so Back still leaves the section in one step.
    const syncAddress = (id) => { if (location.hash.startsWith("#flow")) history.replaceState(null, "", "#" + id); };
    // Stages and cases use the same clicks and keys.
    const wireTabs = (tabs, select) => tabs.forEach((b, i) => {
      b.addEventListener("click", () => select(i));
      b.addEventListener("keydown", ev => {
        const last = tabs.length - 1, next = Math.min(i + 1, last), previous = Math.max(i - 1, 0);
        const to = { ArrowRight: next, ArrowDown: next, ArrowLeft: previous, ArrowUp: previous, Home: 0, End: last }[ev.key];
        if (to === undefined) return;
        ev.preventDefault(); select(to, true);
      });
    });
    $$(".flowcase", flow).forEach(fc => {
      const stages = $$(".stage", fc);
      const rail = $(".flowcase__rail", fc);
      const nav = $(".flowcase__nav", fc);
      // The stages become tab panels, so the list no longer acts as a list.
      $(".flowcase__stages", fc).setAttribute("role", "none");
      const prev = $(".flowcase__prev", nav), next = $(".flowcase__next", nav);
      const tabs = stages.map(st => {
        const b = document.createElement("button");
        b.type = "button"; b.id = st.id + "-tab";
        b.setAttribute("role", "tab"); b.setAttribute("aria-controls", st.id);
        const n = document.createElement("span"); n.className = "rail__n"; n.textContent = $(".stage__n", st).textContent;
        const l = document.createElement("span"); l.className = "rail__label"; l.textContent = st.dataset.label;
        b.append(n, l);
        st.setAttribute("role", "tabpanel"); st.setAttribute("aria-labelledby", b.id); st.tabIndex = 0;
        rail.appendChild(b);
        return b;
      });
      let current = 0;
      const show = (i, focus) => {
        current = i;
        tabs.forEach((b, j) => { b.setAttribute("aria-selected", String(j === i)); b.tabIndex = j === i ? 0 : -1; });
        stages.forEach((st, j) => { st.hidden = j !== i; });
        prev.disabled = i === 0; next.disabled = i === stages.length - 1;
        prev.textContent = "← " + (i > 0 ? stages[i - 1].dataset.label : "Previous");
        next.textContent = (i < stages.length - 1 ? stages[i + 1].dataset.label : "Next") + " →";
        if (focus) tabs[i].focus();
      };
      const select = (i, focus) => { show(i, focus); syncAddress(stages[i].id); };
      wireTabs(tabs, select);
      prev.addEventListener("click", () => select(Math.max(current - 1, 0)));
      next.addEventListener("click", () => select(Math.min(current + 1, stages.length - 1)));
      rail.hidden = false; nav.hidden = false;
      show(0);
    });

    // The case selector: one case at a time.
    const cases = $$(".flowcase", flow);
    const picker = $(".flow__picker", flow);
    if (picker && cases.length > 1) {
      const caseTabs = cases.map(fc => {
        const b = document.createElement("button");
        b.type = "button"; b.id = fc.id + "-case";
        b.setAttribute("role", "tab"); b.setAttribute("aria-controls", fc.id);
        b.textContent = $(".flowcase__title", fc).textContent;
        fc.setAttribute("role", "tabpanel"); fc.setAttribute("aria-labelledby", b.id);
        picker.appendChild(b);
        return b;
      });
      const pick = (i, focus) => {
        caseTabs.forEach((b, j) => { b.setAttribute("aria-selected", String(j === i)); b.tabIndex = j === i ? 0 : -1; });
        cases.forEach((fc, j) => { fc.hidden = j !== i; });
        if (focus) caseTabs[i].focus();
      };
      const select = (i, focus) => { pick(i, focus); syncAddress($(".stage:not([hidden])", cases[i]).id); };
      wireTabs(caseTabs, select);
      picker.hidden = false;
      pick(0);
    }
  }

  /* ---------- links to one decision, case or stage ---------- */
  // Runs on load, for links on the page and for Back and Forward. The browser
  // scrolls to sections by itself. Here the target may have to be revealed first.
  const reveal = () => {
    const id = location.hash.slice(1), target = document.getElementById(id);
    const isMachine = document.body.classList.contains("is-machine");
    if (id === "machine") { if (!isMachine) setView("machine", false); return; }
    const inMain = $("main").contains(target);
    if (isMachine && (inMain || !id)) setView("human", false);
    if (!inMain) return;

    const flowcase = target.closest(".flowcase");
    if (target.matches(".adr")) {
      if (target.hidden) chips[0].click(); // the first filter shows all decisions
      target.open = true;
    } else if (flowcase) {
      $("#" + flowcase.id + "-case").click();
      if (target.matches(".stage")) $("#" + id + "-tab").click();
    } else if (!isMachine) return;
    target.scrollIntoView({ behavior: "instant" });
  };
  window.addEventListener("hashchange", () => {
    // Back from a decision: opening it moved the career down, so return to the reference itself.
    const followed = history.state?.followed;
    reveal();
    if (!followed) return;
    history.replaceState({ followed }, ""); // selecting a stage in reveal() clears it
    $(`.adr-ref a[href="${followed}"]`).scrollIntoView({ block: "center", behavior: "instant" });
  });
  document.addEventListener("click", ev => {
    const link = ev.target.closest('a[href^="#"]');
    if (!link || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return; // opens elsewhere
    if (link.hash === location.hash) reveal(); // the current address again fires no hashchange
    else if (link.closest(".adr-ref")) history.replaceState({ followed: link.hash }, "");
  });
  reveal();

  /* ---------- swipe rows (small screens): dots that follow the scroll position ---------- */
  $$("[data-swipe]").forEach(row => {
    const items = Array.from(row.children);
    if (items.length < 2) return;
    const dots = document.createElement("div");
    dots.className = "swipe-dots"; dots.setAttribute("aria-hidden", "true");
    items.forEach(() => dots.appendChild(document.createElement("i")));
    const label = document.createElement("span"); label.textContent = row.dataset.swipe + " · swipe";
    dots.appendChild(label);
    row.after(dots);
    // On phones the row scrolls sideways, so keyboard users need to be able to focus it.
    const phone = window.matchMedia("(max-width: 560px)");
    const focusable = () => (phone.matches ? row.setAttribute("tabindex", "0") : row.removeAttribute("tabindex"));
    phone.addEventListener("change", focusable);
    focusable();
    const marks = $$("i", dots);
    const update = () => {
      const x = row.scrollLeft, w = items[0].getBoundingClientRect().width + 12;
      const atEnd = x + row.clientWidth >= row.scrollWidth - 4;
      const i = atEnd ? items.length - 1 : Math.round(x / w);
      marks.forEach((m, k) => m.classList.toggle("is-on", k === i));
    };
    row.addEventListener("scroll", update, { passive: true }); update();
  });

  /* ---------- floating email button (small screens) ---------- */
  const fab = $(".fab");
  if (fab && "IntersectionObserver" in window) {
    // Hidden while the contact section, Flow a Change or an open role or decision is on screen, so it never covers them.
    let pastHero = false, contactVisible = false, flowVisible = false;
    const openDetails = new Set();
    const sync = () => fab.classList.toggle("is-shown", pastHero && !contactVisible && !flowVisible && !openDetails.size);
    new IntersectionObserver(([e]) => { pastHero = !e.isIntersecting; sync(); }).observe($(".hero"));
    new IntersectionObserver(([e]) => { contactVisible = e.isIntersecting; sync(); }, { threshold: 0.05 }).observe($("#contact"));
    // Closed content isn't rendered, so closing it counts as leaving the screen.
    const details = new IntersectionObserver(es => { es.forEach(e => openDetails[e.isIntersecting ? "add" : "delete"](e.target)); sync(); });
    $$(".span__attrs, .adr__body").forEach(el => details.observe(el));
    if (flow) new IntersectionObserver(([e]) => { flowVisible = e.isIntersecting; sync(); }).observe(flow);
  }

  /* ---------- copy email ---------- */
  $$("[data-copy]").forEach(btn => btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      btn.textContent = "Copied ✓"; btn.classList.add("is-done");
      setTimeout(() => { btn.textContent = "Copy"; btn.classList.remove("is-done"); }, 1800);
    } catch { window.location.href = "mailto:" + btn.dataset.copy; }
  }));
})();
