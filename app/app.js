/* Geladeira Inteligente — lógica do app
   Tudo é salvo no localStorage deste aparelho, na chave "geladeira-inteligente-v1".
   Nenhum dado sai do navegador. */
(function () {
  "use strict";

  var D = window.GeladeiraData;
  var estado = carregar();
  var filtroAtual = "todos";

  /* ---------------- Persistência ---------------- */
  function carregar() {
    try {
      var bruto = localStorage.getItem(D.STORAGE_KEY);
      if (bruto) {
        var parsed = JSON.parse(bruto);
        if (parsed && Array.isArray(parsed.itens) && Array.isArray(parsed.compras)) {
          return parsed;
        }
      }
    } catch (e) { /* armazenamento indisponível: começa com exemplos em memória */ }
    var inicial = D.estadoExemplo();
    salvar(inicial);
    return inicial;
  }

  function salvar(estadoParaSalvar) {
    try {
      localStorage.setItem(D.STORAGE_KEY, JSON.stringify(estadoParaSalvar || estado));
    } catch (e) { /* sem espaço/permissão: o app segue funcionando na sessão */ }
  }

  /* ---------------- Datas e status ---------------- */
  function diasAte(validade) {
    if (!validade) return null;
    var hoje = new Date();
    hoje.setHours(12, 0, 0, 0);
    var partes = validade.split("-");
    var alvo = new Date(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2]), 12);
    return Math.round((alvo - hoje) / 86400000);
  }

  function statusDe(item) {
    var dias = diasAte(item.validade);
    if (dias === null) return { tipo: "ok", rotulo: "Sem validade", dias: null };
    if (dias < 0) return { tipo: "vencido", rotulo: dias === -1 ? "Venceu ontem" : "Vencido há " + Math.abs(dias) + " dias", dias: dias };
    if (dias === 0) return { tipo: "atencao", rotulo: "Vence hoje", dias: dias };
    if (dias <= 3) return { tipo: "atencao", rotulo: dias === 1 ? "Vence amanhã" : "Vence em " + dias + " dias", dias: dias };
    return { tipo: "ok", rotulo: "Vence em " + dias + " dias", dias: dias };
  }

  function formatarData(validade) {
    if (!validade) return "sem data";
    var p = validade.split("-");
    return p[2] + "/" + p[1] + "/" + p[0];
  }

  function rotuloLocal(id) {
    for (var i = 0; i < D.LOCAIS.length; i++) {
      if (D.LOCAIS[i].id === id) return D.LOCAIS[i].rotulo;
    }
    return id;
  }

  function escapar(texto) {
    return String(texto == null ? "" : texto)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function ordenados(itens) {
    return itens.slice().sort(function (a, b) {
      var da = diasAte(a.validade);
      var db = diasAte(b.validade);
      if (da === null) return 1;
      if (db === null) return -1;
      return da - db;
    });
  }

  /* ---------------- Renderização ---------------- */
  var el = {
    avisoExemplos: document.getElementById("aviso-exemplos"),
    resumoTotal: document.getElementById("resumo-total"),
    resumoVencidos: document.getElementById("resumo-vencidos"),
    resumoVencendo: document.getElementById("resumo-vencendo"),
    listaUsarHoje: document.getElementById("lista-usar-hoje"),
    usarHojeVazio: document.getElementById("usar-hoje-vazio"),
    listaEstoque: document.getElementById("lista-estoque"),
    estoqueVazio: document.getElementById("estoque-vazio"),
    listaCompras: document.getElementById("lista-compras"),
    comprasVazio: document.getElementById("compras-vazio"),
    busca: document.getElementById("campo-busca")
  };

  function htmlItem(item, comAcoes) {
    var s = statusDe(item);
    var meta = [rotuloLocal(item.local), item.categoria, item.quantidade, "validade " + formatarData(item.validade)]
      .filter(Boolean).join(" · ");
    var acoes = "";
    if (comAcoes) {
      acoes =
        '<div class="item-acoes">' +
          '<button type="button" class="btn btn-pequeno btn-usado" data-acao="usado" data-id="' + item.id + '">Usei / acabou</button>' +
          '<button type="button" class="btn btn-pequeno btn-remover" data-acao="remover-item" data-id="' + item.id + '">Remover</button>' +
        "</div>";
    }
    return (
      '<li class="item status-' + s.tipo + '">' +
        '<div class="item-topo">' +
          "<div>" +
            '<div class="item-nome">' + escapar(item.nome) + "</div>" +
            '<div class="item-meta">' + escapar(meta) + "</div>" +
          "</div>" +
          '<span class="selo selo-' + s.tipo + '">' + escapar(s.rotulo) + "</span>" +
        "</div>" + acoes +
      "</li>"
    );
  }

  function renderizar() {
    el.avisoExemplos.hidden = !estado.exemplos;

    var vencidos = 0;
    var vencendo = 0;
    estado.itens.forEach(function (item) {
      var s = statusDe(item);
      if (s.tipo === "vencido") vencidos++;
      else if (s.tipo === "atencao") vencendo++;
    });
    el.resumoTotal.textContent = estado.itens.length;
    el.resumoVencidos.textContent = vencidos;
    el.resumoVencendo.textContent = vencendo;

    /* Usar hoje: os 5 mais próximos do vencimento (vencidos primeiro,
       para você decidir o descarte antes de consumir qualquer coisa). */
    var usarHoje = ordenados(estado.itens).slice(0, 5);
    el.listaUsarHoje.innerHTML = usarHoje.map(function (item) { return htmlItem(item, false); }).join("");
    el.usarHojeVazio.hidden = usarHoje.length > 0;

    /* Estoque com filtro por local + busca */
    var termo = el.busca.value.trim().toLowerCase();
    var visiveis = ordenados(estado.itens).filter(function (item) {
      var passaFiltro = filtroAtual === "todos" || item.local === filtroAtual;
      var passaBusca = !termo || item.nome.toLowerCase().indexOf(termo) !== -1 ||
        (item.categoria || "").toLowerCase().indexOf(termo) !== -1;
      return passaFiltro && passaBusca;
    });
    el.listaEstoque.innerHTML = visiveis.map(function (item) { return htmlItem(item, true); }).join("");
    el.estoqueVazio.hidden = visiveis.length > 0;

    /* Lista de compras */
    el.listaCompras.innerHTML = estado.compras.map(function (compra) {
      var meta = [rotuloLocal(compra.local), compra.categoria, compra.quantidade,
        compra.validade ? "validade " + formatarData(compra.validade) : "validade a definir"]
        .filter(Boolean).join(" · ");
      return (
        '<li class="item status-ok">' +
          '<div class="item-topo"><div>' +
            '<div class="item-nome">' + escapar(compra.nome) + "</div>" +
            '<div class="item-meta">' + escapar(meta) + "</div>" +
          "</div></div>" +
          '<div class="item-acoes">' +
            '<button type="button" class="btn btn-pequeno btn-comprado" data-acao="comprado" data-id="' + compra.id + '">Comprado: mover para o estoque</button>' +
            '<button type="button" class="btn btn-pequeno btn-remover" data-acao="remover-compra" data-id="' + compra.id + '">Remover da lista</button>' +
          "</div>" +
        "</li>"
      );
    }).join("");
    el.comprasVazio.hidden = estado.compras.length > 0;
  }

  /* ---------------- Formulários ---------------- */
  function preencherCategorias(select) {
    select.innerHTML = D.CATEGORIAS.map(function (c) {
      return '<option value="' + escapar(c) + '">' + escapar(c) + "</option>";
    }).join("");
  }
  preencherCategorias(document.getElementById("campo-categoria"));
  preencherCategorias(document.getElementById("compra-categoria"));

  document.getElementById("form-item").addEventListener("submit", function (evento) {
    evento.preventDefault();
    var nome = document.getElementById("campo-nome").value.trim();
    var validade = document.getElementById("campo-validade").value;
    if (!nome || !validade) return;

    estado.itens.push({
      id: D.uid(),
      nome: nome,
      categoria: document.getElementById("campo-categoria").value,
      local: document.getElementById("campo-local").value,
      quantidade: document.getElementById("campo-quantidade").value.trim(),
      validade: validade
    });
    estado.exemplos = false;
    salvar();
    renderizar();

    evento.target.reset();
    document.getElementById("form-feedback").textContent = '"' + nome + '" entrou no estoque.';
    document.getElementById("campo-nome").focus();
  });

  document.getElementById("form-compra").addEventListener("submit", function (evento) {
    evento.preventDefault();
    var nome = document.getElementById("compra-nome").value.trim();
    if (!nome) return;

    estado.compras.push({
      id: D.uid(),
      nome: nome,
      quantidade: document.getElementById("compra-quantidade").value.trim(),
      categoria: document.getElementById("compra-categoria").value,
      local: document.getElementById("compra-local").value,
      validade: document.getElementById("compra-validade").value || ""
    });
    estado.exemplos = false;
    salvar();
    renderizar();
    evento.target.reset();
    document.getElementById("compra-nome").focus();
  });

  /* ---------------- Ações nas listas ---------------- */
  document.addEventListener("click", function (evento) {
    var botao = evento.target.closest("[data-acao]");
    if (!botao) return;
    var acao = botao.getAttribute("data-acao");
    var id = botao.getAttribute("data-id");

    if (acao === "usado" || acao === "remover-item") {
      estado.itens = estado.itens.filter(function (item) { return item.id !== id; });
    } else if (acao === "remover-compra") {
      estado.compras = estado.compras.filter(function (c) { return c.id !== id; });
    } else if (acao === "comprado") {
      var compra = null;
      estado.compras = estado.compras.filter(function (c) {
        if (c.id === id) { compra = c; return false; }
        return true;
      });
      if (compra) {
        estado.itens.push({
          id: D.uid(),
          nome: compra.nome,
          categoria: compra.categoria || "Outros",
          local: compra.local || "despensa",
          quantidade: compra.quantidade || "",
          /* Sem validade informada, sugere 7 dias para o item não ficar invisível nos alertas. */
          validade: compra.validade || D.dataRelativa(7)
        });
      }
    } else {
      return;
    }
    estado.exemplos = false;
    salvar();
    renderizar();
  });

  /* ---------------- Filtros, busca e reiniciar ---------------- */
  document.querySelectorAll(".filtro").forEach(function (botao) {
    botao.addEventListener("click", function () {
      document.querySelectorAll(".filtro").forEach(function (b) { b.classList.remove("ativo"); });
      botao.classList.add("ativo");
      filtroAtual = botao.getAttribute("data-filtro");
      renderizar();
    });
  });

  el.busca.addEventListener("input", renderizar);

  document.getElementById("btn-reiniciar").addEventListener("click", function () {
    var confirmar = window.confirm(
      "Reiniciar o app? Seu estoque e sua lista de compras serão apagados " +
      "e os exemplos fictícios voltarão. Essa ação não tem desfazer."
    );
    if (!confirmar) return;
    estado = D.estadoExemplo();
    filtroAtual = "todos";
    document.querySelectorAll(".filtro").forEach(function (b) {
      b.classList.toggle("ativo", b.getAttribute("data-filtro") === "todos");
    });
    el.busca.value = "";
    salvar();
    renderizar();
  });

  renderizar();
})();
