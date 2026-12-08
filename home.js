(function () {
  "use strict";

  var WHATSAPP = "5522996189952";
  var prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function smoothstep(edge0, edge1, x) {
    var t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  /* =========================================================
     1. DINÂMICAS DE SCROLL NO SITE TODO (HERO + PARALLAX + PROGRESSO)
     ========================================================= */
  var scrollProgressEl = document.getElementById("scrollProgress");
  var heroSection = document.getElementById("heroSection");
  var heroMedia = document.getElementById("heroMedia");
  var heroDarkenVeil = document.getElementById("heroDarkenVeil");
  var heroCopy = document.getElementById("heroCopy");
  var heroScrollHint = document.getElementById("heroScrollHint");
  var siteNav = document.getElementById("siteNav");

  var catBgs = Array.prototype.slice.call(document.querySelectorAll(".cat-bg"));
  var diffMascot = document.querySelector(".diff-mascot");
  var diffShowcase = document.querySelector(".diff-showcase");
  var procCenterCard = document.querySelector(".proc-card-2");
  var ctaBox = document.querySelector(".cta-box");
  var ctaGlow = document.querySelector(".cta-glow");

  var targetHeroP = 0;
  var smoothHeroP = 0;
  var rafRunning = false;

  function computeHeroProgress() {
    if (!heroSection) return 0;
    var h = Math.max(1, heroSection.offsetHeight);
    var p = clamp(window.scrollY / (h * 0.88), 0, 1);
    if (siteNav) {
      siteNav.classList.toggle("is-dark", p > 0.32);
    }
    return p;
  }

  function updateGlobalScrollDynamics() {
    var vh = window.innerHeight || 1;
    var maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
    var pageP = clamp(window.scrollY / maxScroll, 0, 1);

    // 1) Barra de progresso esmeralda no topo
    if (scrollProgressEl) {
      scrollProgressEl.style.transform = "scaleX(" + pageP.toFixed(4) + ")";
    }

    if (prefersReducedMotion) return;

    // 2) Parallax sutil nas fotos internas dos 4 cartões Linha Apple 2026
    for (var i = 0; i < catBgs.length; i++) {
      var card = catBgs[i].parentElement;
      if (!card) continue;
      var r = card.getBoundingClientRect();
      if (r.bottom < -80 || r.top > vh + 80) continue;
      var norm = clamp((r.top + r.height * 0.5) / vh, 0, 1); // 0 topo .. 1 base
      var shift = (norm - 0.5) * -28;
      catBgs[i].style.transform = "translate3d(0, " + shift.toFixed(1) + "px, 0) scale(1.07)";
    }

    // 3) Profundidade suave no showcase e selo do Diferencial
    if (diffShowcase) {
      var dr = diffShowcase.getBoundingClientRect();
      if (dr.bottom > -60 && dr.top < vh + 60) {
        var dn = clamp((dr.top + dr.height * 0.5) / vh, 0, 1);
        var dShift = (dn - 0.5) * 18;
        diffShowcase.style.transform = "translate3d(0, " + dShift.toFixed(1) + "px, 0)";
        if (diffMascot) {
          diffMascot.style.transform = "translate3d(0, " + ((dn - 0.5) * -22).toFixed(1) + "px, 0)";
        }
      }
    }

    // 4) Elevação sutil do cartão central em Como Funciona (desktop)
    if (procCenterCard && window.innerWidth > 980) {
      var pr = procCenterCard.getBoundingClientRect();
      if (pr.bottom > -60 && pr.top < vh + 60) {
        var pn = clamp((pr.top + pr.height * 0.5) / vh, 0, 1);
        var pShift = (pn - 0.5) * -18;
        procCenterCard.style.transform = "translate3d(0, " + pShift.toFixed(1) + "px, 0)";
      }
    } else if (procCenterCard) {
      procCenterCard.style.transform = "";
    }

    // 5) Expansão e brilho suave no CTA final ao entrar na tela
    if (ctaBox) {
      var cr = ctaBox.getBoundingClientRect();
      if (cr.top < vh + 60) {
        var enter = smoothstep(vh + 40, vh * 0.45, cr.top);
        var sc = lerp(0.955, 1.0, enter);
        ctaBox.style.transform = "scale(" + sc.toFixed(4) + ")";
        if (ctaGlow) {
          ctaGlow.style.opacity = lerp(0.35, 1.0, enter).toFixed(3);
        }
      }
    }
  }

  function applyHeroFrame(p) {
    if (heroMedia) {
      var scale = lerp(1.0, 1.11, p);
      var shiftY = p * 74;
      var bright = lerp(1.0, 0.24, smoothstep(0.08, 0.96, p));
      var sat = lerp(1.0, 0.72, p);
      heroMedia.style.transform = "translate3d(0, " + shiftY.toFixed(1) + "px, 0) scale(" + scale.toFixed(4) + ")";
      heroMedia.style.filter = "brightness(" + bright.toFixed(3) + ") saturate(" + sat.toFixed(3) + ")";
    }

    if (heroDarkenVeil) {
      var veil = Math.pow(smoothstep(0.05, 0.96, p), 1.05);
      heroDarkenVeil.style.opacity = veil.toFixed(3);
    }

    if (heroCopy) {
      var copyFade = 1 - smoothstep(0.06, 0.58, p);
      var copyY = -p * 44;
      heroCopy.style.opacity = copyFade.toFixed(3);
      heroCopy.style.transform = "translate3d(-50%, " + copyY.toFixed(1) + "px, 0)";
    }

    if (heroScrollHint) {
      heroScrollHint.style.opacity = (1 - smoothstep(0.02, 0.28, p)).toFixed(3);
    }
  }

  function animateScroll() {
    updateGlobalScrollDynamics();
    var diff = targetHeroP - smoothHeroP;
    if (prefersReducedMotion || Math.abs(diff) < 0.001) {
      smoothHeroP = targetHeroP;
      applyHeroFrame(smoothHeroP);
      rafRunning = false;
      return;
    }
    smoothHeroP += diff * 0.16;
    applyHeroFrame(smoothHeroP);
    requestAnimationFrame(animateScroll);
  }

  function onScrollChange() {
    targetHeroP = computeHeroProgress();
    if (!rafRunning) {
      rafRunning = true;
      requestAnimationFrame(animateScroll);
    }
  }

  window.addEventListener("scroll", onScrollChange, { passive: true });
  window.addEventListener("resize", onScrollChange, { passive: true });

  // Efeito de brilho radial esmeralda + inclinação 3D sutil acompanhando o ponteiro nos cartões
  if (!prefersReducedMotion && window.matchMedia && window.matchMedia("(hover: hover)").matches) {
    document.querySelectorAll(".cat-card, .proc-card").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var rect = card.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;
        card.style.setProperty("--mx", x.toFixed(0) + "px");
        card.style.setProperty("--my", y.toFixed(0) + "px");
      });
    });
  }

  /* =========================================================
     4. LINHA APPLE 2026 — MODAL DE PRODUTOS POR CATEGORIA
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
      kicker: "Linha Mac · Chip M5, Pro, Max e Desktop",
      title: "MacBook & Mac mini",
      sub: "Configurações reais alinhadas ao catálogo GenTech — fechamos tela, memória RAM, SSD e cor antes do pedido.",
      products: [
        {
          badge: "Leve e silencioso",
          name: 'MacBook Air M5 (13" ou 15")',
          specs: "16GB ou 24GB RAM · 512GB ou 1TB SSD · Ideal para código, design, gestão e mobilidade o dia todo.",
          msg: "Olá! Quero cotar o MacBook Air M5 por encomenda na GenTech."
        },
        {
          badge: "Pro 14\" equilibrado",
          name: 'MacBook Pro M5 (14")',
          specs: "16GB ou 24GB RAM · 512GB ou 1TB SSD · Tela Liquid Retina XDR, cooler ativo e portas completas.",
          msg: "Olá! Quero cotar o MacBook Pro 14\" M5 por encomenda na GenTech."
        },
        {
          badge: "4K, 3D, CAD e IA",
          name: 'MacBook Pro M5 Pro / Max (14" ou 16")',
          specs: "24GB, 36GB ou 48GB RAM · 1TB ou 2TB SSD · Performance contínua para projetos pesados.",
          msg: "Olá! Quero cotar o MacBook Pro M5 Pro / Max por encomenda na GenTech."
        },
        {
          badge: "Setup fixo na mesa",
          name: "Mac mini & Mac Studio",
          specs: "Mac mini (16GB ou 24GB · 256GB ou 512GB) e Mac Studio (36GB · 512GB) para quem usa monitor externo.",
          msg: "Olá! Quero cotar um Mac mini ou Mac Studio por encomenda na GenTech."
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
          '<div>' +
            '<span class="prod-badge">' + p.badge + '</span>' +
            '<h4 class="prod-name">' + p.name + '</h4>' +
            '<p class="prod-specs">' + p.specs + '</p>' +
          '</div>' +
          '<a class="prod-cta" href="' + waUrl + '" target="_blank" rel="noopener">' +
            '<span>Pedir orçamento no WhatsApp</span>' +
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>' +
          '</a>' +
        '</div>'
      );
    }).join("");

    if (data.banner) {
      modalExtra.innerHTML =
        '<div class="modal-banner">' +
          '<div>' +
            '<strong>' + data.banner.title + '</strong>' +
            '<span>' + data.banner.sub + '</span>' +
          '</div>' +
          '<a href="' + data.banner.href + '">' + data.banner.cta + ' →</a>' +
        '</div>';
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
     5. DIFERENCIAL — ABAS INTERATIVAS (REF 2)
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
     6. REVEAL SUAVE DAS SEÇÕES NO SCROLL
     ========================================================= */
  if ("IntersectionObserver" in window && !prefersReducedMotion) {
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

  /* =========================================================
     INICIALIZAÇÃO
     ========================================================= */
  targetHeroP = computeHeroProgress();
  smoothHeroP = targetHeroP;
  applyHeroFrame(smoothHeroP);
  updateGlobalScrollDynamics();
})();
