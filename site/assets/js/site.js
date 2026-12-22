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
  const revealTargets = $$(".section__head, .lens, .thinking__photo, .tracebox, .loop, .built, .caught, .principles, .terminal, .contact__copy, .contact__photo, .adrs");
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

  /* ---------- build log typing ---------- */
  const log = $("#buildlog");
  if (log) {
    const lines = [
      ["p", "$ agent brief --from owner"],
      ["o", "  “A personal website that uses my pictures and CVs."],
      ["o", "   Professional, but not boring. I'm open to innovative ideas.”"],
      ["p", "$ agent read ./cv/*.docx ./photos/*"],
      ["ok", "  ✓ 4 CVs · 11 roles · 18 years · 3 photos"],
      ["p", "$ agent propose --concept"],
      ["h", "  → decision log as ADRs"],
      ["h", "  → career rendered as a distributed trace"],
      ["h", "  → human / machine views + llms.txt"],
      ["p", "$ agent build --static --no-tracking --self-host-fonts"],
      ["ok", "  ✓ index.html  site.css  site.js  llms.txt  profile.json"],
      ["p", "$ agent verify --browser --viewports 375,1440"],
      ["ok", "  ✓ layout  ✓ links  ✓ zero third-party requests"],
      ["p", "$ human approve --release"],
      ["ok", "  ✓ release gate: owner"],
      ["p", "$ wrangler pages deploy ./site --project-name urgupluoglu"],
      ["ok", "  ✓ live at https://urgupluoglu.pages.dev"],
    ];
    const render = (n, partial) => {
      log.innerHTML = "";
      lines.slice(0, n).forEach(([cls, text]) => {
        const sp = document.createElement("span"); sp.className = cls; sp.textContent = text + "\n"; log.appendChild(sp);
      });
      if (partial) {
        const [cls, text] = partial; const sp = document.createElement("span"); sp.className = cls; sp.textContent = text; log.appendChild(sp);
      }
      const c = document.createElement("span"); c.className = "cursor"; log.appendChild(c);
    };
    if (reduceMotion) { render(lines.length); }
    else {
      render(0);
      inView(log, () => {
        let li = 0, ci = 0;
        const step = () => {
          if (li >= lines.length) return;
          const [cls, text] = lines[li];
          if (cls === "p") {
            ci += 2;
            if (ci >= text.length) { li++; ci = 0; render(li); setTimeout(step, 260); }
            else { render(li, [cls, text.slice(0, ci)]); setTimeout(step, 18); }
          } else { li++; render(li); setTimeout(step, 140); }
        };
        step();
      }, { threshold: 0.4 });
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
    let pastHero = false, contactVisible = false;
    const sync = () => fab.classList.toggle("is-shown", pastHero && !contactVisible);
    new IntersectionObserver(([e]) => { pastHero = !e.isIntersecting; sync(); }).observe($(".hero"));
    new IntersectionObserver(([e]) => { contactVisible = e.isIntersecting; sync(); }, { threshold: 0.05 }).observe($("#contact"));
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
