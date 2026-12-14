/* Geladeira Inteligente v2 — app-guia.
   Inventário + validade, cardápio semanal, receitas pelo ingrediente,
   lista por corredor, congelamento, sobras e economia estimada.
   Tudo no localStorage deste aparelho. Migra dados da v1 sem perda. */
(function () {
  "use strict";
  var D = window.GeladeiraData;
  var estado = carregar();
  var filtroAtual = "todos";
  var DIAS = ["segunda-feira","terça-feira","quarta-feira","quinta-feira","sexta-feira","sábado","domingo"];
  var DESAFIO = [
    "Dia 1 — Inventário da geladeira: cadastre todos os perecíveis com validade.",
    "Dia 2 — Despensa e freezer: cadastre o resto e etiquete o que está aberto.",
    "Dia 3 — Cozinhe só com o “Usar hoje”: nenhuma compra hoje.",
    "Dia 4 — Gere o cardápio da semana e envie as faltas para a lista.",
    "Dia 5 — Congele o que não vai usar em 3 dias (porcione e etiquete).",
    "Dia 6 — Transforme uma sobra em outra refeição.",
    "Dia 7 — Revisão de 15 min: descarte vencidos, confira a economia e monte a próxima lista."
  ];

  function carregar() {
    try {
      var bruto = localStorage.getItem(D.STORAGE_KEY);
      if (bruto) { var p = JSON.parse(bruto); if (p && Array.isArray(p.itens)) return normalizar(p); }
      var v1 = localStorage.getItem(D.STORAGE_KEY_V1);
      if (v1) {
        var antigo = JSON.parse(v1);
        if (antigo && Array.isArray(antigo.itens)) {
          var migrado = normalizar({
            versao: 2, exemplos: !!antigo.exemplos, pessoas: 3,
            itens: antigo.itens.map(function (i) {
              var m = String(i.quantidade || "").match(/^([\d.,]+)\s*(.*)$/);
              return { id: i.id || D.uid(), nome: i.nome, categoria: i.categoria || "Outros",
                local: i.local || "despensa", qtd: m ? parseFloat(m[1].replace(",", ".")) : "",
                unidade: m && m[2] ? m[2] : "un.", validade: i.validade || "", preco: "" };
            }),
            compras: (antigo.compras || []).map(function (c) {
              return { id: c.id || D.uid(), nome: c.nome, categoria: c.categoria || "Outros",
                local: c.local || "despensa", qtd: 1, unidade: "un.", precoEst: "", validade: c.validade || "" };
            })
          });
          salvar(migrado); return migrado;
        }
      }
    } catch (e) {}
    var inicial = D.estadoExemplo(); salvar(inicial); return inicial;
  }
  function normalizar(e) {
    e.versao = 2; e.pessoas = e.pessoas || 3;
    e.itens = e.itens || []; e.compras = e.compras || [];
    e.cardapio = e.cardapio || {}; e.sobras = e.sobras || [];
    e.historico = e.historico || []; e.desafio = e.desafio || {};
    return e;
  }
  function salvar(e) { try { localStorage.setItem(D.STORAGE_KEY, JSON.stringify(e || estado)); } catch (err) {} }

  /* ---------- utilidades ---------- */
  function diasAte(v) {
    if (!v) return null;
    var hoje = new Date(); hoje.setHours(12,0,0,0);
    var p = v.split("-");
    return Math.round((new Date(+p[0], +p[1]-1, +p[2], 12) - hoje) / 86400000);
  }
  function statusDe(item) {
    var d = diasAte(item.validade);
    if (d === null) return { tipo:"ok", rotulo:"Sem validade", dias:null };
    if (d < 0) return { tipo:"vencido", rotulo: d===-1 ? "Venceu ontem" : "Vencido há "+Math.abs(d)+" dias", dias:d };
    if (d === 0) return { tipo:"atencao", rotulo:"Vence hoje", dias:d };
    if (d <= 3) return { tipo:"atencao", rotulo: d===1 ? "Vence amanhã" : "Vence em "+d+" dias", dias:d };
    return { tipo:"ok", rotulo:"Vence em "+d+" dias", dias:d };
  }
  function fmtData(v){ if(!v) return "sem data"; var p=v.split("-"); return p[2]+"/"+p[1]+"/"+p[0]; }
  function fmtR$(n){ return "R$ " + Number(n||0).toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2}); }
  function esc(t){ return String(t==null?"":t).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;"); }
  function norm(t){ return String(t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,""); }
  function rotuloLocal(id){ for(var i=0;i<D.LOCAIS.length;i++) if(D.LOCAIS[i].id===id) return D.LOCAIS[i].rotulo; return id; }
  function ordenados(itens){ return itens.slice().sort(function(a,b){
    var da=diasAte(a.validade), db=diasAte(b.validade);
    if(da===null) return 1; if(db===null) return -1; return da-db; }); }
  function $(id){ return document.getElementById(id); }

  /* ---------- receitas: casamento com estoque ---------- */
  function itemPara(chave) {
    var c = norm(chave);
    var achados = estado.itens.filter(function(i){ return norm(i.nome).indexOf(c) >= 0 && diasAte(i.validade) !== null && diasAte(i.validade) >= 0; });
    return achados.length ? ordenados(achados)[0] : null;
  }
  function analisarReceita(r) {
    var tem = [], falta = [], urgentes = 0, custo = 0, custoConhecido = 0;
    r.ingredientes.forEach(function(ing){
      var item = itemPara(ing.chave);
      if (item) {
        tem.push({ing:ing, item:item});
        var d = diasAte(item.validade);
        if (d !== null && d <= 3) urgentes++;
        /* custo proporcional quando há preço e quantidade comparável */
        if (item.preco && item.qtd) {
          var fator = (norm(item.unidade) === norm(ing.un) || (item.unidade==="kg"&&ing.un==="g") || (item.unidade==="L"&&ing.un==="ml"))
            ? (item.unidade==="kg"||item.unidade==="L" ? ing.qtd/(item.qtd*1000) : ing.qtd/item.qtd) : null;
          if (fator !== null && fator > 0 && fator <= 2) { custo += item.preco * Math.min(fator,1); custoConhecido++; }
        }
      } else falta.push(ing);
    });
    var opcionaisTem = (r.opcionais||[]).filter(function(o){ return !!itemPara(o); });
    var total = r.ingredientes.length;
    var score = (tem.length/total)*100 + urgentes*18 + opcionaisTem.length*4;
    var custoTotal = custoConhecido >= Math.ceil(total/2) ? custo : r.custoRef;
    var fatorPorcoes = estado.pessoas / r.porcoes;
    return { receita:r, tem:tem, falta:falta, urgentes:urgentes, opcionaisTem:opcionaisTem,
      pct: Math.round(tem.length/total*100), score:score,
      custo: custoTotal*fatorPorcoes, custoPorPessoa: custoTotal*fatorPorcoes/estado.pessoas,
      custoEstimado: custoConhecido < Math.ceil(total/2) };
  }
  function receitasOrdenadas(){
    return D.RECEITAS.map(analisarReceita).sort(function(a,b){ return b.score-a.score; });
  }
  function qtdEscalada(ing, r){
    var q = ing.qtd * estado.pessoas / r.porcoes;
    q = q >= 10 ? Math.round(q) : Math.round(q*10)/10;
    return String(q).replace(".",",") + " " + ing.un;
  }

  /* ---------- render: hoje ---------- */
  function htmlItem(item, comAcoes){
    var s = statusDe(item);
    var meta = [rotuloLocal(item.local), item.categoria,
      item.qtd ? item.qtd+" "+(item.unidade||"") : "",
      item.preco ? fmtR$(item.preco) : "",
      item.congeladoEm ? "congelado em "+fmtData(item.congeladoEm) : "",
      "validade "+fmtData(item.validade)].filter(Boolean).join(" · ");
    var acoes = "";
    if (comAcoes) {
      acoes = '<div class="item-acoes">'
        + '<button type="button" class="btn btn-pequeno btn-usado" data-acao="usado" data-id="'+item.id+'">Usei / acabou</button>'
        + (item.local!=="freezer" ? '<button type="button" class="btn btn-pequeno btn-neutro" data-acao="congelar" data-id="'+item.id+'">Congelar</button>' : '<button type="button" class="btn btn-pequeno btn-neutro" data-acao="descongelar" data-id="'+item.id+'">Descongelar</button>')
        + '<button type="button" class="btn btn-pequeno btn-remover" data-acao="descartar" data-id="'+item.id+'">Descartar</button>'
        + '<button type="button" class="btn btn-pequeno btn-remover" data-acao="remover-item" data-id="'+item.id+'">Remover</button></div>';
    }
    return '<li class="item status-'+s.tipo+'"><div class="item-topo"><div>'
      + '<div class="item-nome">'+esc(item.nome)+'</div><div class="item-meta">'+esc(meta)+'</div></div>'
      + '<span class="selo selo-'+s.tipo+'">'+esc(s.rotulo)+'</span></div>'+acoes+'</li>';
  }

  function renderHoje(){
    $("aviso-exemplos").hidden = !estado.exemplos;
    var vencidos=0, vencendo=0, valor=0;
    estado.itens.forEach(function(i){ var s=statusDe(i);
      if(s.tipo==="vencido") vencidos++; else if(s.tipo==="atencao") vencendo++;
      valor += Number(i.preco)||0; });
    $("resumo-total").textContent = estado.itens.length;
    $("resumo-vencidos").textContent = vencidos;
    $("resumo-vencendo").textContent = vencendo;
    $("resumo-valor").textContent = fmtR$(valor);
    $("plano-pessoas").textContent = estado.pessoas + (estado.pessoas===1?" pessoa":" pessoas");
    $("campo-pessoas").value = estado.pessoas;

    var usar = ordenados(estado.itens).slice(0,6);
    $("lista-usar-hoje").innerHTML = usar.map(function(i){return htmlItem(i,false);}).join("");
    $("usar-hoje-vazio").hidden = usar.length>0;

    var top = receitasOrdenadas().filter(function(a){return a.tem.length>0;}).slice(0,2);
    $("plano-hoje").innerHTML = top.length ? top.map(function(a,i){
      return '<div class="refeicao"><div><span class="rotulo">'+(i===0?"Almoço sugerido":"Jantar sugerido")+'</span><br><strong>'+esc(a.receita.nome)+'</strong>'
        + '<div class="item-meta">'+a.receita.tempo+' min · '+a.pct+'% dos ingredientes em casa'
        + (a.urgentes?' · usa '+a.urgentes+' item(ns) vencendo':'')
        + ' · '+fmtR$(a.custo)+' no total · '+fmtR$(a.custoPorPessoa)+' por pessoa'+(a.custoEstimado?" (estimado)":"")+'</div></div>'
        + '<button type="button" class="btn btn-pequeno btn-neutro" data-ver-receita="'+a.receita.id+'">Ver receita</button></div>';
    }).join("") : '<p class="vazio">Cadastre itens no estoque para o plano aparecer.</p>';

    var salvo=0, perda=0;
    estado.historico.forEach(function(h){ if(h.tipo==="salvo") salvo+=h.valor; else perda+=h.valor; });
    $("economia-resumo").innerHTML =
      '<div class="eco-grid"><div class="eco-card salvo"><b>'+fmtR$(salvo)+'</b>desperdício evitado (estimado)</div>'
      + '<div class="eco-card perda"><b>'+fmtR$(perda)+'</b>descartado (estimado)</div></div>'
      + '<p class="dica">Saldo estimado: <strong>'+fmtR$(salvo-perda)+'</strong>. Baseado nos preços cadastrados; item sem preço conta R$ 0.</p>';
    $("historico-lista").innerHTML = estado.historico.slice(-6).reverse().map(function(h){
      return '<li class="item '+(h.tipo==="salvo"?"status-ok":"status-vencido")+'"><div class="item-topo"><div>'
        + '<div class="item-nome">'+esc(h.nome)+'</div><div class="item-meta">'
        + (h.tipo==="salvo"?"Usado antes de vencer":"Descartado")+' · '+fmtData(h.data)+'</div></div>'
        + '<span class="selo '+(h.tipo==="salvo"?"":"selo-vencido")+'">'+fmtR$(h.valor)+'</span></div></li>';
    }).join("");
  }

  /* ---------- render: estoque ---------- */
  function renderEstoque(){
    var termo = norm($("campo-busca").value.trim());
    var visiveis = ordenados(estado.itens).filter(function(i){
      return (filtroAtual==="todos"||i.local===filtroAtual)
        && (!termo || norm(i.nome).indexOf(termo)>=0 || norm(i.categoria).indexOf(termo)>=0);
    });
    $("lista-estoque").innerHTML = visiveis.map(function(i){return htmlItem(i,true);}).join("");
    $("estoque-vazio").hidden = visiveis.length>0;
  }

  /* ---------- render: receitas ---------- */
  function htmlReceita(a){
    var r=a.receita;
    var chips = a.tem.map(function(t){
      var d=diasAte(t.item.validade);
      return '<span class="chip'+(d!==null&&d<=3?" urgente":"")+'">'+esc(t.ing.rotulo)+' · '+qtdEscalada(t.ing,r)+(d!==null&&d<=3?" (vence logo)":"")+'</span>';
    }).join("") + a.falta.map(function(ing){
      return '<span class="chip falta">falta: '+esc(ing.rotulo)+' · '+qtdEscalada(ing,r)+'</span>';
    }).join("");
    return '<article class="receita" id="receita-'+r.id+'"><h3>'+esc(r.nome)+'</h3>'
      + '<div class="meta">'+r.tempo+' min · porções ajustadas para '+estado.pessoas+' pessoa(s) · '
      + fmtR$(a.custo)+' a refeição · <strong>'+fmtR$(a.custoPorPessoa)+' por pessoa</strong>'+(a.custoEstimado?" (custo de referência estimado)":" (pelos seus preços)")+'</div>'
      + '<div class="barra"><i style="width:'+a.pct+'%"></i></div>'
      + '<div class="meta">'+a.pct+'% dos ingredientes em casa'+(a.urgentes?' · aproveita '+a.urgentes+' item(ns) vencendo em até 3 dias':'')
      + (a.opcionaisTem.length?' · opcionais que você tem: '+esc(a.opcionaisTem.join(", ")):'')+'</div>'
      + '<div class="chips">'+chips+'</div>'
      + '<details><summary>Passo a passo</summary><ol class="passos">'+r.passos.map(function(p){return "<li>"+esc(p)+"</li>";}).join("")+'</ol></details>'
      + (a.falta.length?'<div class="item-acoes"><button type="button" class="btn btn-pequeno btn-neutro" data-acao="faltas-receita" data-id="'+r.id+'">Enviar o que falta para Compras</button></div>':"")
      + '</article>';
  }
  function renderReceitas(){
    var termo = norm($("receita-busca").value.trim());
    var lista = receitasOrdenadas().filter(function(a){
      if(!termo) return true;
      return norm(a.receita.nome).indexOf(termo)>=0
        || a.receita.ingredientes.some(function(i){return norm(i.chave).indexOf(termo)>=0||norm(i.rotulo).indexOf(termo)>=0;})
        || (a.receita.opcionais||[]).some(function(o){return norm(o).indexOf(termo)>=0;});
    });
    $("receitas-lista").innerHTML = lista.length ? lista.map(htmlReceita).join("")
      : '<p class="vazio">Nenhuma receita com esse ingrediente. Tente outro termo.</p>';
  }

  /* ---------- cardápio ---------- */
  function gerarCardapio(){
    var ranking = receitasOrdenadas().filter(function(a){return a.tem.length>0;});
    if(!ranking.length) return false;
    var usados={}, cardapio={}, idx=0;
    DIAS.forEach(function(dia){
      cardapio[dia]={};
      ["almoco","jantar"].forEach(function(ref){
        var escolhido=null, tentativas=0;
        while(tentativas<ranking.length){
          var cand=ranking[idx%ranking.length]; idx++; tentativas++;
          if(!usados[cand.receita.id]){ escolhido=cand; break; }
          if(!escolhido) escolhido=cand;
        }
        usados[escolhido.receita.id]=true;
        cardapio[dia][ref]=escolhido.receita.id;
      });
    });
    estado.cardapio=cardapio; return true;
  }
  function receitaPorId(id){ for(var i=0;i<D.RECEITAS.length;i++) if(D.RECEITAS[i].id===id) return D.RECEITAS[i]; return null; }
  function renderCardapio(){
    var tem = DIAS.some(function(d){ return estado.cardapio[d]; });
    if(!tem){ $("cardapio-lista").innerHTML='<p class="vazio">Toque em “Gerar cardápio da semana” para montar a partir do seu estoque.</p>'; }
    else {
      $("cardapio-lista").innerHTML = DIAS.map(function(dia){
        var c=estado.cardapio[dia]||{};
        function linha(ref,rotulo){
          var r=receitaPorId(c[ref]); if(!r) return "";
          var a=analisarReceita(r);
          return '<div class="refeicao"><div><span class="rotulo">'+rotulo+'</span><br><strong>'+esc(r.nome)+'</strong>'
            +'<div class="item-meta">'+r.tempo+' min · '+a.pct+'% em casa · '+fmtR$(a.custoPorPessoa)+' por pessoa'
            +(a.falta.length?' · falta: '+esc(a.falta.map(function(f){return f.rotulo;}).join(", ")):'')+'</div></div>'
            +'<button type="button" class="btn btn-pequeno btn-neutro" data-acao="trocar-refeicao" data-dia="'+dia+'" data-ref="'+ref+'">Trocar</button></div>';
        }
        return '<div class="dia"><h3>'+dia+'</h3>'+linha("almoco","Almoço")+linha("jantar","Jantar")+'</div>';
      }).join("");
    }
    /* sobras registradas */
    $("sobras-lista").innerHTML = estado.sobras.map(function(s){
      var ideias = ideiasSobra(s.nome);
      return '<div class="dia"><div class="refeicao"><div><strong>'+esc(s.nome)+'</strong><div class="item-meta">registrado em '+fmtData(s.data)+'</div></div>'
        +'<button type="button" class="btn btn-pequeno btn-remover" data-acao="remover-sobra" data-id="'+s.id+'">Já usei</button></div>'
        +'<div class="chips">'+ideias.map(function(i){return '<span class="chip">'+esc(i)+'</span>';}).join("")+'</div></div>';
    }).join("");
    $("sobras-tabela").innerHTML = '<table class="tabela"><tr><th>Sobra</th><th>Transforme em</th></tr>'
      + D.SOBRAS.map(function(s){return "<tr><td><strong>"+esc(s.sobra)+"</strong></td><td>"+esc(s.ideias.join(" · "))+"</td></tr>";}).join("") + "</table>";
  }
  function ideiasSobra(nome){
    var n=norm(nome);
    for(var i=0;i<D.SOBRAS.length;i++){
      var chave=norm(D.SOBRAS[i].sobra).split(" ")[0];
      if(n.indexOf(chave)>=0 || norm(D.SOBRAS[i].sobra).indexOf(n.split(" ")[0])>=0) return D.SOBRAS[i].ideias;
    }
    return ["Omelete de geladeira","Torta de liquidificador","Sopa limpa-geladeira","Congelar em porção etiquetada"];
  }

  /* ---------- compras ---------- */
  function adicionarCompra(nome,categoria,local,qtd,unidade,precoEst,validade){
    var existe = estado.compras.some(function(c){ return norm(c.nome)===norm(nome); });
    if(existe) return false;
    estado.compras.push({id:D.uid(),nome:nome,categoria:categoria||"Outros",local:local||"despensa",
      qtd:qtd||1,unidade:unidade||"un.",precoEst:precoEst||"",validade:validade||""});
    return true;
  }
  function faltasParaCompras(receitas){
    var n=0;
    receitas.forEach(function(r){ analisarReceita(r).falta.forEach(function(ing){
      if(adicionarCompra(ing.rotulo,"Outros","despensa",Math.round(ing.qtd*estado.pessoas/r.porcoes*10)/10,ing.un,"","")) n++;
    });});
    return n;
  }
  function renderCompras(){
    var total=0; estado.compras.forEach(function(c){ total+=Number(c.precoEst)||0; });
    $("compras-resumo").innerHTML = estado.compras.length
      ? '<div class="total-compras"><span>'+estado.compras.length+' item(ns) na lista</span><span>Total estimado: '+fmtR$(total)+'</span></div>' : "";
    $("compras-vazio").hidden = estado.compras.length>0;
    $("lista-compras").innerHTML = D.CORREDORES.map(function(cor){
      var itens = estado.compras.filter(function(c){ return D.corredorDe(c.categoria).id===cor.id; });
      if(!itens.length) return "";
      return '<h3 class="corredor">'+esc(cor.rotulo)+'</h3><ul class="lista">'
        + itens.map(function(c){
          var meta=[c.categoria, c.qtd?c.qtd+" "+(c.unidade||""):"", c.precoEst?fmtR$(c.precoEst):"", "vai para "+rotuloLocal(c.local)].filter(Boolean).join(" · ");
          return '<li class="item status-ok"><div class="item-topo"><div><div class="item-nome">'+esc(c.nome)+'</div>'
            +'<div class="item-meta">'+esc(meta)+'</div></div></div>'
            +'<div class="item-acoes"><button type="button" class="btn btn-pequeno btn-comprado" data-acao="comprado" data-id="'+c.id+'">Comprado: mover para o estoque</button>'
            +'<button type="button" class="btn btn-pequeno btn-remover" data-acao="remover-compra" data-id="'+c.id+'">Remover</button></div></li>';
        }).join("") + "</ul>";
    }).join("");
  }

  /* ---------- guia ---------- */
  function renderGuia(){
    $("congelamento-tabela").innerHTML = '<table class="tabela"><tr><th>Alimento</th><th>Referência</th><th>Como fazer</th></tr>'
      + D.CONGELAMENTO.map(function(c){
          var ref = c.dias>=180?"até ~6 meses":c.dias>=120?"até ~4 meses":c.dias>=90?"até ~3 meses":c.dias>=60?"até ~2 meses":"até ~1 mês";
          return "<tr><td><strong>"+esc(c.item)+"</strong></td><td>"+ref+"</td><td>"+esc(c.dica)+"</td></tr>";
        }).join("") + "</table>";
    $("desafio-lista").innerHTML = DESAFIO.map(function(d,i){
      var feito=!!estado.desafio[i];
      return '<li><label class="'+(feito?"feito":"")+'"><input type="checkbox" data-desafio="'+i+'"'+(feito?" checked":"")+'><span>'+esc(d)+'</span></label></li>';
    }).join("");
  }

  function renderTudo(){ renderHoje(); renderEstoque(); renderCardapio(); renderReceitas(); renderCompras(); renderGuia(); }

  /* ---------- formulários ---------- */
  function preencher(select, opcoes){
    select.innerHTML = opcoes.map(function(o){return '<option value="'+esc(o)+'">'+esc(o)+"</option>";}).join("");
  }
  preencher($("campo-categoria"), D.CATEGORIAS);
  preencher($("compra-categoria"), D.CATEGORIAS);
  preencher($("campo-unidade"), D.UNIDADES);
  preencher($("compra-unidade"), D.UNIDADES);

  $("form-item").addEventListener("submit", function(ev){
    ev.preventDefault();
    var nome=$("campo-nome").value.trim(), validade=$("campo-validade").value;
    if(!nome||!validade) return;
    estado.itens.push({id:D.uid(),nome:nome,categoria:$("campo-categoria").value,local:$("campo-local").value,
      qtd:$("campo-qtd").value?Number($("campo-qtd").value):"",unidade:$("campo-unidade").value,
      preco:$("campo-preco").value?Number($("campo-preco").value):"",validade:validade});
    estado.exemplos=false; salvar(); renderTudo();
    ev.target.reset(); preencher($("campo-categoria"),D.CATEGORIAS); preencher($("campo-unidade"),D.UNIDADES);
    $("form-feedback").textContent='"'+nome+'" entrou no estoque.';
    $("campo-nome").focus();
  });
  $("form-compra").addEventListener("submit", function(ev){
    ev.preventDefault();
    var nome=$("compra-nome").value.trim(); if(!nome) return;
    adicionarCompra(nome,$("compra-categoria").value,$("compra-local").value,
      $("compra-qtd").value?Number($("compra-qtd").value):1,$("compra-unidade").value,
      $("compra-preco").value?Number($("compra-preco").value):"",$("compra-validade").value);
    estado.exemplos=false; salvar(); renderTudo();
    ev.target.reset(); preencher($("compra-categoria"),D.CATEGORIAS); preencher($("compra-unidade"),D.UNIDADES);
    $("compra-nome").focus();
  });
  $("form-pessoas").addEventListener("submit", function(ev){
    ev.preventDefault();
    var n=parseInt($("campo-pessoas").value,10);
    if(n>=1&&n<=20){ estado.pessoas=n; salvar(); renderTudo(); }
  });
  $("form-sobra").addEventListener("submit", function(ev){
    ev.preventDefault();
    var nome=$("sobra-nome").value.trim(); if(!nome) return;
    estado.sobras.push({id:D.uid(),nome:nome,data:D.dataRelativa(0)});
    salvar(); renderTudo(); ev.target.reset();
  });
  $("btn-gerar-cardapio").addEventListener("click", function(){
    $("cardapio-feedback").textContent = gerarCardapio()
      ? "Cardápio gerado a partir do seu estoque, priorizando o que vence primeiro."
      : "Cadastre itens no estoque antes de gerar o cardápio.";
    salvar(); renderTudo();
  });
  $("btn-faltas-cardapio").addEventListener("click", function(){
    var receitas=[];
    DIAS.forEach(function(d){ var c=estado.cardapio[d]||{};
      ["almoco","jantar"].forEach(function(ref){ var r=receitaPorId(c[ref]); if(r) receitas.push(r); }); });
    var n=faltasParaCompras(receitas);
    $("cardapio-feedback").textContent = n ? n+" item(ns) que faltam foram para a lista de compras (aba Compras)."
      : "Nada falta para o cardápio — ou os itens já estavam na lista.";
    salvar(); renderTudo();
  });
  $("campo-busca").addEventListener("input", renderEstoque);
  $("receita-busca").addEventListener("input", renderReceitas);

  document.querySelectorAll(".filtro").forEach(function(b){
    b.addEventListener("click", function(){
      document.querySelectorAll(".filtro").forEach(function(x){x.classList.remove("ativo");});
      b.classList.add("ativo"); filtroAtual=b.getAttribute("data-filtro"); renderEstoque();
    });
  });
  document.querySelectorAll(".aba").forEach(function(b){
    b.addEventListener("click", function(){ ativarAba(b.getAttribute("data-aba")); });
  });
  function ativarAba(nome){
    document.querySelectorAll(".aba").forEach(function(x){x.classList.toggle("ativa",x.getAttribute("data-aba")===nome);});
    document.querySelectorAll("[data-painel]").forEach(function(p){ p.hidden = p.getAttribute("data-painel")!==nome; });
    window.scrollTo(0,0);
  }

  /* ---------- ações ---------- */
  document.addEventListener("click", function(ev){
    var ver = ev.target.closest("[data-ver-receita]");
    if(ver){ ativarAba("receitas");
      var alvo=$("receita-"+ver.getAttribute("data-ver-receita"));
      if(alvo) alvo.scrollIntoView({behavior:"smooth",block:"start"});
      return; }
    var botao = ev.target.closest("[data-acao]"); if(!botao) return;
    var acao=botao.getAttribute("data-acao"), id=botao.getAttribute("data-id");

    if(acao==="usado"||acao==="descartar"||acao==="remover-item"){
      var item=null;
      estado.itens=estado.itens.filter(function(i){ if(i.id===id){item=i;return false;} return true; });
      if(item && acao!=="remover-item"){
        var d=diasAte(item.validade);
        if(acao==="descartar" || (d!==null&&d<=3)){
          estado.historico.push({tipo:acao==="descartar"?"perda":"salvo",nome:item.nome,
            valor:Number(item.preco)||0,data:D.dataRelativa(0)});
        }
      }
    } else if(acao==="congelar"||acao==="descongelar"){
      estado.itens.forEach(function(i){ if(i.id!==id) return;
        if(acao==="congelar"){
          i.local="freezer"; i.congeladoEm=D.dataRelativa(0);
          /* nova referência: 90 dias a partir do congelamento (ajuste pela tabela do Guia) */
          var nova=D.dataRelativa(90);
          if(!i.validade || diasAte(i.validade)<90) i.validade=nova;
        } else {
          i.local="geladeira"; delete i.congeladoEm;
          i.validade=D.dataRelativa(2); /* descongelado: usar em até 2 dias */
        }
      });
    } else if(acao==="remover-compra"){
      estado.compras=estado.compras.filter(function(c){return c.id!==id;});
    } else if(acao==="comprado"){
      var compra=null;
      estado.compras=estado.compras.filter(function(c){ if(c.id===id){compra=c;return false;} return true; });
      if(compra) estado.itens.push({id:D.uid(),nome:compra.nome,categoria:compra.categoria||"Outros",
        local:compra.local||"despensa",qtd:compra.qtd||"",unidade:compra.unidade||"un.",
        preco:compra.precoEst||"",validade:compra.validade||D.dataRelativa(7)});
    } else if(acao==="faltas-receita"){
      var r=receitaPorId(id); if(r) faltasParaCompras([r]);
    } else if(acao==="remover-sobra"){
      estado.sobras=estado.sobras.filter(function(s){return s.id!==id;});
    } else if(acao==="trocar-refeicao"){
      var dia=botao.getAttribute("data-dia"), ref=botao.getAttribute("data-ref");
      var atual=estado.cardapio[dia]&&estado.cardapio[dia][ref];
      var ranking=receitasOrdenadas().filter(function(a){return a.tem.length>0;});
      if(ranking.length){
        var pos=0; ranking.forEach(function(a,i){ if(a.receita.id===atual) pos=i; });
        estado.cardapio[dia][ref]=ranking[(pos+1)%ranking.length].receita.id;
      }
    } else return;
    estado.exemplos=false; salvar(); renderTudo();
  });
  document.addEventListener("change", function(ev){
    var cx=ev.target.closest("[data-desafio]"); if(!cx) return;
    estado.desafio[cx.getAttribute("data-desafio")]=cx.checked;
    salvar(); renderGuia();
  });
  $("btn-reiniciar").addEventListener("click", function(){
    if(!window.confirm("Reiniciar o app? Estoque, compras, cardápio e histórico serão apagados e os exemplos fictícios voltarão. Essa ação não tem desfazer.")) return;
    estado=D.estadoExemplo(); filtroAtual="todos"; salvar(); renderTudo(); ativarAba("hoje");
  });

  renderTudo();
})();
