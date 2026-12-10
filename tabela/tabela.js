(function () {
  "use strict";

  var API_URL = "https://gentech-859666827384.southamerica-east1.run.app/api/tabela/gentech";
  var FALLBACK_WA = "5522988572069";

  var ROTULO_CATEGORIA = {
    IPHONE: "iPhone",
    MAC: "MacBook & Mac",
    IPAD: "iPad",
    AIRPODS: "AirPods",
    WATCH: "Apple Watch",
    ACESSORIOS: "Acessórios",
    CONSOLES: "Consoles",
    CAIXAS_DE_SOM: "Caixas de som",
    DRONES: "Drones",
    SEMINOVOS: "Seminovos",
  };

  var root = document.documentElement;
  var metaTheme = document.querySelector('meta[name="theme-color"]');
  var themeToggle = document.getElementById("themeToggle");
  var updatedText = document.getElementById("updatedText");
  var searchInput = document.getElementById("searchInput");
  var searchClear = document.getElementById("searchClear");
  var payBar = document.getElementById("payBar");
  var catBar = document.getElementById("catBar");
  var contentArea = document.getElementById("contentArea");
  var ctaWaGeral = document.getElementById("ctaWaGeral");

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      root.setAttribute("data-theme", next);
      localStorage.setItem("gentech_bio_theme", next);
      if (metaTheme) metaTheme.setAttribute("content", next === "light" ? "#f3f7f4" : "#060b08");
    });
  }

  var state = {
    dados: null,
    categoria: "TODOS",
    busca: "",
    parcelas: 0, // 0 = Pix à vista
    soComPreco: false,
    corPorConfig: {},
  };

  function brl(centavos) {
    return (centavos / 100).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
      minimumFractionDigits: centavos % 100 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    });
  }

  function brlExato(centavos) {
    return (centavos / 100).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  /** Mesma fórmula exata da GenPhone (src/lib/preco/cartao.ts): repasse por divisão, arredondado pra cima no centavo. */
  function calcularParcela(precoCentavos, taxaPontosBase, parcelas) {
    var num = precoCentavos * 10000;
    var den = 10000 - taxaPontosBase;
    var inteiro = Math.floor(num / den);
    var totalCentavos = inteiro * den < num ? inteiro + 1 : inteiro;
    var parcelaCentavos = Math.round(totalCentavos / Math.max(1, parcelas));
    return { totalCentavos: totalCentavos, parcelaCentavos: parcelaCentavos };
  }

  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function norm(str) {
    return String(str || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function taxaPara(parcelas) {
    if (!state.dados || !parcelas) return null;
    for (var i = 0; i < state.dados.taxas.length; i++) {
      if (state.dados.taxas[i].parcelas === parcelas) return state.dados.taxas[i].taxaPontosBase;
    }
    return null;
  }

  function whatsappNumero() {
    return FALLBACK_WA;
  }

  function linkWa(texto) {
    return "https://wa.me/" + whatsappNumero() + "?text=" + encodeURIComponent(texto);
  }

  function renderPayBar() {
    if (!state.dados || !payBar) return;
    var taxas = state.dados.taxas || [];
    var destaque = state.dados.parcelasDestaque;
    var maxP = state.dados.maxParcelas || 0;
    // Sem taxas (a GenTech mostra só o valor à vista; parcelamento é no WhatsApp): sem botões de pagamento.
    payBar.hidden = !taxas.length;
    if (!taxas.length) return;

    var botoes = [0];
    [12, 18, 21].forEach(function (p) {
      if (taxaPara(p) !== null && botoes.indexOf(p) === -1) botoes.push(p);
    });
    if (destaque && taxaPara(destaque) !== null && botoes.indexOf(destaque) === -1) botoes.push(destaque);
    if (maxP && taxaPara(maxP) !== null && botoes.indexOf(maxP) === -1) botoes.push(maxP);
    botoes.sort(function (a, b) { return a - b; });

    var html = botoes
      .map(function (p) {
        var label = p === 0 ? "Pix" : p + "x";
        var active = state.parcelas === p ? " is-active" : "";
        return '<button type="button" class="pay-chip' + active + '" data-parcelas="' + p + '">' + label + "</button>";
      })
      .join("");

    if (taxas.length > botoes.length - 1) {
      var outroAtivo = state.parcelas > 0 && botoes.indexOf(state.parcelas) === -1;
      html += '<select class="pay-select' + (outroAtivo ? " is-active" : "") + '" id="paySelect" aria-label="Outras parcelas">';
      html += '<option value="0"' + (!outroAtivo ? " selected" : "") + ">Outras…</option>";
      taxas.forEach(function (t) {
        var sel = state.parcelas === t.parcelas ? " selected" : "";
        html += '<option value="' + t.parcelas + '"' + sel + ">" + t.parcelas + "x</option>";
      });
      html += "</select>";
    }

    payBar.innerHTML = html;

    payBar.querySelectorAll(".pay-chip").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.parcelas = Number(btn.getAttribute("data-parcelas")) || 0;
        renderPayBar();
        renderLista();
      });
    });

    var sel = document.getElementById("paySelect");
    if (sel) {
      sel.addEventListener("change", function () {
        var v = Number(sel.value) || 0;
        if (v > 0) {
          state.parcelas = v;
          renderPayBar();
          renderLista();
        }
      });
    }
  }

  function renderCatBar() {
    if (!state.dados || !catBar) return;
    var lacrados = state.dados.lacrados || [];
    var seminovos = state.dados.seminovos || [];
    var contagens = {};
    lacrados.forEach(function (m) {
      var n = m.configuracoes.filter(function (c) { return !state.soComPreco || c.precoCentavos != null; }).length;
      if (n) contagens[m.categoria] = (contagens[m.categoria] || 0) + n;
    });
    var totalConfigs = Object.keys(contagens).reduce(function (s, k) { return s + contagens[k]; }, 0) + seminovos.length;

    var itens = [{ chave: "TODOS", rotulo: "Todos", qtd: totalConfigs }];
    (state.dados.categorias || []).forEach(function (cat) {
      if (contagens[cat]) {
        itens.push({ chave: cat, rotulo: ROTULO_CATEGORIA[cat] || cat, qtd: contagens[cat] });
      }
    });
    if (seminovos.length) {
      itens.push({ chave: "SEMINOVOS", rotulo: "Seminovos", qtd: seminovos.length });
    }

    var temSemEstoque = lacrados.some(function (m) {
      return m.configuracoes.some(function (c) { return c.precoCentavos == null; });
    });

    catBar.innerHTML =
      itens
        .map(function (it) {
          var active = state.categoria === it.chave ? " is-active" : "";
          return (
            '<button type="button" class="cat-chip' + active + '" role="tab" aria-selected="' + (state.categoria === it.chave) + '" data-cat="' + esc(it.chave) + '">' +
            esc(it.rotulo) + "<span>" + it.qtd + "</span></button>"
          );
        })
        .join("") +
      (temSemEstoque
        ? '<button type="button" class="cat-chip cat-chip-toggle' + (state.soComPreco ? " is-active" : "") + '" id="toggleSoPreco" aria-pressed="' + state.soComPreco + '">Só com preço</button>'
        : "");

    catBar.querySelectorAll(".cat-chip[data-cat]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.categoria = btn.getAttribute("data-cat") || "TODOS";
        renderCatBar();
        renderLista();
      });
    });

    var toggleBtn = document.getElementById("toggleSoPreco");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", function () {
        state.soComPreco = !state.soComPreco;
        renderCatBar();
        renderLista();
      });
    }
  }

  function formatarPrecoLinha(precoCentavos) {
    var destaque = state.dados.parcelasDestaque || state.dados.maxParcelas;
    var taxaDestaque = destaque ? taxaPara(destaque) : null;

    if (state.parcelas > 0) {
      var taxa = taxaPara(state.parcelas);
      if (taxa !== null) {
        var sim = calcularParcela(precoCentavos, taxa, state.parcelas);
        return {
          principal: state.parcelas + "x de " + brlExato(sim.parcelaCentavos),
          secundario: brl(precoCentavos) + " no Pix",
          resumoWa: state.parcelas + "x de " + brlExato(sim.parcelaCentavos) + " (ou " + brl(precoCentavos) + " no Pix)",
        };
      }
    }

    var sub = "";
    if (destaque && taxaDestaque !== null) {
      var simD = calcularParcela(precoCentavos, taxaDestaque, destaque);
      sub = "ou " + destaque + "x de " + brlExato(simD.parcelaCentavos);
    }
    return {
      principal: brl(precoCentavos),
      secundario: sub || "à vista no Pix · parcelamento: consulte no WhatsApp",
      resumoWa: brl(precoCentavos) + " no Pix",
    };
  }

  function iconeWa() {
    return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>';
  }

  function renderLista() {
    if (!state.dados || !contentArea) return;
    var q = norm(state.busca.trim());
    var grupos = [];

    if (state.categoria !== "SEMINOVOS") {
      var porCat = {};
      (state.dados.lacrados || []).forEach(function (m) {
        if (state.categoria !== "TODOS" && m.categoria !== state.categoria) return;
        var configs = m.configuracoes.filter(function (c) {
          if (state.soComPreco && c.precoCentavos == null) return false;
          if (!q) return true;
          var coresTxt = (c.precos || []).map(function (p) { return p.corNome || ""; }).join(" ");
          var coresModeloTxt = (m.cores || []).map(function (p) { return p.nome || ""; }).join(" ");
          return norm(m.nome + " " + c.rotulo + " " + coresTxt + " " + coresModeloTxt + " " + (ROTULO_CATEGORIA[m.categoria] || "")).indexOf(q) !== -1;
        });
        if (!configs.length) return;
        if (!porCat[m.categoria]) porCat[m.categoria] = [];
        porCat[m.categoria].push({ modelo: m, configs: configs });
      });

      (state.dados.categorias || []).forEach(function (cat) {
        if (porCat[cat] && porCat[cat].length) {
          grupos.push({ tipo: "LACRADO", chave: cat, titulo: ROTULO_CATEGORIA[cat] || cat, modelos: porCat[cat] });
        }
      });
    }

    if (state.categoria === "TODOS" || state.categoria === "SEMINOVOS") {
      var semi = (state.dados.seminovos || []).filter(function (u) {
        if (!q) return true;
        return norm(u.nome + " " + u.rotulo + " " + (u.cor || "") + " seminovo").indexOf(q) !== -1;
      });
      if (semi.length) {
        grupos.push({ tipo: "SEMINOVO", chave: "SEMINOVOS", titulo: "Seminovos disponíveis", itens: semi });
      }
    }

    if (!grupos.length) {
      contentArea.innerHTML =
        '<div class="state-box">' +
        "<strong>Nenhum modelo encontrado" + (state.busca ? ' para "' + esc(state.busca) + '"' : "") + "</strong>" +
        "<p>Se você procura uma configuração específica (mais RAM, SSD ou outra cor), chama a gente no WhatsApp que cotamos sob encomenda.</p>" +
        '<a class="btn-emerald" href="' + linkWa("Oi! Procurei " + (state.busca || "um modelo") + " na tabela de preços da GenTech e queria cotar.") + '" target="_blank" rel="noopener noreferrer">Cotar no WhatsApp</a>' +
        "</div>";
      return;
    }

    contentArea.innerHTML = grupos
      .map(function (g) {
        if (g.tipo === "SEMINOVO") {
          var cardsSemi = g.itens
            .map(function (u) {
              var pr = formatarPrecoLinha(u.precoCentavos);
              var detalhe = [u.cor, u.bateriaSaude ? "Bateria " + u.bateriaSaude + "%" : null].filter(Boolean).join(" · ");
              var msg = "Oi! Vi o seminovo " + u.nome + " " + u.rotulo + (u.cor ? " (" + u.cor + ")" : "") + " na tabela da GenTech (" + pr.resumoWa + "). Ainda está disponível?";
              return (
                '<article class="model-card">' +
                '<div class="model-head"><h3 class="model-name">' + esc(u.nome) + '</h3><span class="model-tag">Seminovo</span></div>' +
                '<div class="config-list"><div class="config-row">' +
                '<div class="config-info"><span class="config-label">' + esc(u.rotulo) + "</span>" +
                (detalhe ? '<span class="config-meta">' + esc(detalhe) + "</span>" : "") +
                "</div>" +
                '<div class="config-price-col"><span class="price-main">' + esc(pr.principal) + '</span><span class="price-sub">' + esc(pr.secundario) + "</span></div>" +
                '<a class="row-wa" href="' + linkWa(msg) + '" target="_blank" rel="noopener noreferrer" aria-label="Pedir ' + esc(u.nome) + ' no WhatsApp" title="Pedir no WhatsApp">' + iconeWa() + "</a>" +
                "</div></div></article>"
              );
            })
            .join("");
          return (
            '<div class="cat-group">' +
            '<div class="cat-group-head"><h2 class="cat-group-title">' + esc(g.titulo) + '</h2><span class="cat-group-count">' + g.itens.length + " " + (g.itens.length === 1 ? "unidade" : "unidades") + "</span></div>" +
            '<div class="models-grid">' + cardsSemi + "</div></div>"
          );
        }

        var cards = g.modelos
          .map(function (entry) {
            var m = entry.modelo;
            var temAlgumPreco = entry.configs.some(function (c) { return c.precoCentavos != null; });
            var rows = entry.configs
              .map(function (c) {
                var precos = c.precos || [];
                var temPreco = c.precoCentavos != null && precos.length > 0;
                if (!temPreco) {
                  var msgC = "Oi! Vi na tabela da GenTech o " + m.nome + " " + c.rotulo + " (sob consulta). Pode me passar o valor e prazo por encomenda?";
                  return (
                    '<div class="config-row">' +
                    '<div class="config-info">' +
                    '<span class="config-label">' + esc(c.rotulo) + "</span>" +
                    '<span class="config-meta">Por encomenda</span>' +
                    "</div>" +
                    '<div class="config-price-col">' +
                    '<span class="price-main is-consult">Sob consulta</span>' +
                    '<span class="price-sub is-consult">Cotar no WhatsApp</span>' +
                    "</div>" +
                    '<a class="row-wa is-consult" href="' + linkWa(msgC) + '" target="_blank" rel="noopener noreferrer" aria-label="Cotar ' + esc(m.nome + " " + c.rotulo) + ' no WhatsApp" title="Cotar no WhatsApp">' + iconeWa() + "</a>" +
                    "</div>"
                  );
                }
                var corEscolhidaId = state.corPorConfig[c.id];
                var ativo = precos[0];
                if (corEscolhidaId) {
                  for (var i = 0; i < precos.length; i++) {
                    if (precos[i].corId === corEscolhidaId) {
                      ativo = precos[i];
                      break;
                    }
                  }
                }
                var pr = formatarPrecoLinha(ativo ? ativo.precoCentavos : c.precoCentavos);
                var coresNomeadas = precos.filter(function (p) { return p.corId && p.corNome; });
                var coresHtml = "";
                if (coresNomeadas.length > 0) {
                  coresHtml =
                    '<div class="color-dots">' +
                    coresNomeadas
                      .map(function (p) {
                        var isAct = ativo && ativo.corId === p.corId ? " is-active" : "";
                        return (
                          '<button type="button" class="color-dot-btn' + isAct + '" data-cfg="' + esc(c.id) + '" data-cor="' + esc(p.corId) + '">' +
                          '<span class="swatch" style="background:' + esc(p.corHex || "#888") + '"></span>' +
                          esc(p.corNome) +
                          "</button>"
                        );
                      })
                      .join("") +
                    "</div>";
                }
                var corTexto = ativo && ativo.corNome ? " (" + ativo.corNome + ")" : "";
                var msg = "Oi! Vi na tabela de preços da GenTech o " + m.nome + " " + c.rotulo + corTexto + " — " + pr.resumoWa + ". Pode confirmar disponibilidade pra encomenda?";
                return (
                  '<div class="config-row">' +
                  '<div class="config-info">' +
                  '<span class="config-label">' + esc(c.rotulo) + "</span>" +
                  coresHtml +
                  "</div>" +
                  '<div class="config-price-col">' +
                  '<span class="price-main">' + esc(pr.principal) + "</span>" +
                  '<span class="price-sub">' + esc(pr.secundario) + "</span>" +
                  "</div>" +
                  '<a class="row-wa" href="' + linkWa(msg) + '" target="_blank" rel="noopener noreferrer" aria-label="Pedir ' + esc(m.nome + " " + c.rotulo) + ' no WhatsApp" title="Pedir no WhatsApp">' + iconeWa() + "</a>" +
                  "</div>"
                );
              })
              .join("");

            return (
              '<article class="model-card' + (temAlgumPreco ? "" : " is-consult") + '">' +
              '<div class="model-head"><h3 class="model-name">' + esc(m.nome) + '</h3><span class="model-tag' + (temAlgumPreco ? "" : " is-consult") + '">' + (temAlgumPreco ? "Lacrado" : "Sob consulta") + "</span></div>" +
              '<div class="config-list">' + rows + "</div>" +
              "</article>"
            );
          })
          .join("");

        return (
          '<div class="cat-group">' +
          '<div class="cat-group-head"><h2 class="cat-group-title">' + esc(g.titulo) + '</h2><span class="cat-group-count">' + g.modelos.length + " " + (g.modelos.length === 1 ? "modelo" : "modelos") + "</span></div>" +
          '<div class="models-grid">' + cards + "</div></div>"
        );
      })
      .join("");

    contentArea.querySelectorAll(".color-dot-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var cfg = btn.getAttribute("data-cfg");
        var cor = btn.getAttribute("data-cor");
        if (cfg && cor) {
          state.corPorConfig[cfg] = cor;
          renderLista();
        }
      });
    });
  }

  function formatarAtualizacao(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "Preços atualizados hoje · sujeitos à variação";
    var data = d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
    var hora = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    return "Atualizada em " + data + " às " + hora + " · sujeitos à variação";
  }

  function carregar() {
    fetch(API_URL, { headers: { Accept: "application/json" } })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (dados) {
        state.dados = dados;
        if (updatedText) updatedText.textContent = formatarAtualizacao(dados.atualizadoEm);
        if (ctaWaGeral) {
          ctaWaGeral.href = linkWa("Oi! Vi a tabela de preços da GenTech e quero tirar uma dúvida.");
        }
        renderPayBar();
        renderCatBar();
        renderLista();
      })
      .catch(function () {
        if (updatedText) updatedText.textContent = "Não foi possível carregar agora";
        contentArea.innerHTML =
          '<div class="state-box">' +
          "<strong>Não conseguimos carregar a tabela agora</strong>" +
          "<p>Tente atualizar ou chame direto no WhatsApp que passamos o valor atualizado na hora.</p>" +
          '<div class="footnote-actions">' +
          '<button type="button" class="btn-ghost" id="btnRetry">Tentar de novo</button>' +
          '<a class="btn-emerald" href="' + linkWa("Oi! Vim pela tabela de preços da GenTech e queria o valor atualizado.") + '" target="_blank" rel="noopener noreferrer">Pedir no WhatsApp</a>' +
          "</div></div>";
        var retry = document.getElementById("btnRetry");
        if (retry) retry.addEventListener("click", carregar);
      });
  }

  if (searchInput) {
    searchInput.addEventListener("input", function () {
      state.busca = searchInput.value;
      if (searchClear) searchClear.hidden = !state.busca;
      renderLista();
    });
  }

  if (searchClear) {
    searchClear.addEventListener("click", function () {
      state.busca = "";
      if (searchInput) {
        searchInput.value = "";
        searchInput.focus();
      }
      searchClear.hidden = true;
      renderLista();
    });
  }

  carregar();
})();
