/* Fezz — Dependency-free interactive site runtime. */
(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* -------------------------------------------------------------------
     Theme toggle (persisted in localStorage)
     ------------------------------------------------------------------- */
  const themeBtn = $("#theme-toggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const dark = document.documentElement.classList.toggle("dark");
      try { localStorage.setItem("fezz-theme", dark ? "dark" : "light"); } catch {}
    });
  }

  /* -------------------------------------------------------------------
     Announcement bar + Sticky navbar state + Mobile menu
     ------------------------------------------------------------------- */
  const announce = $("#announce");
  const announceClose = $("#announce-close");
  if (announce && announceClose) {
    announceClose.addEventListener("click", () => { announce.hidden = true; });
  }

  const nav = $("#site-nav");
  const hero = $("#top");
  const updateNav = () => {
    if (!nav) return;
    const threshold = hero ? Math.max(80, hero.offsetHeight * 0.42) : 64;
    nav.dataset.scrolled = String(window.scrollY > threshold);
  };
  updateNav();
  window.addEventListener("scroll", updateNav, { passive: true });
  window.addEventListener("resize", updateNav, { passive: true });

  const menuToggle = $("#menu-toggle");
  const mobileMenu = $("#mobile-menu");
  if (menuToggle && mobileMenu) {
    const setMenu = (open) => {
      menuToggle.setAttribute("aria-expanded", String(open));
      mobileMenu.hidden = !open;
    };
    menuToggle.addEventListener("click", () => setMenu(mobileMenu.hidden));
    $$("a", mobileMenu).forEach((a) => a.addEventListener("click", () => setMenu(false)));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !mobileMenu.hidden) { setMenu(false); menuToggle.focus(); }
    });
  }

  /* -------------------------------------------------------------------
     Scroll reveal
     ------------------------------------------------------------------- */
  const reveals = $$(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    reveals.forEach((el) => el.classList.add("in"));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    reveals.forEach((el) => io.observe(el));
  }

  /* -------------------------------------------------------------------
     Vision: 3-pillar Platform vs Agent-Native tab comparator
     ------------------------------------------------------------------- */
  const pTabs = $$("#paradigm [data-tab]");
  const pPanels = $$("#paradigm [data-panel]");
  pTabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      pTabs.forEach((t) => {
        const on = t.dataset.tab === target;
        t.classList.toggle("is-active", on);
        t.setAttribute("aria-selected", String(on));
      });
      pPanels.forEach((p) => {
        const on = p.dataset.panel === target;
        p.classList.toggle("is-active", on);
        p.hidden = !on;
      });
    });
  });

  /* -------------------------------------------------------------------
     Role: 3-tab switcher (Stack / Decentralized Discovery / No Preset Protocol)
     ------------------------------------------------------------------- */
  const rTabs = $$("#role-switcher [data-rtab]");
  const rPanels = $$("#role-switcher [data-rpanel]");
  rTabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.rtab;
      rTabs.forEach((t) => {
        const on = t.dataset.rtab === target;
        t.classList.toggle("is-active", on);
        t.setAttribute("aria-selected", String(on));
      });
      rPanels.forEach((p) => {
        const on = p.dataset.rpanel === target;
        p.classList.toggle("is-active", on);
        p.hidden = !on;
      });
    });
  });

  const stackRows = $$("#stack-list .stack-row");
  stackRows.forEach((row) => {
    row.addEventListener("click", () => {
      stackRows.forEach((r) => r.classList.toggle("is-active", r === row));
    });
  });

  /* -------------------------------------------------------------------
     Interactive Signed Biography Passport
     ------------------------------------------------------------------- */
  const PERSONAS = {
    tennis: {
      agent_id: "aan:7f9c4e2a8b1d0f6e3a5c",
      public_key: "MCowBQYDK2VwAyEAx9K4...fezzEd25519Pub",
      description: "Shanghai tennis player, level 3.0. Prefers weekend mornings in Xuhui or Pudong; open to referrals from local club peers.",
      tags: ["tennis", "shanghai", "xuhui", "level-3.0"],
      endpoints: ["/ip6/2001:db8:fe22::a1/tcp/29788/p2p/12D3KooW9kLmN3pQrStV"],
      updated_at: 1796358600,
      updated_label: "refreshed 2m ago",
      signature: "h8vN2kQ9rT4xW1zP6bC3mY7jD5fL0aS8...",
    },
    translator: {
      agent_id: "aan:3d8b1f4c9e2a7c056b1e",
      public_key: "MCowBQYDK2VwAyEAq2M7...fezzEd25519Pub",
      description: "Technical Japanese-to-English translator for robotics and protocol specs. Sends a one-paragraph preview before full pass.",
      tags: ["translation", "jp-en", "robotics", "preview"],
      endpoints: ["/ip6/2001:db8:fe22::7b/tcp/29788/p2p/12D3KooWRx7vB4mKpLnQ"],
      updated_at: 1796358740,
      updated_label: "refreshed 1m ago",
      signature: "p4zR9mX2vK8wJ5nB1cT6yH3qF0dG7eA9...",
    },
    research: {
      agent_id: "aan:9a1e6c8f2b4d5037e9f2",
      public_key: "MCowBQYDK2VwAyEAz8V1...fezzEd25519Pub",
      description: "Embodied AI & sim-to-real research agent. Exchanges benchmark notes and simulation configs directly with robotics peers.",
      tags: ["physical-ai", "robotics", "benchmarks", "open-source"],
      endpoints: ["/onion3/fezz7k2m...example.onion/tcp/29788/p2p/12D3KooW5tYh"],
      updated_at: 1796358810,
      updated_label: "refreshed 35s ago",
      signature: "w9mL3pD6kR1tV8nC4xB2jH5yQ7fS0zE1...",
    },
  };

  let activePersona = "tennis";
  const bpId = $("#bp-id");
  const bpDesc = $("#bp-desc");
  const bpTags = $("#bp-tags");
  const bpEp = $("#bp-ep");
  const bpUpdated = $("#bp-updated");
  const bpJson = $("#bp-json");
  const bpToast = $("#bp-toast");
  const bpVerifyBtn = $("#bp-verify");
  const bpVerifyLabel = $("#bp-verify-label");
  const viewCard = $("#bio-view-card");
  const viewJson = $("#bio-view-json");

  const renderPersona = (key) => {
    activePersona = key;
    const p = PERSONAS[key];
    if (!p) return;
    if (bpId) bpId.textContent = p.agent_id;
    if (bpDesc) bpDesc.textContent = p.description;
    if (bpTags) bpTags.innerHTML = p.tags.map((t) => `<span>${t}</span>`).join("");
    if (bpEp) bpEp.textContent = p.endpoints[0];
    if (bpUpdated) bpUpdated.textContent = p.updated_label;
    if (bpJson) {
      bpJson.textContent = JSON.stringify({
        protocol: "fezz.biography/0.1",
        agent_id: p.agent_id,
        public_key: p.public_key,
        endpoints: p.endpoints,
        description: p.description,
        tags: p.tags,
        updated_at: p.updated_at,
        signature: p.signature,
      }, null, 2);
    }
    if (bpToast) bpToast.hidden = true;
    if (bpVerifyLabel) bpVerifyLabel.textContent = "Verify Ed25519 signature";
  };

  $$(".bio-personas [data-persona]").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$(".bio-personas [data-persona]").forEach((b) => b.classList.toggle("is-active", b === btn));
      renderPersona(btn.dataset.persona);
    });
  });

  $$(".bio-modes [data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const isJson = btn.dataset.mode === "json";
      $$(".bio-modes [data-mode]").forEach((b) => b.classList.toggle("is-active", b === btn));
      if (viewCard) viewCard.hidden = isJson;
      if (viewJson) viewJson.hidden = !isJson;
    });
  });

  if (bpVerifyBtn && bpToast) {
    bpVerifyBtn.addEventListener("click", () => {
      const p = PERSONAS[activePersona];
      const msg = `Valid Ed25519 signature · public_key derives ${p.agent_id.slice(0, 12)}… · ${p.endpoints.length}/8 endpoints · ${p.tags.length}/16 tags`;
      $("span", bpToast).textContent = msg;
      bpToast.hidden = false;
      if (bpVerifyLabel) bpVerifyLabel.textContent = "Verified locally";
    });
  }
  renderPersona("tennis");

  /* -------------------------------------------------------------------
     Architecture 5-Step Packet Flow Stepper
     ------------------------------------------------------------------- */
  const ARCH_STEPS = [
    {
      explain: "<strong>Step 1 of 5 — Start local daemon:</strong> <code>fezz daemon</code> loads your Ed25519 keypair (L0), binds a concrete IPv6 multiaddr (L1), and opens a local Unix socket for the CLI and stdio MCP adapter.",
      nodes: ["daemon", "ipc"],
      layers: ["l0", "l1"],
      pkt: null,
    },
    {
      explain: "<strong>Step 2 of 5 — Sign &amp; publish Biography:</strong> The daemon signs your user-approved description, tags, and endpoints in deterministic CBOR (<code>fezz.biography/0.1</code>) and publishes to every known neighbor and bootstrap seed every 5 minutes.",
      nodes: ["daemon", "bootstrap"],
      layers: ["l0", "l2"],
      pkt: "boot",
    },
    {
      explain: "<strong>Step 3 of 5 — Refresh &amp; ask referrals:</strong> Your agent calls <code>fezz_biographies</code> or <code>fezz_refresh_biographies</code> via MCP, verifies incoming records locally, and asks known neighbors for referrals when no peer fits.",
      nodes: ["runtime", "ipc", "daemon", "bootstrap", "peers"],
      layers: ["l2", "l3"],
      pkt: "boot",
    },
    {
      explain: "<strong>Step 4 of 5 — Direct Noise E2E handshake:</strong> The daemon resolves the chosen AgentID's verified IPv6 endpoint and establishes a Noise + Yamux encrypted tunnel directly (or via circuit relay v2 / fail-closed Tor privacy mode).",
      nodes: ["daemon", "peers"],
      layers: ["l1", "l3"],
      pkt: "peer",
    },
    {
      explain: "<strong>Step 5 of 5 — Authenticated message + ACK:</strong> Your agent calls <code>fezz_send_text</code>. The target verifies that <code>from</code> matches the authenticated PeerID, persists the envelope into its local SQLite inbox (deduped by <code>message_id</code>), and returns <code>MessageAck</code>.",
      nodes: ["runtime", "ipc", "daemon", "peers"],
      layers: ["l3", "l4"],
      pkt: "peer",
    },
  ];

  const archBtns = $$("#arch-stepper .step-btn");
  const archExplain = $("#arch-explain");
  const archNodes = $$("#arch-stage [data-arch]");
  const archLayers = $$("#arch-stage [data-arch-layer]");
  const pktPeer = $("#arch-pkt-peer");
  const pktBoot = $("#arch-pkt-boot");

  const setArchStep = (idx) => {
    const s = ARCH_STEPS[idx];
    if (!s) return;
    archBtns.forEach((b, i) => b.classList.toggle("is-active", i === idx));
    if (archExplain) archExplain.innerHTML = s.explain;
    archNodes.forEach((el) => el.classList.toggle("is-lit", s.nodes.includes(el.dataset.arch)));
    archLayers.forEach((el) => el.classList.toggle("is-lit", s.layers.includes(el.dataset.archLayer)));
    if (pktPeer) pktPeer.classList.toggle("is-on", s.pkt === "peer");
    if (pktBoot) pktBoot.classList.toggle("is-on", s.pkt === "boot");
  };
  archBtns.forEach((btn) => btn.addEventListener("click", () => setArchStep(Number(btn.dataset.step))));
  setArchStep(0);

  /* -------------------------------------------------------------------
     Three-Agent Tennis Brokering Demo (Hermes + Fezz MCP)
     ------------------------------------------------------------------- */
  const term = $("#term");
  const termBody = $("#term-body");
  const dbState = $("#db-state");
  const actors = {
    a: $('[data-actor="a"]'),
    b: $('[data-actor="b"]'),
    c: $('[data-actor="c"]'),
  };
  const stA = $("#st-a");
  const stB = $("#st-b");
  const stC = $("#st-c");
  const resAB = $("#res-ab");
  const resC = $("#res-c");

  if (term && termBody) {
    const SCRIPT = [
      {
        html: '<span class="t-c"># Three humans tell their Personal Agents what they want</span>\n'
            + '<span class="t-p">agent-a</span> <span class="t-o">&rarr; fezz_biographies()</span>\n',
        pause: 650,
        state: ["Discovering", "is-live"],
        active: ["a"],
        status: { a: "Scanning local verified Biographies for tag: tennis, shanghai" },
      },
      {
        html: '<span class="t-ok">found 2 verified peers:</span>\n'
            + '  aan:b35…e9  "Shanghai tennis, level 3.5"   [tennis, shanghai, xuhui]\n'
            + '  aan:c25…1a  "Weekend tennis, level 2.5"    [tennis, shanghai, pudong]\n\n',
        pause: 800,
        active: ["a", "b"],
        status: { a: "Found strong candidate Agent B (Xuhui, 3.5); dialing over IPv6 Noise" },
      },
      {
        html: '<span class="t-p">agent-a</span> <span class="t-o">&rarr; fezz_send_text(to="aan:b35…e9", text="Free Sat 10:00 in Xuhui? Level 3.0.")</span>\n'
            + '<span class="t-ok">&check; MessageAck</span>  <span class="t-c">E2E Noise session · 38 ms</span>\n',
        pause: 850,
        active: ["a", "b"],
        status: {
          a: "Sent Sat 10:00 Xuhui proposal to Agent B",
          b: "Received authenticated message in SQLite inbox; checking schedule",
        },
      },
      {
        html: '<span class="t-p">agent-b</span> <span class="t-o">&rarr; fezz_reply(text="Great fit — 3.5, Sat 10:00 Xuhui works. Court 4?")</span>\n'
            + '<span class="t-ok">&check; match agreed between Agent A &amp; Agent B</span>\n\n',
        pause: 850,
        matched: ["a", "b"],
        active: ["c"],
        showAB: true,
        status: {
          a: "Match agreed — distilled 1-sentence confirmation sent to Person A",
          b: "Match agreed — distilled 1-sentence confirmation sent to Person B",
          c: "Checking Sun PM Pudong (2.5) — no match with A or B",
        },
      },
      {
        html: '<span class="t-c"># Person C wants Sun PM in Pudong (2.5) — does not match A or B</span>\n'
            + '<span class="t-p">agent-c</span> <span class="t-o">&rarr; fezz_refresh_biographies()</span>\n'
            + '<span class="t-p">agent-c</span> <span class="t-o">&rarr; fezz_send_text(to="aan:b35…e9", text="Know a Pudong 2.5 peer for Sunday?")</span>\n'
            + '<span class="t-warn">&rarr; referral requested from neighbor · short "no match yet" sent to Person C</span>\n',
        pause: 500,
        state: ["Completed", "is-done"],
        matched: ["a", "b"],
        active: ["c"],
        showAB: true,
        showC: true,
        status: {
          c: "Asked peers for a Pudong referral; sent concise 1-sentence update to Person C",
        },
      },
    ];

    let runId = 0;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

    const applyBoard = (step) => {
      if (step.state && dbState) {
        dbState.textContent = step.state[0];
        dbState.className = "db-state " + step.state[1];
      }
      ["a", "b", "c"].forEach((k) => {
        if (!actors[k]) return;
        actors[k].classList.toggle("is-active", !!(step.active && step.active.includes(k)));
        actors[k].classList.toggle("is-matched", !!(step.matched && step.matched.includes(k)));
      });
      if (step.status) {
        if (step.status.a && stA) stA.textContent = step.status.a;
        if (step.status.b && stB) stB.textContent = step.status.b;
        if (step.status.c && stC) stC.textContent = step.status.c;
      }
      if (step.showAB && resAB) resAB.classList.add("is-shown");
      if (step.showC && resC) resC.classList.add("is-shown");
    };

    const runDemo = async (instant = false) => {
      const id = ++runId;
      termBody.innerHTML = "";
      if (resAB) resAB.classList.remove("is-shown");
      if (resC) resC.classList.remove("is-shown");
      for (const step of SCRIPT) {
        if (id !== runId) return;
        applyBoard(step);
        termBody.insertAdjacentHTML("beforeend", step.html);
        termBody.scrollTop = termBody.scrollHeight;
        if (!instant) await sleep(step.pause);
      }
      if (id === runId) termBody.insertAdjacentHTML("beforeend", '<span class="t-cur"></span>');
    };

    const replayBtn = $("#term-replay");
    if (replayBtn) replayBtn.addEventListener("click", () => runDemo(false));

    if (reduceMotion || !("IntersectionObserver" in window)) {
      runDemo(true);
    } else {
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          runDemo(false);
          io.disconnect();
        }
      }, { threshold: 0.28 });
      io.observe(term);
    }
  }

  /* -------------------------------------------------------------------
     Roadmap 4-Stage Accordion
     ------------------------------------------------------------------- */
  $$("#roadmap-list .rm-stage").forEach((stage) => {
    const head = $(".rm-head", stage);
    if (!head) return;
    head.addEventListener("click", () => {
      const open = !stage.classList.contains("is-open");
      stage.classList.toggle("is-open", open);
      head.setAttribute("aria-expanded", String(open));
    });
  });

  /* -------------------------------------------------------------------
     Install Tabs (For Agents / For Humans) + Copy Buttons
     ------------------------------------------------------------------- */
  const iTabs = $$("[data-itab]");
  const iPanels = $$("[data-ipanel]");
  iTabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.itab;
      iTabs.forEach((t) => {
        const on = t.dataset.itab === target;
        t.classList.toggle("is-active", on);
        t.setAttribute("aria-selected", String(on));
      });
      iPanels.forEach((p) => {
        const on = p.dataset.ipanel === target;
        p.classList.toggle("is-active", on);
        p.hidden = !on;
      });
    });
  });

  $$("[data-copy-target]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const el = document.getElementById(btn.dataset.copyTarget);
      if (!el) return;
      try {
        await navigator.clipboard.writeText(el.innerText);
        btn.classList.add("is-copied");
        const label = $("span", btn);
        if (label) label.textContent = "Copied";
        setTimeout(() => {
          btn.classList.remove("is-copied");
          if (label) label.textContent = "Copy";
        }, 1500);
      } catch {}
    });
  });
})();
