(function () {
  "use strict";

  var WHATSAPP = "5522988572069";
  document.documentElement.classList.add("js");

  var prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hoverable = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var mobileQ = window.matchMedia && window.matchMedia("(max-width: 720px)");

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(edge0, edge1, x) {
    var t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  /* =========================================================
     1. HERO INTERATIVA (ZEROHUB × GENTECH)
     ========================================================= */
  var hero = document.getElementById("inicio");
  var word = document.getElementById("heroWord");
  var grid = document.getElementById("heroGrid");
  var siteNav = document.getElementById("siteNav");
  var scrollProgressEl = document.getElementById("scrollProgress");

  // Clique no logo sobe suave para o topo sem sujar a URL com #topo
  var navBrand = document.querySelector(".nav-brand");
  if (navBrand) {
    navBrand.addEventListener("click", function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
      if (window.location.hash) {
        try { history.replaceState(null, "", window.location.pathname + window.location.search); } catch (err) {}
      }
    });
  }

  var heroVisible = true;
  var tabHidden = false;
  var cursorAnims = [];

  function syncHeroActive() {
    var active = heroVisible && !tabHidden;
    cursorAnims.forEach(function (a) {
      try {
        if (active) a.play();
        else a.pause();
      } catch (e) {}
    });
  }

  document.addEventListener("visibilitychange", function () {
    tabHidden = document.hidden;
    document.documentElement.classList.toggle("tab-hidden", tabHidden);
    syncHeroActive();
  });

  /* 1A. Grade interativa com células acendendo em verde esmeralda */
  var cw = 96;
  var ch = 96;
  var gridRect = null;

  function updateGridSize(w, h) {
    if (!grid || !w || !h) return;
    var base = mobileQ && mobileQ.matches ? 64 : 96;
    cw = w / Math.max(1, Math.round(w / base));
    ch = h / Math.max(1, Math.round(h / base));
    grid.style.setProperty("--cw", cw.toFixed(2) + "px");
    grid.style.setProperty("--ch", ch.toFixed(2) + "px");
    gridRect = null;
  }

  if (hero && grid && hoverable && !prefersReducedMotion) {
    if ("ResizeObserver" in window) {
      new ResizeObserver(function (entries) {
        var cr = entries[0].contentRect;
        updateGridSize(cr.width, cr.height);
      }).observe(grid);
    }

    var pool = [];
    var nextLit = 0;
    var lastCell = null;
    var mx = 0;
    var my = 0;
    var moveQueued = false;

    for (var i = 0; i < 12; i++) {
      var cell = document.createElement("div");
      cell.className = "lit";
      grid.appendChild(cell);
      pool.push(cell);
    }

    hero.addEventListener("mousemove", function (e) {
      mx = e.clientX;
      my = e.clientY;
      if (moveQueued) return;
      moveQueued = true;
      requestAnimationFrame(function () {
        moveQueued = false;
        if (!gridRect) gridRect = grid.getBoundingClientRect();
        if (my < gridRect.top || my > gridRect.bottom) return;
        var c = Math.floor((mx - gridRect.left) / cw);
        var rw = Math.floor((my - gridRect.top) / ch);
        var key = c + ":" + rw;
        if (key === lastCell) return;
        lastCell = key;
        var el = pool[nextLit];
        nextLit = (nextLit + 1) % pool.length;
        el.style.transform = "translate3d(" + (c * cw) + "px," + (rw * ch) + "px,0)";
        if (el.animate) {
          el.animate(
            [{ opacity: 1 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }],
            { duration: 680, easing: "cubic-bezier(0.23,1,0.32,1)", fill: "forwards" }
          );
        }
      });
    }, { passive: true });

    hero.addEventListener("mouseleave", function () {
      lastCell = null;
    });
  }

  /* 1B. Cursores multiplayer animados na GPU (WAAPI) */
  var PATHS = [
    [[0, 0], [140, -90], [-100, -45], [180, 70], [-70, 95], [50, 20], [0, 0]],
    [[0, 0], [120, -100], [190, 50], [85, 145], [-30, 80], [70, -30], [0, 0]],
    [[0, 0], [-160, -100], [-220, 50], [-95, 125], [60, 100], [105, -45], [0, 0]],
    [[0, 0], [150, 65], [230, -55], [115, -145], [-45, -95], [-18, 45], [0, 0]],
    [[0, 0], [-115, -120], [70, -175], [190, -85], [210, 30], [85, -18], [0, 0]]
  ];

  function startCursors() {
    if (!hero) return;
    var w = hero.clientWidth || 1280;
    var isMob = mobileQ && mobileQ.matches;
    var k = Math.min(1, w / 1400) * (isMob ? 0.38 : 1);

    Array.prototype.forEach.call(hero.querySelectorAll(".cur"), function (cur, idx) {
      if (isMob && cur.classList.contains("hide-m")) return;
      if (prefersReducedMotion) {
        cur.classList.add("vis");
        return;
      }

      var base = PATHS[parseInt(cur.getAttribute("data-path"), 10) || 0] || PATHS[0];
      var ox = (parseFloat(cur.getAttribute("data-ox")) || 0) * 1.9;
      var oy = (parseFloat(cur.getAttribute("data-oy")) || 0) * 1.9;
      var delay = parseInt(cur.getAttribute("data-delay"), 10) || 0;
      var frames = base.map(function (pt) {
        return { transform: "translate3d(" + (pt[0] * k).toFixed(1) + "px," + (pt[1] * k).toFixed(1) + "px,0)" };
      });

      setTimeout(function () {
        cur.classList.add("vis");
        if (!cur.animate) return;
        var entry = cur.animate(
          [{ transform: "translate3d(" + ox + "px," + oy + "px,0)" }, frames[0]],
          { duration: 760, easing: "cubic-bezier(0.23,1,0.32,1)", fill: "forwards" }
        );
        entry.onfinish = function () {
          var loop = cur.animate(frames, {
            duration: 13500 + idx * 1450,
            iterations: Infinity,
            easing: "ease-in-out"
          });
          cursorAnims.push(loop);
          if (!heroVisible || tabHidden) loop.pause();
        };

        setInterval(function () {
          if (!heroVisible || tabHidden) return;
          cur.classList.add("click");
          setTimeout(function () {
            cur.classList.remove("click");
          }, 260);
        }, 4400 + idx * 950);
      }, delay);
    });
  }

  /* 1C. Arraste suave do título central com amortecimento nas bordas */
  function enableDrag() {
    if (!hoverable || prefersReducedMotion || !word || !hero) return;
    word.classList.add("can-drag");
    var dx = 0;
    var dy = 0;
    var dragging = false;
    var sx = 0;
    var sy = 0;
    var bx = 0;
    var by = 0;
    var lim = null;
    var pid = null;

    word.addEventListener("pointerdown", function (e) {
      if (dragging) return;
      dragging = true;
      pid = e.pointerId;
      e.preventDefault();
      if (word.setPointerCapture) word.setPointerCapture(pid);
      word.classList.add("drag");
      sx = e.clientX;
      sy = e.clientY;
      bx = dx;
      by = dy;
      var hr = hero.getBoundingClientRect();
      var wr = word.getBoundingClientRect();
      lim = {
        l: hr.left - wr.left + dx + 20,
        r: hr.right - wr.right + dx - 20,
        t: hr.top + 86 - wr.top + dy,
        b: hr.bottom - wr.bottom + dy - 20
      };
    });

    word.addEventListener("pointermove", function (e) {
      if (!dragging || e.pointerId !== pid) return;
      var rawX = bx + (e.clientX - sx);
      var rawY = by + (e.clientY - sy);
      dx = rawX < lim.l ? lim.l + (rawX - lim.l) * 0.2 : (rawX > lim.r ? lim.r + (rawX - lim.r) * 0.2 : rawX);
      dy = rawY < lim.t ? lim.t + (rawY - lim.t) * 0.2 : (rawY > lim.b ? lim.b + (rawY - lim.b) * 0.2 : rawY);
      word.style.transform = "translate3d(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px,0)";
    });

    function endDrag(e) {
      if (!dragging || (e && e.pointerId !== pid)) return;
      dragging = false;
      word.classList.remove("drag");
      dx = clamp(dx, lim.l, lim.r);
      dy = clamp(dy, lim.t, lim.b);
      word.style.transform = "translate3d(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px,0)";
    }

    word.addEventListener("pointerup", endDrag);
    word.addEventListener("pointercancel", endDrag);
  }

  /* 1D. Janela de ficha técnica e balões digitando ao vivo */
  var CODE = [
    "rotina: vídeo 4K + código",
    'modelo: MacBook Pro 14" M5',
    "memória: 24GB RAM · 1TB SSD",
    "garantia: Apple oficial 1 ano"
  ].join("\n");
  var codeEl = document.getElementById("typeCode");

  function esc(t) {
    return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function renderCode(n) {
    if (!codeEl) return;
    codeEl.innerHTML = CODE.slice(0, n).split("\n").map(function (line) {
      var k = line.indexOf(": ");
      return k < 0 ? esc(line) : esc(line.slice(0, k + 2)) + "<b>" + esc(line.slice(k + 2)) + "</b>";
    }).join("\n") + '<span class="tc"></span>';
  }

  function startTyping() {
    if (!codeEl || prefersReducedMotion || (mobileQ && mobileQ.matches)) return;
    var n = 0;
    var del = false;
    (function tick() {
      if (!heroVisible || tabHidden) return setTimeout(tick, 600);
      if (!del) {
        n++;
        renderCode(n);
        if (n >= CODE.length) {
          del = true;
          return setTimeout(tick, 3200);
        }
        setTimeout(tick, 42 + Math.random() * 26);
      } else {
        n--;
        renderCode(n);
        if (n <= 0) {
          del = false;
          return setTimeout(tick, 800);
        }
        setTimeout(tick, 18);
      }
    })();
  }

  var DOTS = '<span class="dots"><i></i><i></i><i></i></span>';
  var typers = hero ? Array.prototype.map.call(hero.querySelectorAll("[data-type]"), function (p) {
    var msgs = (p.getAttribute("data-cycle") || p.textContent).split("|");
    if (!prefersReducedMotion) p.innerHTML = DOTS;
    return { p: p, msgs: msgs };
  }) : [];

  function startComments() {
    if (prefersReducedMotion) return;
    typers.forEach(function (tp, n) {
      var k = 0;
      function show() {
        if (!heroVisible || tabHidden) return setTimeout(show, 800);
        tp.p.innerHTML = '<span class="msg-in">' + tp.msgs[k] + "</span>";
        if (tp.msgs.length > 1) {
          setTimeout(function () {
            if (!heroVisible || tabHidden) return setTimeout(show, 800);
            tp.p.innerHTML = DOTS;
            k = (k + 1) % tp.msgs.length;
            setTimeout(show, 1050);
          }, 3600);
        }
      }
      setTimeout(show, 650 + n * 420);
    });
  }

  /* =========================================================
     2. REVELAÇÃO PALAVRA POR PALAVRA + DINÂMICAS DE SCROLL NO SITE TODO
     ========================================================= */
  function splitWords(el) {
    var out = [];
    Array.prototype.slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(part));
            return;
          }
          var s = document.createElement("span");
          s.className = "w";
          s.textContent = part;
          frag.appendChild(s);
          out.push(s);
        });
        n.parentNode.replaceChild(frag, n);
      }
    });
    return out;
  }

  var wordReveals = prefersReducedMotion ? [] : Array.prototype.map.call(document.querySelectorAll("[data-word-reveal]"), function (el) {
    return { el: el, words: splitWords(el) };
  });

  var heroParallaxEls = Array.prototype.slice.call(document.querySelectorAll("[data-parallax]"));
  var statementSection = document.getElementById("statement");
  var lineupSection = document.getElementById("linha-apple");
  var diffSection = document.getElementById("diferencial");
  var processSection = document.getElementById("como-funciona");
  var ctaSection = document.querySelector(".section-cta");
  var catBgs = Array.prototype.slice.call(document.querySelectorAll(".cat-bg"));
  var diffMascot = document.querySelector(".diff-mascot");
  var diffShowcase = document.querySelector(".diff-showcase");
  var procCenterCard = document.querySelector(".proc-card-2");
  var ctaBox = document.querySelector(".cta-box");
  var ctaGlow = document.querySelector(".cta-glow");

  // Flags atualizadas via IntersectionObserver para evitar leituras de layout fora da tela
  var inViewFlags = {
    statement: true,
    lineup: true,
    diff: false,
    proc: false,
    cta: false
  };

  var cachedVh = window.innerHeight || 1;
  var cachedVw = window.innerWidth || 1280;
  var cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - cachedVh);
  var cachedHeroH = hero ? Math.max(1, hero.offsetHeight) : 1;

  function refreshMetrics() {
    cachedVh = window.innerHeight || 1;
    cachedVw = window.innerWidth || 1280;
    cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - cachedVh);
    if (hero) cachedHeroH = Math.max(1, hero.offsetHeight);
    gridRect = null;
  }

  if ("ResizeObserver" in window) {
    new ResizeObserver(refreshMetrics).observe(document.documentElement);
  }

  var scrollRaf = null;

  function onScrollFrame() {
    scrollRaf = null;
    gridRect = null;

    var vh = cachedVh;
    var sy = window.scrollY;
    var pageP = clamp(sy / cachedMaxScroll, 0, 1);

    if (siteNav) {
      siteNav.classList.toggle("is-dark", sy > 48);
    }

    if (scrollProgressEl) {
      scrollProgressEl.style.transform = "scaleX(" + pageP.toFixed(4) + ")";
    }

    if (prefersReducedMotion) return;

    // 1) Parallax vertical nas peças e produtos Apple flutuantes da hero ao rolar
    if (heroVisible && hero) {
      var heroP = clamp(sy / cachedHeroH, 0, 1.2);
      for (var h = 0; h < heroParallaxEls.length; h++) {
        var el = heroParallaxEls[h];
        var spd = parseFloat(el.getAttribute("data-parallax")) || 0.15;
        var dy = -heroP * 180 * spd;
        el.style.transform = "translate3d(0, " + dy.toFixed(1) + "px, 0)";
      }
    }

    // 2) Revelação palavra por palavra no Statement (só quando visível)
    if (inViewFlags.statement) {
      for (var r = 0; r < wordReveals.length; r++) {
        var vr = wordReveals[r];
        var rect = vr.el.getBoundingClientRect();
        var wp = clamp((vh * 0.88 - rect.top) / (vh * 0.52), 0, 1);
        var count = vr.words.length;
        for (var wi = 0; wi < count; wi++) {
          vr.words[wi].classList.toggle("on", wp > (wi + 0.3) / count);
        }
      }
    }

    // 3) Parallax nas fotos dos 4 cartões Linha Apple 2026 (só quando visível)
    if (inViewFlags.lineup) {
      for (var i = 0; i < catBgs.length; i++) {
        var card = catBgs[i].parentElement;
        if (!card) continue;
        var cr = card.getBoundingClientRect();
        if (cr.bottom < -80 || cr.top > vh + 80) continue;
        var norm = clamp((cr.top + cr.height * 0.5) / vh, 0, 1);
        var shift = (norm - 0.5) * -20;
        card.style.setProperty("--py", shift.toFixed(1) + "px");
      }
    }

    // 4) Profundidade no Diferencial (só quando visível)
    if (inViewFlags.diff && diffShowcase) {
      var dr = diffShowcase.getBoundingClientRect();
      if (dr.bottom > -60 && dr.top < vh + 60) {
        var dn = clamp((dr.top + dr.height * 0.5) / vh, 0, 1);
        diffShowcase.style.transform = "translate3d(0, " + ((dn - 0.5) * 18).toFixed(1) + "px, 0)";
        if (diffMascot) {
          diffMascot.style.transform = "translate3d(0, " + ((dn - 0.5) * -22).toFixed(1) + "px, 0)";
        }
      }
    }

    // 5) Elevação sutil do cartão central em Como Funciona (desktop, só quando visível)
    if (procCenterCard && cachedVw > 980) {
      if (inViewFlags.proc) {
        var pr = procCenterCard.getBoundingClientRect();
        if (pr.bottom > -60 && pr.top < vh + 60) {
          var pn = clamp((pr.top + pr.height * 0.5) / vh, 0, 1);
          procCenterCard.style.transform = "translate3d(0, " + ((pn - 0.5) * -18).toFixed(1) + "px, 0)";
        }
      }
    } else if (procCenterCard && procCenterCard.style.transform) {
      procCenterCard.style.transform = "";
    }

    // 6) Expansão suave do CTA final (só quando visível)
    if (inViewFlags.cta && ctaBox) {
      var ctr = ctaBox.getBoundingClientRect();
      if (ctr.top < vh + 60) {
        var enter = smoothstep(vh + 40, vh * 0.45, ctr.top);
        ctaBox.style.transform = "scale(" + lerp(0.955, 1.0, enter).toFixed(4) + ")";
        if (ctaGlow) {
          ctaGlow.style.opacity = lerp(0.35, 1.0, enter).toFixed(3);
        }
      }
    }
  }

  function scheduleScroll() {
    if (!scrollRaf) {
      scrollRaf = requestAnimationFrame(onScrollFrame);
    }
  }

  window.addEventListener("scroll", scheduleScroll, { passive: true });
  window.addEventListener("resize", function () {
    refreshMetrics();
    scheduleScroll();
  }, { passive: true });

  // Pausa suave no carrossel de clientes ao segurar com o dedo no celular
  var clientsRail = document.querySelector(".clients-rail");
  if (clientsRail) {
    clientsRail.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "touch") clientsRail.classList.add("is-paused");
    }, { passive: true });
    var resumeRail = function () {
      clientsRail.classList.remove("is-paused");
    };
    clientsRail.addEventListener("pointerup", resumeRail, { passive: true });
    clientsRail.addEventListener("pointercancel", resumeRail, { passive: true });
  }

  // Brilho radial esmeralda acompanhando o cursor nos cartões
  if (!prefersReducedMotion && hoverable) {
    document.querySelectorAll(".cat-card, .proc-card").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", (e.clientX - rect.left).toFixed(0) + "px");
        card.style.setProperty("--my", (e.clientY - rect.top).toFixed(0) + "px");
      }, { passive: true });
    });
  }

  /* =========================================================
     3. LINHA APPLE 2026 — MODAL DE PRODUTOS POR CATEGORIA
     ========================================================= */
  var CATEGORIES = {
    iphone: {
      kicker: "Linha iPhone · Encomenda sob medida",
      title: "iPhone 18 Pro Max e Linha Pro",
      sub: "Aparelhos lacrados, garantia oficial Apple de 1 ano e escolha exata de capacidade e cor.",
      products: [
        {
          badge: "Destaque 2026",
          name: "iPhone 18 Pro Max",
          specs: "Tela grande ProMotion · 256GB, 512GB, 1TB ou 2TB · Câmeras Pro para foto e vídeo profissional.",
          msg: "Olá! Quero cotar o iPhone 18 Pro Max por encomenda na GenTech."
        },
        {
          badge: "Pro compacto",
          name: "iPhone 18 Pro",
          specs: "Mesma potência Pro em formato mais ergonômico · 256GB, 512GB ou 1TB.",
          msg: "Olá! Quero cotar o iPhone 18 Pro por encomenda na GenTech."
        },
        {
          badge: "Linha principal",
          name: "iPhone 18",
          specs: "Leve, rápido e pronto para o dia a dia · 128GB, 256GB ou 512GB.",
          msg: "Olá! Quero cotar o iPhone 18 por encomenda na GenTech."
        },
        {
          badge: "Sob consulta",
          name: "iPhone 17 Pro / 17 Pro Max",
          specs: "Disponibilidade e cores sob consulta direta com nossa equipe.",
          msg: "Olá! Quero consultar disponibilidade do iPhone 17 Pro / Pro Max na GenTech."
        }
      ],
      banner: null
    },
    mac: {
      kicker: "Linha Mac & iPad · Chip M5, Pro, Max e Desktop",
      title: "MacBook, Mac mini & iPad",
      sub: "Configurações reais alinhadas ao catálogo GenTech — fechamos tela, memória RAM, SSD e cor antes do pedido.",
      products: [
        {
          badge: "Leve e silencioso",
          name: 'MacBook Air M5 (13" ou 15")',
          specs: "16GB ou 24GB RAM · 512GB ou 1TB SSD · Ideal para código, design, gestão e mobilidade o dia todo.",
          msg: "Olá! Quero cotar o MacBook Air M5 por encomenda na GenTech."
        },
        {
          badge: "Pro 14\" / 16\" M5, Pro e Max",
          name: 'MacBook Pro M5 / Pro / Max',
          specs: "16GB a 48GB RAM · 512GB a 2TB SSD · Tela Liquid Retina XDR e potência contínua para 4K, 3D, CAD e IA.",
          msg: "Olá! Quero cotar o MacBook Pro M5 por encomenda na GenTech."
        },
        {
          badge: "Setup fixo na mesa",
          name: "Mac mini & Mac Studio",
          specs: "Mac mini (16GB ou 24GB · 256GB ou 512GB) e Mac Studio (36GB · 512GB) para quem usa monitor externo.",
          msg: "Olá! Quero cotar um Mac mini ou Mac Studio por encomenda na GenTech."
        },
        {
          badge: "Criação e mobilidade",
          name: "iPad Pro M5 & iPad Air",
          specs: "Telas de 11\" ou 13\", compatível com Apple Pencil Pro e Magic Keyboard para criação, estudo e gestão.",
          msg: "Olá! Quero cotar um iPad Pro / iPad Air por encomenda na GenTech."
        }
      ],
      banner: {
        title: "Em dúvida de qual Mac escolher?",
        sub: "Responda 5 perguntas rápidas no Mac Ideal e descubra a configuração exata sem pagar por sobra.",
        cta: "Fazer teste Mac Ideal",
        href: "./mac-ideal/"
      }
    },
    airpods: {
      kicker: "Áudio Apple · Foco e imersão",
      title: "AirPods",
      sub: "Alternância automática entre Mac e iPhone com cancelamento de ruído de estúdio.",
      products: [
        {
          badge: "Mais escolhido",
          name: "AirPods Pro (USB-C)",
          specs: "Cancelamento Ativo de Ruído, Áudio Adaptativo e modo Ambiente para chamadas e foco no trabalho.",
          msg: "Olá! Quero cotar os AirPods Pro por encomenda na GenTech."
        },
        {
          badge: "Over-ear de estúdio",
          name: "AirPods Max (USB-C)",
          specs: "Áudio de alta fidelidade, construção em alumínio e conforto para longas horas de edição.",
          msg: "Olá! Quero cotar os AirPods Max (USB-C) por encomenda na GenTech."
        },
        {
          badge: "Leve para o dia todo",
          name: "AirPods 4 (com ou sem ANC)",
          specs: "Encaixe aberto ultraleve com chip H2 e opção de Cancelamento Ativo de Ruído.",
          msg: "Olá! Quero cotar os AirPods 4 por encomenda na GenTech."
        }
      ],
      banner: null
    },
    acessorios: {
      kicker: "Setup completo · Originais Apple",
      title: "Acessórios Apple",
      sub: "Os itens certos para fechar sua mesa de trabalho com ergonomia e carregamento rápido.",
      products: [
        {
          badge: "Energia sem fio",
          name: "Carregador MagSafe e Fontes USB-C",
          specs: "Carregador MagSafe oficial e fontes originais Apple para iPhone e MacBook.",
          msg: "Olá! Quero cotar carregador MagSafe / fonte original Apple na GenTech."
        },
        {
          badge: "Mesa e produtividade",
          name: "Magic Keyboard, Mouse e Trackpad",
          specs: "Linha Magic em USB-C (Preto ou Branco) para setup fixo com MacBook ou Mac mini.",
          msg: "Olá! Quero cotar acessórios linha Magic (Keyboard/Mouse/Trackpad) na GenTech."
        },
        {
          badge: "Criação e conectividade",
          name: "Apple Pencil Pro e Cabos / Hubs",
          specs: "Apple Pencil Pro, cabos trançados USB-C / Thunderbolt e adaptadores originais.",
          msg: "Olá! Quero cotar Apple Pencil ou cabos/adaptadores originais na GenTech."
        }
      ],
      banner: null
    }
  };

  var catModal = document.getElementById("catModal");
  var modalKicker = document.getElementById("modalKicker");
  var modalTitle = document.getElementById("modalTitle");
  var modalSub = document.getElementById("modalSub");
  var modalProducts = document.getElementById("modalProducts");
  var modalExtra = document.getElementById("modalExtra");
  var modalClose = document.getElementById("modalClose");

  function openCategoryModal(key) {
    var data = CATEGORIES[key];
    if (!data || !catModal) return;

    modalKicker.textContent = data.kicker;
    modalTitle.textContent = data.title;
    modalSub.textContent = data.sub;

    modalProducts.innerHTML = data.products.map(function (p) {
      var waUrl = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(p.msg);
      return (
        '<div class="prod-item">' +
          "<div>" +
            '<span class="prod-badge">' + p.badge + "</span>" +
            '<h4 class="prod-name">' + p.name + "</h4>" +
            '<p class="prod-specs">' + p.specs + "</p>" +
          "</div>" +
          '<a class="prod-cta" href="' + waUrl + '" target="_blank" rel="noopener">' +
            "<span>Pedir orçamento no WhatsApp</span>" +
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>' +
          "</a>" +
        "</div>"
      );
    }).join("");

    if (data.banner) {
      modalExtra.innerHTML =
        '<div class="modal-banner">' +
          "<div>" +
            "<strong>" + data.banner.title + "</strong>" +
            "<span>" + data.banner.sub + "</span>" +
          "</div>" +
          '<a href="' + data.banner.href + '">' + data.banner.cta + " →</a>" +
        "</div>";
    } else {
      modalExtra.innerHTML = "";
    }

    catModal.hidden = false;
    catModal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    requestAnimationFrame(function () {
      catModal.classList.add("is-open");
    });
  }

  function closeCategoryModal() {
    if (!catModal || catModal.hidden) return;
    catModal.classList.remove("is-open");
    document.body.classList.remove("modal-open");
    catModal.setAttribute("aria-hidden", "true");
    setTimeout(function () {
      if (!catModal.classList.contains("is-open")) {
        catModal.hidden = true;
      }
    }, 260);
  }

  document.querySelectorAll("[data-category]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      openCategoryModal(btn.getAttribute("data-category"));
    });
  });

  if (modalClose) modalClose.addEventListener("click", closeCategoryModal);
  if (catModal) {
    catModal.addEventListener("click", function (e) {
      if (e.target === catModal) closeCategoryModal();
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeCategoryModal();
  });

  /* =========================================================
     4. DIFERENCIAL — ABAS INTERATIVAS (REF 2)
     ========================================================= */
  var CASES = {
    editor: {
      quote: '“Quero um MacBook… acho que um <mark class="hl-warn">Air 256GB</mark>, espera, eu edito 4K no DaVinci e abro vários projetos juntos, <mark class="hl-fix">talvez 16GB dê</mark> — qual vocês indicam?”',
      title: 'MacBook Pro 14" M5 · 24GB RAM · 1TB SSD',
      note: "A linha M5 já começa em 512GB e o Pro com 24GB segura timeline 4K sem aquecer nem engasgar em exportações longas.",
      tags: ["Sem gargalo em 4K", "Sem pagar por sobra", "Garantia Apple 1 ano"]
    },
    dev: {
      quote: '“Programo com Docker, banco local e várias abas abertas… pensei em pegar logo um <mark class="hl-warn">Pro Max de 16&quot;</mark>, mas <mark class="hl-fix">carrego na mochila todo dia</mark>.”',
      title: 'MacBook Air 15" M5 · 24GB RAM · 512GB SSD',
      note: "Para código, containers e mobilidade diária, 24GB no Air M5 entrega fluidez o dia inteiro com metade do peso e investimento bem menor.",
      tags: ["Economia inteligente", "Leve na mochila", "24GB de fôlego"]
    },
    mesa: {
      quote: '“Trabalho <mark class="hl-fix">100% fixo na minha mesa</mark> com monitor 4K, mas estava quase pagando caro num <mark class="hl-warn">MacBook que nunca vai sair de casa</mark>.”',
      title: "Mac mini · 24GB RAM · 512GB SSD",
      note: "Quando o computador fica sempre na mesa com seu monitor, o Mac mini entrega desempenho Apple de sobra pelo melhor custo-benefício.",
      tags: ["Melhor custo-benefício", "Setup limpo na mesa", "Pronto pro seu monitor"]
    }
  };

  var diffQuote = document.getElementById("diffQuote");
  var diffResultTitle = document.getElementById("diffResultTitle");
  var diffResultNote = document.getElementById("diffResultNote");
  var diffTags = document.getElementById("diffTags");
  var diffBefore = document.getElementById("diffBefore");
  var diffAfter = document.getElementById("diffAfter");

  document.querySelectorAll(".diff-tab").forEach(function (tab) {
    tab.addEventListener("click", function () {
      var key = tab.getAttribute("data-case");
      var item = CASES[key];
      if (!item) return;

      document.querySelectorAll(".diff-tab").forEach(function (b) {
        var active = b === tab;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", active ? "true" : "false");
      });

      if (diffBefore) diffBefore.classList.add("is-switching");
      if (diffAfter) diffAfter.classList.add("is-switching");

      setTimeout(function () {
        if (diffQuote) diffQuote.innerHTML = item.quote;
        if (diffResultTitle) diffResultTitle.textContent = item.title;
        if (diffResultNote) diffResultNote.textContent = item.note;
        if (diffTags) {
          diffTags.innerHTML = item.tags.map(function (tg) {
            return "<span>" + tg + "</span>";
          }).join("");
        }
        if (diffBefore) diffBefore.classList.remove("is-switching");
        if (diffAfter) diffAfter.classList.remove("is-switching");
      }, 150);
    });
  });

  /* =========================================================
     5. OBSERVERS + START SUAVE
     ========================================================= */
  if ("IntersectionObserver" in window) {
    var scopeObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        e.target.classList.toggle("in-view", e.isIntersecting);
        if (e.target === hero) {
          heroVisible = e.isIntersecting;
          syncHeroActive();
        }
      });
    }, { rootMargin: "80px 0px" });
    document.querySelectorAll(".anim-scope").forEach(function (el) {
      scopeObs.observe(el);
    });

    // Ativa cálculos de parallax apenas nas seções perto da viewport
    var sectionWatch = [
      [statementSection, "statement"],
      [lineupSection, "lineup"],
      [diffSection, "diff"],
      [processSection, "proc"],
      [ctaSection, "cta"]
    ];
    var parallaxObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var key = e.target.getAttribute("data-watch-key");
        if (key) inViewFlags[key] = e.isIntersecting;
      });
    }, { rootMargin: "160px 0px" });
    sectionWatch.forEach(function (pair) {
      if (pair[0]) {
        pair[0].setAttribute("data-watch-key", pair[1]);
        parallaxObs.observe(pair[0]);
      }
    });

    if (!prefersReducedMotion) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12 });

      document.querySelectorAll(".reveal").forEach(function (el) {
        io.observe(el);
      });
    } else {
      document.querySelectorAll(".reveal").forEach(function (el) {
        el.classList.add("is-visible");
      });
    }
  } else {
    inViewFlags.statement = inViewFlags.lineup = inViewFlags.diff = inViewFlags.proc = inViewFlags.cta = true;
    document.querySelectorAll(".reveal").forEach(function (el) {
      el.classList.add("is-visible");
    });
  }

  requestAnimationFrame(function () {
    if (hero) {
      hero.classList.add("ready");
      setTimeout(function () {
        hero.classList.add("started");
        enableDrag();
        startCursors();
        startComments();
        setTimeout(startTyping, 900);
      }, 60);
    }
    onScrollFrame();
  });
})();
