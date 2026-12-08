(function () {
  var WHATSAPP = "5522988572069";

  // Tema claro/escuro sincronizado com o Link na Bio
  var root = document.documentElement;
  var toggle = document.getElementById("themeToggle");
  var metaTheme = document.querySelector('meta[name="theme-color"]');
  if (toggle) {
    toggle.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      root.setAttribute("data-theme", next);
      localStorage.setItem("gentech_bio_theme", next);
      if (metaTheme) metaTheme.setAttribute("content", next === "light" ? "#f3f7f4" : "#050a07");
    });
  }

  var state = {
    step: 0,
    uso: null,
    carga: null,
    mobilidade: null,
    armazenamento: null,
    cor: null,
  };

  var screenIntro = document.getElementById("screenIntro");
  var screenQuestion = document.getElementById("screenQuestion");
  var screenLoading = document.getElementById("screenLoading");
  var screenResult = document.getElementById("screenResult");
  var questionBox = document.getElementById("questionBox");
  var qEyebrow = document.getElementById("qEyebrow");
  var qTitle = document.getElementById("qTitle");
  var qSub = document.getElementById("qSub");
  var optionsList = document.getElementById("optionsList");
  var stepCounter = document.getElementById("stepCounter");
  var stepTabs = document.querySelectorAll("#stepTabs .seg-item");
  var btnBack = document.getElementById("btnBack");

  /**
   * Calcula a linha, tela e memória RAM reais do catálogo GenPhone (Apple 2026)
   * com base nas respostas de uso, carga e mobilidade.
   */
  function calcularBase() {
    var uso = state.uso;
    var carga = state.carga;
    var mob = state.mobilidade;

    // 0. 100% fixo na mesa (já tem monitor) → Mac mini (ou Mac Studio no uso extremo)
    if (mob === "desktop") {
      if (uso === "extremo") {
        return {
          familia: "MAC_STUDIO",
          modelo: "Mac Studio",
          tela: "Desktop (usa seu monitor)",
          ram: "36GB",
          storages: [
            { id: "512GB", label: "512GB SSD", desc: "Base do Mac Studio — potência máxima fixa na mesa com conexão rápida pra SSD externo.", tag: "Base Studio" },
          ],
          cores: [
            { id: "Prateado", swatch: "#d4d7dc", desc: "Acabamento único oficial do Mac Studio em alumínio natural" },
          ],
          motivoModelo: "Para produção extrema 100% fixa na mesa, o Mac Studio entrega potência de estúdio em formato ultracompacto.",
        };
      }
      var ramMini = uso === "pro" || carga === "pesado" || (uso === "criativo" && carga === "multitarefa") ? "24GB" : "16GB";
      return {
        familia: "MAC_MINI",
        modelo: "Mac mini",
        tela: "Desktop (usa seu monitor)",
        ram: ramMini,
        storages: ramMini === "24GB"
          ? [
              { id: "512GB", label: "512GB SSD", desc: "Combinação ideal com 24GB de RAM para rodar projetos e apps pesados com folga.", tag: "Recomendado" },
            ]
          : [
              { id: "256GB", label: "256GB SSD", desc: "Entrada do Mac mini — ótimo custo-benefício pra quem usa nuvem ou SSD externo.", tag: "Base Mac mini" },
              { id: "512GB", label: "512GB SSD", desc: "Mais espaço interno pra programas e arquivos sem depender de HD externo.", tag: "Mais escolhido" },
            ],
        cores: [
          { id: "Prateado", swatch: "#d4d7dc", desc: "Cor única oficial do Mac mini em alumínio natural" },
        ],
        motivoModelo: "Como fica 100% fixo na mesa com seu monitor, o Mac mini entrega desempenho Apple de sobra pelo melhor custo-benefício.",
      };
    }

    // 1. Uso extremo profissional → MacBook Pro M5 Max 16"
    if (uso === "extremo") {
      return {
        familia: "PRO_MAX",
        modelo: 'MacBook Pro M5 Max 16"',
        tela: '16"',
        ram: carga === "pesado" ? "48GB" : "36GB",
        storages: [
          { id: "2TB", label: "2TB SSD", desc: "Capacidade inicial do M5 Max — espaço de sobra pra projetos em 4K/8K e 3D.", tag: "Base M5 Max" },
        ],
        cores: [
          { id: "Preto-espacial", swatch: "#1d1f21", desc: "Acabamento escuro fosco profissional" },
          { id: "Prateado", swatch: "#d4d7dc", desc: "Clássico Apple em alumínio natural" },
          { id: "Tanto faz", swatch: "linear-gradient(135deg,#1d1f21 50%,#d4d7dc 50%)", desc: "Pode cotar a cor com melhor disponibilidade" },
        ],
        motivoModelo: "Para projetos extremos em 4K/8K, 3D e IA pesada, o chip M5 Max entrega máxima performance contínua.",
      };
    }

    // 2. Edição 4K, 3D, CAD ou IA → MacBook Pro M5 ou M5 Pro
    if (uso === "pro") {
      if (mob === "mesa") {
        // 16" na linha atual é M5 Pro (começa em 24GB / 1TB)
        return {
          familia: "PRO_M5_PRO",
          modelo: 'MacBook Pro M5 Pro 16"',
          tela: '16"',
          ram: carga === "pesado" ? "48GB" : "24GB",
          storages: [
            { id: "1TB", label: "1TB SSD", desc: "Capacidade inicial do Pro 16\" — excelente para projetos 4K e bibliotecas grandes.", tag: "Base M5 Pro" },
          ],
          cores: [
            { id: "Preto-espacial", swatch: "#1d1f21", desc: "Acabamento escuro fosco profissional" },
            { id: "Prateado", swatch: "#d4d7dc", desc: "Clássico Apple em alumínio natural" },
            { id: "Tanto faz", swatch: "linear-gradient(135deg,#1d1f21 50%,#d4d7dc 50%)", desc: "Pode cotar a cor com melhor disponibilidade" },
          ],
          motivoModelo: "Tela de 16\" com resfriamento ativo e chip M5 Pro para aguentar edição 4K, CAD e 3D sem cair desempenho.",
        };
      }
      // 14" portátil: M5 Pro se carga pesada, senão Pro M5 14"
      if (carga === "pesado") {
        return {
          familia: "PRO_M5_PRO",
          modelo: 'MacBook Pro M5 Pro 14"',
          tela: '14"',
          ram: "24GB",
          storages: [
            { id: "1TB", label: "1TB SSD", desc: "Base do M5 Pro — ótimo equilíbrio para projetos pesados em 4K e 3D.", tag: "Mais escolhido" },
            { id: "2TB", label: "2TB SSD", desc: "Para guardar vários projetos grandes direto no Mac sem depender de HD externo." },
          ],
          cores: [
            { id: "Preto-espacial", swatch: "#1d1f21", desc: "Acabamento escuro fosco profissional" },
            { id: "Prateado", swatch: "#d4d7dc", desc: "Clássico Apple em alumínio natural" },
            { id: "Tanto faz", swatch: "linear-gradient(135deg,#1d1f21 50%,#d4d7dc 50%)", desc: "Pode cotar a cor com melhor disponibilidade" },
          ],
          motivoModelo: "O MacBook Pro M5 Pro 14\" une potência profissional para 4K/3D/CAD com tamanho prático pra levar todo dia.",
        };
      }
      return {
        familia: "PRO_M5",
        modelo: 'MacBook Pro M5 14"',
        tela: '14"',
        ram: carga === "multitarefa" ? "24GB" : "16GB",
        storages: carga === "multitarefa"
          ? [
              { id: "1TB", label: "1TB SSD", desc: "Espaço confortável para projetos de vídeo, fotos e aplicativos pesados.", tag: "Recomendado" },
              { id: "2TB", label: "2TB SSD", desc: "Para manter tudo salvo direto no Mac sem preocupar com espaço." },
            ]
          : [
              { id: "512GB", label: "512GB SSD", desc: "Capacidade inicial do Pro M5 — atende bem projetos leves a médios." },
              { id: "1TB", label: "1TB SSD", desc: "Mais folga para editar vídeos em 4K e guardar arquivos grandes.", tag: "Recomendado" },
            ],
        cores: [
          { id: "Preto-espacial", swatch: "#1d1f21", desc: "Acabamento escuro fosco profissional" },
          { id: "Prateado", swatch: "#d4d7dc", desc: "Clássico Apple em alumínio natural" },
          { id: "Tanto faz", swatch: "linear-gradient(135deg,#1d1f21 50%,#d4d7dc 50%)", desc: "Pode cotar a cor com melhor disponibilidade" },
        ],
        motivoModelo: "O MacBook Pro M5 14\" tem tela XDR de 120Hz e resfriamento ativo para trabalhos criativos e técnicos.",
      };
    }

    // 3. Estudo/escritório ou Design/Programação → MacBook Air M5 (13" ou 15")
    var polegadas = mob === "mesa" ? '15"' : '13"';
    var ram = (uso === "criativo" && (carga === "multitarefa" || carga === "pesado")) || carga === "pesado" ? "24GB" : "16GB";
    return {
      familia: "AIR_M5",
      modelo: "MacBook Air M5 " + polegadas,
      tela: polegadas,
      ram: ram,
      storages: [
        { id: "512GB", label: "512GB SSD", desc: "Capacidade inicial do Air M5 — já atende muito bem estudo, trabalho e projetos.", tag: "Base Air M5" },
        { id: "1TB", label: "1TB SSD", desc: "Ideal se você guarda muitas fotos, vídeos ou projetos grandes no próprio Mac." },
      ],
      cores: [
        { id: "Azul-céu", swatch: "#a9c5d9", desc: "Tom claro moderno e exclusivo da linha Air" },
        { id: "Meia-noite", swatch: "#1c2430", desc: "Azul bem escuro, sóbrio e elegante" },
        { id: "Estelar", swatch: "#e6dfd3", desc: "Dourado champanhe bem discreto" },
        { id: "Prateado", swatch: "#d4d7dc", desc: "Clássico Apple em alumínio natural" },
        { id: "Tanto faz", swatch: "linear-gradient(135deg,#1c2430 50%,#a9c5d9 50%)", desc: "Pode cotar a cor com melhor disponibilidade" },
      ],
      motivoModelo:
        uso === "criativo"
          ? "O MacBook Air M5 dá conta de programação, design e multitarefa com folga, sendo super leve e silencioso."
          : "Para estudo, escritório e rotina diária, o MacBook Air M5 entrega bateria pro dia inteiro e velocidade de sobra.",
    };
  }

  var QUESTIONS = [
    function () {
      return {
        key: "uso",
        eyebrow: "PASSO 1 • USO PRINCIPAL",
        title: "O que você mais vai fazer no MacBook?",
        sub: "Escolha o que melhor descreve a sua rotina no dia a dia.",
        options: [
          { id: "dia", icon: "Aa", label: "Estudo, escritório e dia a dia", desc: "PDFs, navegador, planilhas, reuniões, aulas e redes sociais." },
          { id: "criativo", icon: "&lt;/&gt;", label: "Design, fotos ou programação", desc: "Photoshop, Figma, Lightroom, VS Code, Claude Code, web." },
          { id: "pro", icon: "4K", label: "Edição 4K, 3D, CAD ou IA", desc: "Premiere, Final Cut, DaVinci, AutoCAD, SketchUp, Blender." },
          { id: "extremo", icon: "MAX", label: "Produção extrema profissional", desc: "Vídeos longos em 4K/8K, 3D pesado e IA local em escala." },
        ],
      };
    },
    function () {
      return {
        key: "carga",
        eyebrow: "PASSO 2 • MEMÓRIA RAM",
        title: "Como costuma ser o seu ritmo de trabalho?",
        sub: "Isso define se 16GB atende com folga ou se vale subir para 24GB+.",
        options: [
          { id: "leve", icon: "16", label: "Uso tranquilo", desc: "Poucos programas abertos ao mesmo tempo, sem travar." },
          { id: "multitarefa", icon: "24", label: "Muitas abas e apps juntos", desc: "Vários projetos, abas e programas rodando em paralelo." },
          { id: "pesado", icon: "PRO", label: "Projetos pesados simultâneos", desc: "Arquivos grandes, renderização, IA ou múltiplos ambientes." },
        ],
      };
    },
    function () {
      return {
        key: "mobilidade",
        eyebrow: "PASSO 3 • FORMATO E TELA",
        title: "Onde o Mac vai ficar na maior parte do tempo?",
        sub: "Define se vale um MacBook portátil, tela grande ou um Mac mini fixo na mesa.",
        options: [
          { id: "portatil", icon: '13"', label: "Levo pra todo lado", desc: "Mochila, faculdade, obra, clientes ou viagens (MacBook 13\" ou 14\")." },
          { id: "mesa", icon: '15"', label: "Mais na mesa, mas quero notebook", desc: "Tela maior pra dividir janelas com mobilidade quando precisar (15\" ou 16\")." },
          { id: "desktop", icon: "MINI", label: "100% fixo na mesa (já tenho monitor)", desc: "Não preciso carregar — quero o melhor custo-benefício em desktop (Mac mini).", tag: "Mac mini" },
        ],
      };
    },
    function () {
      var base = calcularBase();
      return {
        key: "armazenamento",
        eyebrow: "PASSO 4 • ARMAZENAMENTO",
        title: "Quanto de espaço interno faz sentido pra você?",
        sub: "Opções reais disponíveis para o " + base.modelo + ".",
        options: base.storages.map(function (s) {
          return { id: s.id, icon: s.id, label: s.label, desc: s.desc, tag: s.tag };
        }),
      };
    },
    function () {
      var base = calcularBase();
      return {
        key: "cor",
        eyebrow: "PASSO 5 • ACABAMENTO",
        title: "Qual cor combina mais com você?",
        sub: "Cores oficiais disponíveis para o " + base.modelo + ".",
        options: base.cores.map(function (c) {
          return { id: c.id, swatch: c.swatch, label: c.id, desc: c.desc };
        }),
      };
    },
  ];

  function showOnly(target) {
    [screenIntro, screenQuestion, screenLoading, screenResult].forEach(function (el) {
      el.hidden = el !== target;
    });
  }

  function renderStep(dir) {
    var q = QUESTIONS[state.step]();
    stepCounter.textContent = "0" + (state.step + 1) + " / 0" + QUESTIONS.length;
    stepTabs.forEach(function (tab, idx) {
      tab.classList.toggle("active", idx === state.step);
      tab.classList.toggle("done", idx < state.step);
    });

    qTitle.textContent = q.title;
    qSub.textContent = q.sub;
    optionsList.innerHTML = "";

    q.options.forEach(function (opt, idx) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "opt-btn" + (state[q.key] === opt.id ? " selected" : "");
      btn.style.animationDelay = (idx * 55 + 40) + "ms";

      var visual = opt.swatch
        ? '<span class="opt-swatch" style="background:' + opt.swatch + '"></span>'
        : '<span class="opt-icon">' + opt.icon + "</span>";
      var tag = opt.tag ? '<span class="opt-tag">' + opt.tag + "</span>" : "";

      btn.innerHTML =
        visual +
        '<div class="opt-copy"><strong>' + opt.label + "</strong><span>" + opt.desc + "</span></div>" +
        tag;

      btn.addEventListener("click", function () {
        state[q.key] = opt.id;
        optionsList.querySelectorAll(".opt-btn").forEach(function (b) { b.classList.remove("selected"); });
        btn.classList.add("selected");
        setTimeout(function () {
          if (state.step < QUESTIONS.length - 1) {
            state.step += 1;
            renderStep("next");
          } else {
            showResult();
          }
        }, 210);
      });

      optionsList.appendChild(btn);
    });

    // Transição direcional suave
    questionBox.classList.remove("anim-next", "anim-prev");
    void questionBox.offsetWidth;
    questionBox.classList.add(dir === "prev" ? "anim-prev" : "anim-next");
  }

  // Permite clicar nas abas anteriores para voltar rápido
  stepTabs.forEach(function (tab, idx) {
    tab.addEventListener("click", function () {
      if (idx < state.step) {
        state.step = idx;
        renderStep("prev");
      }
    });
  });

  function showResult() {
    showOnly(screenLoading);
    var statusEl = document.getElementById("loadingStatus");
    var msgs = ["Analisando sua rotina…", "Definindo tela e memória ideais…", "Fechando configuração Apple 2026…"];
    if (statusEl) statusEl.textContent = msgs[0];
    setTimeout(function () { if (statusEl) statusEl.textContent = msgs[1]; }, 340);
    setTimeout(function () { if (statusEl) statusEl.textContent = msgs[2]; }, 700);
    setTimeout(function () {
      var base = calcularBase();
      var storage = state.armazenamento || base.storages[0].id;
      var cor = state.cor || "Tanto faz";

      document.getElementById("resModel").textContent = base.modelo;
      document.getElementById("resPills").innerHTML = [
        "APPLE 2026",
        base.ram + " RAM",
        storage + " SSD",
      ]
        .map(function (p) {
          return '<span class="glass-pill">' + p + "</span>";
        })
        .join("");

      var ehDesktop = base.familia === "MAC_MINI" || base.familia === "MAC_STUDIO";
      var specs = [
        { k: ehDesktop ? "Formato" : "Tela", v: ehDesktop ? base.tela : base.tela + " Liquid Retina" },
        { k: "Memória RAM", v: base.ram + " unificada" },
        { k: "Armazenamento", v: storage + " SSD" },
        { k: "Cor", v: cor },
      ];
      document.getElementById("resSpecs").innerHTML = specs
        .map(function (s) {
          return '<div class="spec-cell"><span>' + s.k + "</span><strong>" + s.v + "</strong></div>";
        })
        .join("");

      var motivoTela =
        ehDesktop
          ? "Formato desktop ultracompacto: você aproveita seu monitor, teclado e mouse sem pagar por tela embutida."
          : state.mobilidade === "mesa"
            ? "Tela de " + base.tela + " dá mais conforto pra dividir janelas e trabalhar horas seguidas."
            : "Tela de " + base.tela + " mantém o Mac leve e prático pra levar na mochila todo dia.";
      var motivoRam =
        base.ram === "16GB"
          ? "16GB de RAM com " + storage + " SSD atendem sua rotina com folga, sem pagar por sobra."
          : base.ram + " de RAM com " + storage + " SSD dão fôlego de sobra pra manter vários projetos abertos sem engasgar.";

      document.getElementById("resReasons").innerHTML = [base.motivoModelo, motivoTela, motivoRam]
        .map(function (r) {
          return "<li>" + r + "</li>";
        })
        .join("");

      var usoNome = {
        dia: "estudo/escritório",
        criativo: "design/programação",
        pro: "edição 4K/3D/CAD",
        extremo: "produção profissional extrema",
      }[state.uso] || "uso geral";

      var msg =
        "Oi! Fiz o quiz do Mac Ideal da GenTech e montei esta configuração:\n" +
        "• Modelo: " + base.modelo + "\n" +
        "• Memória: " + base.ram + "\n" +
        "• Armazenamento: " + storage + "\n" +
        "• Cor: " + cor + "\n" +
        "• Uso: " + usoNome + "\n\n" +
        "Pode me passar o valor certinho?";

      document.getElementById("btnWaResult").href =
        "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(msg);

      showOnly(screenResult);
    }, 1050);
  }

  document.getElementById("btnStart").addEventListener("click", function () {
    state.step = 0;
    showOnly(screenQuestion);
    renderStep("next");
  });

  btnBack.addEventListener("click", function () {
    if (state.step === 0) {
      showOnly(screenIntro);
    } else {
      state.step -= 1;
      renderStep("prev");
    }
  });

  document.getElementById("btnRestart").addEventListener("click", function () {
    state = { step: 0, uso: null, carga: null, mobilidade: null, armazenamento: null, cor: null };
    showOnly(screenQuestion);
    renderStep("next");
  });
})();
