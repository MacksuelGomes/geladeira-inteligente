/* Geladeira Inteligente — dados iniciais e constantes
   Os itens abaixo são EXEMPLOS FICTÍCIOS, só para você ver como o app funciona.
   Apague, edite ou use o botão "Reiniciar com exemplos" quando quiser. */
(function () {
  "use strict";

  var STORAGE_KEY = "geladeira-inteligente-v1";

  var CATEGORIAS = [
    "Laticínios",
    "Carnes e frios",
    "Frutas",
    "Verduras e legumes",
    "Grãos e massas",
    "Enlatados e conservas",
    "Bebidas",
    "Congelados",
    "Molhos e temperos",
    "Outros"
  ];

  var LOCAIS = [
    { id: "geladeira", rotulo: "Geladeira" },
    { id: "despensa", rotulo: "Despensa" },
    { id: "freezer", rotulo: "Freezer" }
  ];

  function dataRelativa(dias) {
    var d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + dias);
    var mes = String(d.getMonth() + 1).padStart(2, "0");
    var dia = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + mes + "-" + dia;
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  /* Exemplos fictícios com validades relativas a hoje,
     para os alertas de "vencido" e "vence em até 3 dias" aparecerem na demonstração. */
  function estadoExemplo() {
    return {
      versao: 1,
      exemplos: true,
      itens: [
        { id: uid(), nome: "Leite integral (exemplo)", categoria: "Laticínios", local: "geladeira", quantidade: "1 caixa", validade: dataRelativa(-1) },
        { id: uid(), nome: "Peito de frango (exemplo)", categoria: "Carnes e frios", local: "geladeira", quantidade: "500 g", validade: dataRelativa(1) },
        { id: uid(), nome: "Iogurte natural (exemplo)", categoria: "Laticínios", local: "geladeira", quantidade: "4 potes", validade: dataRelativa(3) },
        { id: uid(), nome: "Tomate (exemplo)", categoria: "Verduras e legumes", local: "geladeira", quantidade: "6 un.", validade: dataRelativa(5) },
        { id: uid(), nome: "Arroz branco (exemplo)", categoria: "Grãos e massas", local: "despensa", quantidade: "1 pacote", validade: dataRelativa(90) },
        { id: uid(), nome: "Feijão carioca (exemplo)", categoria: "Grãos e massas", local: "despensa", quantidade: "1 kg", validade: dataRelativa(60) },
        { id: uid(), nome: "Carne moída (exemplo)", categoria: "Carnes e frios", local: "freezer", quantidade: "1 kg", validade: dataRelativa(30) },
        { id: uid(), nome: "Polpa de maracujá (exemplo)", categoria: "Congelados", local: "freezer", quantidade: "3 pacotes", validade: dataRelativa(45) }
      ],
      compras: [
        { id: uid(), nome: "Ovos (exemplo)", quantidade: "1 dúzia", categoria: "Outros", local: "geladeira", validade: dataRelativa(14) },
        { id: uid(), nome: "Café em pó (exemplo)", quantidade: "1 pacote", categoria: "Outros", local: "despensa", validade: dataRelativa(60) }
      ]
    };
  }

  window.GeladeiraData = {
    STORAGE_KEY: STORAGE_KEY,
    CATEGORIAS: CATEGORIAS,
    LOCAIS: LOCAIS,
    dataRelativa: dataRelativa,
    uid: uid,
    estadoExemplo: estadoExemplo
  };
})();
