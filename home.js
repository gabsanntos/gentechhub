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
     1. TRAVAMENTO 16:9 DA CENA HERO (GARANTE ALINHAMENTO EXATO)
     ========================================================= */
  var heroRunway = document.getElementById("heroRunway");
  var sceneFrame = document.getElementById("sceneFrame");
  var meadowImg = document.getElementById("meadowFallback");
  var meadowCanvas = document.getElementById("meadowCanvas");
  var windParticlesCanvas = document.getElementById("windParticles");
  var heroDarkenVeil = document.getElementById("heroDarkenVeil");
  var heroEmeraldMist = document.getElementById("heroEmeraldMist");
  var heroCopy = document.getElementById("heroCopy");
  var heroScrollHint = document.getElementById("heroScrollHint");
  var siteNav = document.getElementById("siteNav");

  var sceneWidth = window.innerWidth;
  var sceneHeight = window.innerHeight;
  var sceneOffsetX = 0;

  function layoutSceneFrame() {
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var ratio = 16 / 9;

    if (vw / vh >= ratio) {
      sceneWidth = vw;
      sceneHeight = vw / ratio;
      sceneOffsetX = 0;
    } else {
      sceneHeight = vh;
      sceneWidth = vh * ratio;
      // No mobile retrato, centraliza um pouco mais na mesa de madeira (x ~ 46%)
      sceneOffsetX = (vw < 720) ? sceneWidth * 0.035 : 0;
    }

    if (sceneFrame) {
      sceneFrame.style.width = sceneWidth + "px";
      sceneFrame.style.height = sceneHeight + "px";
    }

    resizeCanvases();
  }

  /* =========================================================
     2. SHADER WEBGL DE VENTO ORGÂNICO NO GRAMADO
     ========================================================= */
  var gl = null;
  var glProgram = null;
  var glTimeLoc = null;
  var glTextureReady = false;
  var pCtx = windParticlesCanvas ? windParticlesCanvas.getContext("2d") : null;
  var particles = [];

  function initParticles() {
    particles = [];
    var count = window.innerWidth < 720 ? 18 : 34;
    for (var i = 0; i < count; i++) {
      particles.push({
        x: Math.random(),
        y: 0.36 + Math.random() * 0.58,
        r: 0.9 + Math.random() * 1.9,
        vx: 0.014 + Math.random() * 0.026,
        vy: -0.004 + Math.random() * 0.008,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.16 + Math.random() * 0.34,
      });
    }
  }

  function resizeCanvases() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(1, Math.round(sceneWidth * dpr));
    var h = Math.max(1, Math.round(sceneHeight * dpr));

    if (meadowCanvas) {
      if (meadowCanvas.width !== w || meadowCanvas.height !== h) {
        meadowCanvas.width = w;
        meadowCanvas.height = h;
      }
      if (gl) {
        gl.viewport(0, 0, w, h);
      }
    }

    if (windParticlesCanvas) {
      var pw = Math.max(1, Math.round(sceneWidth));
      var ph = Math.max(1, Math.round(sceneHeight));
      if (windParticlesCanvas.width !== pw || windParticlesCanvas.height !== ph) {
        windParticlesCanvas.width = pw;
        windParticlesCanvas.height = ph;
      }
    }
  }

  function initMeadowWebGL() {
    if (!meadowCanvas || prefersReducedMotion) return;
    try {
      gl = meadowCanvas.getContext("webgl", { alpha: false, antialias: false, preserveDrawingBuffer: false })
        || meadowCanvas.getContext("experimental-webgl");
    } catch (e) {
      gl = null;
    }
    if (!gl) return;

    var vertSrc = [
      "attribute vec2 aPos;",
      "varying vec2 vUv;",
      "void main() {",
      "  vUv = aPos * 0.5 + 0.5;",
      "  vUv.y = 1.0 - vUv.y;",
      "  gl_Position = vec4(aPos, 0.0, 1.0);",
      "}"
    ].join("\n");

    // Fragment shader: vento contínuo apenas na área de grama, mantendo o céu limpo e a mesa de madeira 100% rígida
    var fragSrc = [
      "precision mediump float;",
      "uniform sampler2D uTex;",
      "uniform float uTime;",
      "varying vec2 vUv;",
      "",
      "void main() {",
      "  vec2 uv = vUv;",
      "  // Máscara do gramado: começa suavemente abaixo do horizonte (y ~ 0.34)",
      "  float grassMask = smoothstep(0.33, 0.44, uv.y);",
      "",
      "  // Máscara da mesa de madeira (mantém a mesa sólida sem balançar no vento)",
      "  float deskTop = 0.585 + (uv.x - 0.24) * 0.145;",
      "  float deskBottom = 0.665 + (uv.x - 0.24) * 0.135;",
      "  float inDeskX = smoothstep(0.20, 0.235, uv.x) * (1.0 - smoothstep(0.585, 0.635, uv.x));",
      "  float inDeskY = smoothstep(deskTop - 0.015, deskTop + 0.012, uv.y) * (1.0 - smoothstep(deskBottom - 0.012, deskBottom + 0.02, uv.y));",
      "  float deskMask = clamp(inDeskX * inDeskY, 0.0, 1.0);",
      "",
      "  // Intensidade cresce no primeiro plano (folhas maiores mais perto da câmera)",
      "  float depthAmp = mix(0.45, 1.35, smoothstep(0.38, 0.96, uv.y));",
      "",
      "  // Rajadas orgânicas em múltiplas frequências correndo da esquerda para a direita",
      "  float gust1 = sin(uv.x * 8.5 - uTime * 2.05 + uv.y * 3.2);",
      "  float gust2 = sin(uv.x * 18.0 - uTime * 3.35 + uv.y * 9.5) * 0.48;",
      "  float gust3 = cos(uv.x * 32.0 - uTime * 4.8 + uv.y * 14.0) * 0.2;",
      "  float waveEnvelope = 0.68 + 0.32 * sin(uTime * 0.72 - uv.x * 2.4);",
      "",
      "  float edgeFeather = smoothstep(0.0, 0.045, uv.x) * smoothstep(1.0, 0.955, uv.x);",
      "  float wind = (gust1 + gust2 + gust3) * waveEnvelope * grassMask * (1.0 - deskMask) * depthAmp * edgeFeather;",
      "",
      "  vec2 displaced = uv;",
      "  displaced.x = clamp(uv.x - wind * 0.0052, 0.001, 0.999);",
      "  displaced.y = clamp(uv.y + abs(wind) * 0.0014, 0.001, 0.999);",
      "",
      "  vec4 col = texture2D(uTex, displaced);",
      "  // Sutil cintilação de sol nas cristas de vento do gramado",
      "  float sheen = max(0.0, gust1) * waveEnvelope * grassMask * (1.0 - deskMask) * 0.028;",
      "  col.rgb += vec3(0.95, 0.88, 0.55) * sheen;",
      "  gl_FragColor = col;",
      "}"
    ].join("\n");

    function compile(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        gl.deleteShader(s);
        return null;
      }
      return s;
    }

    var vs = compile(gl.VERTEX_SHADER, vertSrc);
    var fs = compile(gl.FRAGMENT_SHADER, fragSrc);
    if (!vs || !fs) {
      gl = null;
      return;
    }

    glProgram = gl.createProgram();
    gl.attachShader(glProgram, vs);
    gl.attachShader(glProgram, fs);
    gl.linkProgram(glProgram);
    if (!gl.getProgramParameter(glProgram, gl.LINK_STATUS)) {
      gl = null;
      return;
    }

    gl.useProgram(glProgram);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    var posLoc = gl.getAttribLocation(glProgram, "aPos");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
    glTimeLoc = gl.getUniformLocation(glProgram, "uTime");

    var tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    function uploadImage() {
      if (!meadowImg || !meadowImg.naturalWidth) return;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, meadowImg);
      glTextureReady = true;
    }

    if (meadowImg.complete && meadowImg.naturalWidth) {
      uploadImage();
    } else {
      meadowImg.addEventListener("load", uploadImage, { once: true });
    }
  }

  /* =========================================================
     3. COREOGRAFIA DOS 4 PRODUTOS NO SCROLL + ESCURECIMENTO CONTÍNUO
     ========================================================= */
  var devices = [
    {
      el: document.getElementById("devIphone"),
      shadow: document.getElementById("shadowIphone"),
      // Desce do céu para o lado esquerdo da mesa de madeira
      dxPct: -3.2,
      dyPct: 11.4,
      rotEnd: -6,
      scaleEnd: 0.88,
      floatAmp: 8,
      floatFreq: 1.15,
      phase: 0.4,
      startAt: 0.0,
      endAt: 0.55,
    },
    {
      el: document.getElementById("devMacbook"),
      shadow: document.getElementById("shadowMacbook"),
      // Desce para o centro da mesa de madeira
      dxPct: -4.4,
      dyPct: 14.3,
      rotEnd: 1.8,
      scaleEnd: 0.91,
      floatAmp: 10,
      floatFreq: 0.95,
      phase: 1.9,
      startAt: 0.03,
      endAt: 0.59,
    },
    {
      el: document.getElementById("devAirpods"),
      shadow: document.getElementById("shadowAirpods"),
      // Desce limpo ao lado direito do MacBook, sem encostar na dobradiça
      dxPct: -8.6,
      dyPct: 23.4,
      rotEnd: -4,
      scaleEnd: 0.82,
      floatAmp: 9,
      floatFreq: 1.32,
      phase: 3.1,
      startAt: 0.05,
      endAt: 0.61,
    },
    {
      el: document.getElementById("devMacmini"),
      shadow: document.getElementById("shadowMacmini"),
      // Desce centralizado na ponta direita da mesa de madeira
      dxPct: -7.5,
      dyPct: 9.2,
      rotEnd: 0.8,
      scaleEnd: 0.85,
      floatAmp: 7,
      floatFreq: 1.05,
      phase: 4.5,
      startAt: 0.02,
      endAt: 0.57,
    },
  ];

  var targetScrollProgress = 0;
  var smoothScrollProgress = 0;
  var heroInView = true;

  function computeScrollProgress() {
    if (!heroRunway) return 0;
    var rect = heroRunway.getBoundingClientRect();
    var scrollable = Math.max(1, heroRunway.offsetHeight - window.innerHeight);
    var p = clamp(-rect.top / scrollable, 0, 1);
    heroInView = rect.bottom > -120;

    if (siteNav) {
      siteNav.classList.toggle("is-dark", p > 0.55 || -rect.top > scrollable * 0.55);
    }
    return p;
  }

  window.addEventListener("scroll", function () {
    targetScrollProgress = computeScrollProgress();
  }, { passive: true });

  window.addEventListener("resize", function () {
    layoutSceneFrame();
    targetScrollProgress = computeScrollProgress();
  }, { passive: true });

  var startTs = performance.now();

  function tick(now) {
    var t = (now - startTs) * 0.001;
    // Interpolação ultra-suave do progresso de scroll (sem travamentos)
    smoothScrollProgress += (targetScrollProgress - smoothScrollProgress) * (prefersReducedMotion ? 1 : 0.14);
    var p = smoothScrollProgress;

    if (heroInView) {
      // 1) Renderiza o vento no gramado (WebGL)
      if (gl && glTextureReady) {
        gl.uniform1f(glTimeLoc, t);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      // 2) Partículas sutis de luz dourada levadas pelo vento (desaparecem conforme escurece)
      if (pCtx && !prefersReducedMotion) {
        var pw = windParticlesCanvas.width;
        var ph = windParticlesCanvas.height;
        pCtx.clearRect(0, 0, pw, ph);
        var particleVis = 1 - smoothstep(0.55, 0.92, p);
        if (particleVis > 0.02) {
          for (var i = 0; i < particles.length; i++) {
            var pt = particles[i];
            pt.x += pt.vx * 0.0045;
            pt.y += (pt.vy + Math.sin(t * 1.4 + pt.phase) * 0.0025) * 0.0045;
            if (pt.x > 1.04) {
              pt.x = -0.04;
              pt.y = 0.36 + Math.random() * 0.58;
            }
            var a = pt.alpha * particleVis * (0.65 + 0.35 * Math.sin(t * 2.2 + pt.phase));
            pCtx.beginPath();
            pCtx.fillStyle = "rgba(255, 244, 198, " + a.toFixed(3) + ")";
            pCtx.arc(pt.x * pw, pt.y * ph, pt.r, 0, Math.PI * 2);
            pCtx.fill();
          }
        }
      }

      // 3) Posiciona cada um dos 4 produtos Apple + sombras de contato na mesa
      for (var d = 0; d < devices.length; d++) {
        var dev = devices[d];
        if (!dev.el) continue;

        var localT = clamp((p - dev.startAt) / (dev.endAt - dev.startAt), 0, 1);
        var land = easeInOutCubic(localT);

        // Flutuação viva enquanto está no ar, vai zerando perfeitamente ao tocar a mesa
        var floatWeight = 1 - easeOutCubic(localT);
        var floatY = prefersReducedMotion ? 0 : Math.sin(t * dev.floatFreq + dev.phase) * dev.floatAmp * floatWeight;
        var floatX = prefersReducedMotion ? 0 : Math.cos(t * (dev.floatFreq * 0.72) + dev.phase) * (dev.floatAmp * 0.38) * floatWeight;
        var floatRot = prefersReducedMotion ? 0 : Math.sin(t * 0.8 + dev.phase) * 1.4 * floatWeight;

        var tx = (dev.dxPct / 100) * sceneWidth * land + floatX;
        var ty = (dev.dyPct / 100) * sceneHeight * land + floatY;
        var rot = lerp(0, dev.rotEnd, land) + floatRot;
        var sc = lerp(1, dev.scaleEnd, land);

        dev.el.style.transform =
          "translate3d(" + tx.toFixed(2) + "px, " + ty.toFixed(2) + "px, 0) rotate(" + rot.toFixed(2) + "deg) scale(" + sc.toFixed(4) + ")";

        if (dev.shadow) {
          var sOpacity = lerp(0.10, 0.62, land);
          var sScaleX = lerp(1.38, 0.94, land);
          var sScaleY = lerp(1.45, 0.85, land);
          var sBlur = lerp(18, 5, land);
          dev.shadow.style.opacity = sOpacity.toFixed(3);
          dev.shadow.style.filter = "blur(" + sBlur.toFixed(1) + "px)";
          dev.shadow.style.transform = "scale(" + sScaleX.toFixed(3) + ", " + sScaleY.toFixed(3) + ")";
        }
      }

      // 4) Headline sobe e desaparece suavemente enquanto o usuário desce
      if (heroCopy) {
        var copyFade = 1 - smoothstep(0.06, 0.36, p);
        var copyY = -smoothstep(0.04, 0.42, p) * 46;
        heroCopy.style.opacity = copyFade.toFixed(3);
        heroCopy.style.transform = "translate3d(-50%, " + copyY.toFixed(1) + "px, 0)";
      }

      if (heroScrollHint) {
        heroScrollHint.style.opacity = (1 - smoothstep(0.02, 0.16, p)).toFixed(3);
      }

      // 5) TRANSIÇÃO CONTÍNUA ESCURECENDO:
      // Conforme o setup pousa na mesa (p: 0.46 -> 1.0), o dia dourado escurece
      // progressivamente até fundir no fundo #070708 da Linha Apple 2026
      var dusk = smoothstep(0.46, 0.98, p);
      var zoom = lerp(1.0, 1.075, dusk);
      var sceneBright = lerp(1.0, 0.24, dusk);
      var sceneSat = lerp(1.0, 0.68, dusk);

      if (sceneFrame) {
        sceneFrame.style.transform =
          "translate3d(calc(-50% + " + sceneOffsetX.toFixed(1) + "px), -50%, 0) scale(" + zoom.toFixed(4) + ")";
        sceneFrame.style.filter = "brightness(" + sceneBright.toFixed(3) + ") saturate(" + sceneSat.toFixed(3) + ")";
      }

      if (heroDarkenVeil) {
        heroDarkenVeil.style.opacity = Math.pow(dusk, 1.15).toFixed(3);
      }

      if (heroEmeraldMist) {
        var mist = smoothstep(0.62, 1.0, p);
        heroEmeraldMist.style.opacity = mist.toFixed(3);
      }
    }

    requestAnimationFrame(tick);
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
  layoutSceneFrame();
  initParticles();
  initMeadowWebGL();
  targetScrollProgress = computeScrollProgress();
  smoothScrollProgress = targetScrollProgress;
  requestAnimationFrame(tick);
})();
