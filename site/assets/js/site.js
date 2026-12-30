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
  if (location.hash === "#machine") setView("machine", false);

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
      tabs.forEach((b, i) => {
        b.addEventListener("click", () => show(i));
        b.addEventListener("keydown", ev => {
          const last = tabs.length - 1;
          const to = { ArrowRight: Math.min(i + 1, last), ArrowDown: Math.min(i + 1, last), ArrowLeft: Math.max(i - 1, 0), ArrowUp: Math.max(i - 1, 0), Home: 0, End: last }[ev.key];
          if (to === undefined) return;
          ev.preventDefault(); show(to, true);
        });
      });
      prev.addEventListener("click", () => show(Math.max(current - 1, 0)));
      next.addEventListener("click", () => show(Math.min(current + 1, stages.length - 1)));
      rail.hidden = false; nav.hidden = false;
      show(0);
    });

    // The case selector: one case at a time, the same keys as the stage rail.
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
      caseTabs.forEach((b, i) => {
        b.addEventListener("click", () => pick(i));
        b.addEventListener("keydown", ev => {
          const last = caseTabs.length - 1;
          const to = { ArrowRight: Math.min(i + 1, last), ArrowDown: Math.min(i + 1, last), ArrowLeft: Math.max(i - 1, 0), ArrowUp: Math.max(i - 1, 0), Home: 0, End: last }[ev.key];
          if (to === undefined) return;
          ev.preventDefault(); pick(to, true);
        });
      });
      picker.hidden = false;
      pick(0);
    }
  }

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
    // Hidden while the contact section, Flow a Change or an open career role is on screen, so it never covers them.
    let pastHero = false, contactVisible = false, flowVisible = false;
    const openRoles = new Set();
    const sync = () => fab.classList.toggle("is-shown", pastHero && !contactVisible && !flowVisible && !openRoles.size);
    new IntersectionObserver(([e]) => { pastHero = !e.isIntersecting; sync(); }).observe($(".hero"));
    new IntersectionObserver(([e]) => { contactVisible = e.isIntersecting; sync(); }, { threshold: 0.05 }).observe($("#contact"));
    // A closed role has no size, so closing it counts as leaving the screen.
    const roles = new IntersectionObserver(es => { es.forEach(e => openRoles[e.isIntersecting ? "add" : "delete"](e.target)); sync(); });
    $$(".span__attrs").forEach(role => roles.observe(role));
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
