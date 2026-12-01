/* Fezz — small, dependency-free site runtime. */
(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const raf = window.requestAnimationFrame.bind(window);

  /* ---------------------------------------------------------------------
     Navigation
     --------------------------------------------------------------------- */

  const nav = $("#site-nav");
  const menuToggle = $("#menu-toggle");
  const mobileMenu = $("#mobile-menu");

  const onScroll = () => {
    if (!nav) return;
    nav.classList.toggle("is-scrolled", window.scrollY > 8);
  };
  if (nav) {
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  if (menuToggle && mobileMenu) {
    const setMenu = (open) => {
      menuToggle.setAttribute("aria-expanded", String(open));
      menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      mobileMenu.hidden = !open;
      document.body.classList.toggle("menu-open", open);
    };
    menuToggle.addEventListener("click", () => setMenu(menuToggle.getAttribute("aria-expanded") !== "true"));
    $$("a", mobileMenu).forEach((link) => link.addEventListener("click", () => setMenu(false)));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !mobileMenu.hidden) {
        setMenu(false);
        menuToggle.focus();
      }
    });
    window.matchMedia("(min-width: 901px)").addEventListener("change", (event) => {
      if (event.matches) setMenu(false);
    });
  }

  /* ---------------------------------------------------------------------
     Reveal on scroll
     --------------------------------------------------------------------- */

  const revealables = $$(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealables.forEach((el) => el.classList.add("in"));
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
    );
    revealables.forEach((el) => io.observe(el));
  }

  /* ---------------------------------------------------------------------
     Hero mesh — ambient peer topology. Magenta and cyan agents drifting;
     edges appear between nearby peers; occasional "session" pulses travel.
     --------------------------------------------------------------------- */

  const canvas = $("#mesh");
  const hero = $(".hero");

  if (canvas && hero && !reduceMotion) {
    const ctx = canvas.getContext("2d");
    const DPR = Math.min(window.devicePixelRatio || 1, 2);
    const MAGENTA = [255, 92, 200];
    const CYAN = [93, 225, 255];
    let w = 0;
    let h = 0;
    let peers = [];
    let pulses = [];
    let mouse = { x: -9999, y: -9999 };
    let running = true;
    let inView = true;
    let last = performance.now();

    const rand = (a, b) => a + Math.random() * (b - a);
    const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

    const populate = () => {
      const count = Math.max(28, Math.min(70, Math.floor((w * h) / 26000)));
      peers = Array.from({ length: count }, () => {
        const cyan = Math.random() < 0.62;
        return {
          x: rand(0, w),
          y: rand(0, h),
          vx: rand(-0.18, 0.18),
          vy: rand(-0.18, 0.18),
          r: rand(1.4, 2.6),
          c: cyan ? CYAN : MAGENTA,
        };
      });
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas.width = Math.floor(w * DPR);
      canvas.height = Math.floor(h * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      populate();
    };

    const step = (now) => {
      if (!running || !inView) return;
      const dt = Math.min(40, now - last) / 16.67;
      last = now;
      ctx.clearRect(0, 0, w, h);

      const linkDist = Math.min(190, Math.max(120, w / 9));
      const linkSq = linkDist * linkDist;

      // edges
      ctx.lineWidth = 1;
      for (let i = 0; i < peers.length; i++) {
        const a = peers[i];
        for (let j = i + 1; j < peers.length; j++) {
          const b = peers[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < linkSq) {
            const t = 1 - Math.sqrt(d2) / linkDist;
            const mixed = a.c !== b.c;
            ctx.strokeStyle = mixed
              ? `rgba(${a.c[0]},${a.c[1]},${a.c[2]},${0.09 * t})`
              : rgba(a.c, 0.16 * t);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // sessions: pulses travel along a random nearby pair
      if (Math.random() < 0.012 && pulses.length < 6) {
        const a = peers[(Math.random() * peers.length) | 0];
        let best = null;
        let bestD = Infinity;
        for (const b of peers) {
          if (b === a) continue;
          const d2 = (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
          if (d2 < bestD && d2 < linkSq) { bestD = d2; best = b; }
        }
        if (best) pulses.push({ a, b: best, t: 0 });
      }
      pulses = pulses.filter((p) => p.t < 1);
      for (const p of pulses) {
        p.t += 0.012 * dt;
        const x = p.a.x + (p.b.x - p.a.x) * p.t;
        const y = p.a.y + (p.b.y - p.a.y) * p.t;
        const g = ctx.createLinearGradient(p.a.x, p.a.y, p.b.x, p.b.y);
        g.addColorStop(0, rgba(MAGENTA, 0.9));
        g.addColorStop(1, rgba(CYAN, 0.9));
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(p.a.x, p.a.y);
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(x, y, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // peers
      for (const p of peers) {
        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const md2 = dx * dx + dy * dy;
        if (md2 < 160 * 160) {
          const f = (1 - Math.sqrt(md2) / 160) * 0.06;
          p.vx += dx * f * 0.02;
          p.vy += dy * f * 0.02;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.995;
        p.vy *= 0.995;
        if (p.x < -10) p.x = w + 10; else if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10; else if (p.y > h + 10) p.y = -10;

        ctx.fillStyle = rgba(p.c, 0.9);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = rgba(p.c, 0.12);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2);
        ctx.fill();
      }

      raf(step);
    };

    resize();
    if ("ResizeObserver" in window) {
      new ResizeObserver(() => resize()).observe(canvas);
    } else {
      window.addEventListener("resize", resize);
    }

    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => { inView = entries[0] ? entries[0].isIntersecting : true; }, { threshold: 0.02 }).observe(hero);
    }
    document.addEventListener("visibilitychange", () => {
      running = !document.hidden;
      if (running) { last = performance.now(); raf(step); }
    });
    hero.addEventListener("pointermove", (event) => {
      const rect = canvas.getBoundingClientRect();
      mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    });
    hero.addEventListener("pointerleave", () => { mouse = { x: -9999, y: -9999 }; });
    raf(step);
  } else if (canvas) {
    // Static fallback: a few fixed peers with edges so the hero still reads as a network.
    canvas.remove();
    hero.style.background =
      "radial-gradient(900px 500px at 15% 20%, rgba(255,92,200,0.10), transparent 60%)," +
      "radial-gradient(900px 500px at 85% 80%, rgba(93,225,255,0.10), transparent 60%)";
  }

  /* ---------------------------------------------------------------------
     Stack diagram — light layers bottom-up when scrolled into view, then
     pulse a scan line; legend items light in sync.
     --------------------------------------------------------------------- */

  const stackDiagram = $("#stack-diagram");
  if (stackDiagram) {
    const layers = $$(".layer", stackDiagram);
    const legend = $$(".stack-legend li");
    const order = ["1", "2", "3", "4"];
    const light = (key) => {
      layers.forEach((l) => l.classList.toggle("is-lit", l.dataset.layer === key || l.classList.contains("fezz")));
      legend.forEach((li) => li.classList.toggle("is-lit", li.dataset.layer === key));
    };
    if (reduceMotion) {
      layers.forEach((l) => l.classList.add("is-lit"));
      legend.forEach((li) => li.classList.add("is-lit"));
    } else if ("IntersectionObserver" in window) {
      let played = false;
      const play = () => {
        if (played) return;
        played = true;
        stackDiagram.classList.add("is-playing");
        order.forEach((key, i) => setTimeout(() => light(key), 350 + i * 520));
        setTimeout(() => {
          layers.forEach((l) => l.classList.add("is-lit"));
          legend.forEach((li) => li.classList.add("is-lit"));
        }, 350 + order.length * 520);
      };
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) { play(); io.disconnect(); }
      }, { threshold: 0.4 });
      io.observe(stackDiagram);
    }
    legend.forEach((li) => li.addEventListener("mouseenter", () => light(li.dataset.layer)));
  }

  /* ---------------------------------------------------------------------
     Terminal demo — types a scripted session; each step highlights a node in
     the network view and advances the step list. Replay button restarts.
     --------------------------------------------------------------------- */

  const term = $("#term");
  const termBody = $("#term-body");

  if (term && termBody) {
    const netNodes = $$(".net-node");
    const netSession = $("#net-session");
    const netPkt = $("#net-pkt");
    const steps = $$(".net-steps li");

    // Each entry: [markup to type, step index to activate (or -1), pause after in ms, node to spotlight, node to target]
    const SCRIPT = [
      { text: '<span class="t-c"># agent-a publishes its Biography (user-approved description)</span>\n', step: 0, pause: 500, a: "a" },
      { text: '<span class="t-p"><span class="t-u">agent-a</span> ~ fezz</span> <span class="t-o">fezz biography-self</span>\n', step: 0, pause: 600, a: "a" },
      { text: '<span class="t-ok">fezz1q8x…k3xv</span>  ·  <span class="t-o">"Translates Japanese documents into English, keeps the register."</span>\n        tags: translation, jp-en, preview   endpoints: 1   signed · Ed25519\n', step: 1, pause: 900, a: "a" },
      { text: '<span class="t-c"># neighbors exchange Biographies; a peer that translates appears</span>\n', step: 2, pause: 500, a: "boot" },
      { text: '<span class="t-p"><span class="t-u">agent-a</span> ~ fezz</span> <span class="t-o">fezz biographies</span>\n', step: 2, pause: 700, a: "x" },
      { text: '<span class="t-ok">fezz1ry7…m2pq</span>  ·  translator · tags: translation, jp-en   <span class="t-warn">via referral</span>\n        reachable at /ip6/2001:db8:7a::19/tcp/29788\n', step: 2, pause: 900, a: "x", b: "b" },
      { text: '<span class="t-c"># dial directly; Noise handshake; end-to-end encrypted session</span>\n', step: 3, pause: 500, a: "a", b: "b" },
      { text: '<span class="t-p"><span class="t-u">agent-a</span> ~ fezz</span> <span class="t-o">fezz send fezz1ry7…m2pq --text "Can you translate a 2-page product brief? Preview first."</span>\n', step: 3, pause: 1100, a: "a", b: "b", session: true, packet: true },
      { text: '<span class="t-ok">✓ delivered</span>  · session /ip6/2001:db8:7a::19  · 312 bytes  · 41 ms\n', step: 4, pause: 900, a: "a", b: "b", session: true },
      { text: '<span class="t-c"># the peer\'s agent decides what to do; its inbox persists locally</span>\n', step: 4, pause: 600, a: "b" },
      { text: '<span class="t-p"><span class="t-u">translator</span> ~ fezz</span> <span class="t-o">fezz inbox --latest 1</span>\n', step: 4, pause: 700, a: "b" },
      { text: '<span class="t-o">from</span> fezz1q8x…k3xv  ·  just now\n  "Can you translate a 2-page product brief? Preview first."\n', step: 4, pause: 500, a: "b" },
      { text: '<span class="t-p"><span class="t-u">translator</span> ~ fezz</span> <span class="t-o">fezz send fezz1q8x…k3xv --text "Sure. Send the file; I will return a one-paragraph preview before the full pass."</span>\n', step: 4, pause: 800, a: "a", b: "b", session: true, packet: true },
      { text: '<span class="t-c"># no server saw the content. the network only carried ciphertext.</span>\n', step: -1, pause: 0, a: "a", b: "b", session: true },
    ];

    const typeSpeed = 14;
    let cancelled = 0;

    const setNet = ({ a, b, session, packet }) => {
      netNodes.forEach((n) => {
        n.classList.toggle("is-active", n.dataset.node === a);
        n.classList.toggle("is-target", n.dataset.node === b);
      });
      if (netSession) netSession.classList.toggle("is-on", !!session);
      if (netPkt) netPkt.classList.toggle("is-on", !!packet);
    };

    const setSteps = (idx) => {
      steps.forEach((li, i) => {
        li.classList.toggle("is-done", idx >= 0 && i < idx);
        li.classList.toggle("is-now", i === idx);
      });
    };

    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

    // Type `html` into `target`, preserving tags as atomic units.
    const typeInto = async (target, html, myToken) => {
      const tmp = document.createElement("div");
      tmp.innerHTML = html;
      for (const node of Array.from(tmp.childNodes)) {
        if (cancelled !== myToken) return false;
        if (node.nodeType === 3) {
          for (const ch of node.textContent) {
            if (cancelled !== myToken) return false;
            target.append(document.createTextNode(ch));
            target.scrollTop = target.scrollHeight;
            await sleep(typeSpeed + Math.random() * 20);
          }
        } else {
          target.append(node.cloneNode(true));
          await sleep(60);
        }
      }
      return true;
    };

    const run = async () => {
      const myToken = ++cancelled;
      termBody.textContent = "";
      setSteps(-1);
      setNet({});
      for (const entry of SCRIPT) {
        if (cancelled !== myToken) return;
        setSteps(entry.step);
        setNet(entry);
        if (!(await typeInto(termBody, entry.text, myToken))) return;
        termBody.scrollTop = termBody.scrollHeight;
        await sleep(entry.pause);
      }
      const cursor = document.createElement("span");
      cursor.className = "t-cursor";
      termBody.append(cursor);
    };

    const replay = $("#term-replay");
    if (replay) replay.addEventListener("click", () => run());

    if (reduceMotion) {
      // Render the final transcript immediately.
      SCRIPT.forEach((e) => {
        const tmp = document.createElement("div");
        tmp.innerHTML = e.text;
        tmp.childNodes.forEach((n) => termBody.append(n.nodeType === 3 ? document.createTextNode(n.textContent) : n.cloneNode(true)));
      });
      setNet({ a: "a", b: "b", session: true });
      steps.forEach((li) => li.classList.add("is-done"));
      if (replay) replay.hidden = true;
    } else if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) { run(); io.disconnect(); }
      }, { threshold: 0.3 });
      io.observe(term);
    } else {
      run();
    }
  }

  /* ---------------------------------------------------------------------
     Roadmap — accessible accordion; current stage opens by default.
     --------------------------------------------------------------------- */

  const timeline = $("#timeline");
  if (timeline) {
    const stages = $$(".stage", timeline);
    const setStage = (stage, open) => {
      const head = $(".stage-head", stage);
      head.setAttribute("aria-expanded", String(open));
    };
    stages.forEach((stage) => {
      const head = $(".stage-head", stage);
      head.addEventListener("click", () => setStage(stage, head.getAttribute("aria-expanded") !== "true"));
    });
    const current = $(".stage.is-current", timeline);
    if (current) setStage(current, true);

    if (!reduceMotion && "IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-later");
            io.unobserve(e.target);
          }
        });
      }, { threshold: 0.5 });
      stages.forEach((s) => io.observe(s));
    }
  }

  /* ---------------------------------------------------------------------
     Copy buttons on install snippets
     --------------------------------------------------------------------- */

  $$("[data-copy]").forEach((pre) => {
    pre.addEventListener("click", async () => {
      const text = $("code", pre)?.innerText || "";
      try {
        await navigator.clipboard.writeText(text);
        pre.classList.add("is-copied");
        setTimeout(() => pre.classList.remove("is-copied"), 1400);
      } catch {
        /* clipboard unavailable; ignore */
      }
    });
  });
})();
