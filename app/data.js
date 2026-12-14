/* Geladeira Inteligente v2 — dados, receitas e constantes.
   Exemplos fictícios rotulados; apague e cadastre os seus. */
(function () {
  "use strict";
  var STORAGE_KEY = "geladeira-inteligente-v2";
  var STORAGE_KEY_V1 = "geladeira-inteligente-v1";

  var CATEGORIAS = ["Laticínios","Carnes e frios","Frutas","Verduras e legumes","Grãos e massas","Enlatados e conservas","Bebidas","Congelados","Molhos e temperos","Padaria","Outros"];
  var LOCAIS = [{id:"geladeira",rotulo:"Geladeira"},{id:"despensa",rotulo:"Despensa"},{id:"freezer",rotulo:"Freezer"}];
  var UNIDADES = ["un.","g","kg","ml","L","pacote","caixa","pote","dúzia","fatia"];

  /* Corredor do mercado por categoria — a lista de compras sai agrupada
     na ordem em que você anda pelo mercado. */
  var CORREDORES = [
    {id:"hortifruti", rotulo:"1 · Hortifruti", categorias:["Frutas","Verduras e legumes"]},
    {id:"acougue", rotulo:"2 · Açougue e frios", categorias:["Carnes e frios"]},
    {id:"laticinios", rotulo:"3 · Laticínios e padaria", categorias:["Laticínios","Padaria"]},
    {id:"mercearia", rotulo:"4 · Mercearia seca", categorias:["Grãos e massas","Enlatados e conservas","Molhos e temperos"]},
    {id:"bebidas", rotulo:"5 · Bebidas", categorias:["Bebidas"]},
    {id:"congelados", rotulo:"6 · Congelados", categorias:["Congelados"]},
    {id:"outros", rotulo:"7 · Outros", categorias:["Outros"]}
  ];
  function corredorDe(categoria){
    for (var i=0;i<CORREDORES.length;i++) if (CORREDORES[i].categorias.indexOf(categoria)>=0) return CORREDORES[i];
    return CORREDORES[CORREDORES.length-1];
  }

  /* Tempos gerais de congelamento (orientação de organização, não médica).
     Sempre siga o rótulo do fabricante; na dúvida, descarte. */
  var CONGELAMENTO = [
    {item:"Carne bovina crua (peças/bifes)", dias:180, dica:"Porcione antes de congelar; etiquete com data."},
    {item:"Frango cru (pedaços)", dias:180, dica:"Separe por refeição para não descongelar tudo."},
    {item:"Carne moída crua", dias:90, dica:"Achate em saco fino: congela e descongela rápido."},
    {item:"Peixe cru", dias:90, dica:"Seque bem antes de embalar, sem ar."},
    {item:"Pratos prontos cozidos (feijoada, molhos, sopas)", dias:90, dica:"Esfrie rápido, pote com espaço para expandir."},
    {item:"Arroz e feijão cozidos", dias:60, dica:"Porções individuais viram marmita em minutos."},
    {item:"Pão de forma / pão francês", dias:60, dica:"Fatie antes; vai direto do freezer para a torradeira."},
    {item:"Queijo ralado / mussarela fatiada", dias:60, dica:"Ótimo para pizza e gratinado; textura muda para consumo puro."},
    {item:"Legumes branqueados (cenoura, vagem, brócolis)", dias:180, dica:"Branqueie 2–3 min, esfrie em água gelada e seque."},
    {item:"Frutas para suco/vitamina (banana, morango, manga)", dias:120, dica:"Descasque, corte e congele em camada única."},
    {item:"Ervas frescas (salsinha, coentro, cebolinha)", dias:90, dica:"Pique e congele em forminha de gelo com um fio de água/azeite."},
    {item:"Leite", dias:30, dica:"Deixe espaço no recipiente; textura pode mudar ao descongelar."}
  ];

  /* Receitas-base: ingredientes por palavra-chave (casa com o nome do item),
     quantidades para a porção-base, custo estimado de referência por receita
     quando você não cadastra preços. São ideias de reaproveitamento, não
     orientação nutricional. */
  var RECEITAS = [
    {id:"omelete", nome:"Omelete de geladeira", tempo:15, porcoes:2, custoRef:8,
     ingredientes:[{chave:"ovo",rotulo:"Ovos",qtd:4,un:"un."},{chave:"queijo",rotulo:"Queijo",qtd:50,un:"g"},{chave:"tomate",rotulo:"Tomate",qtd:1,un:"un."}],
     opcionais:["presunto","cebola","cenoura","abobrinha","frango"],
     passos:["Bata os ovos com sal.","Refogue o que estiver vencendo (tomate, cebola, sobras picadas).","Despeje os ovos, abaixe o fogo e cubra com queijo.","Dobre ao meio e sirva."]},
    {id:"arroz-carreteiro", nome:"Arroz de sobras (tipo carreteiro)", tempo:30, porcoes:4, custoRef:14,
     ingredientes:[{chave:"arroz",rotulo:"Arroz cozido ou cru",qtd:2,un:"xíc."},{chave:"carne",rotulo:"Carne/sobra de churrasco",qtd:300,un:"g"},{chave:"cebola",rotulo:"Cebola",qtd:1,un:"un."}],
     opcionais:["cenoura","pimentão","linguiça","frango","milho"],
     passos:["Doure a carne picada com cebola.","Junte legumes que precisam sair da geladeira.","Acrescente o arroz e água quente até cobrir.","Cozinhe tampado até secar; solte com garfo."]},
    {id:"sopa-legumes", nome:"Sopa limpa-geladeira", tempo:35, porcoes:4, custoRef:12,
     ingredientes:[{chave:"batata",rotulo:"Batata",qtd:3,un:"un."},{chave:"cenoura",rotulo:"Cenoura",qtd:2,un:"un."},{chave:"cebola",rotulo:"Cebola",qtd:1,un:"un."}],
     opcionais:["abobrinha","chuchu","mandioca","frango","macarrão","feijão"],
     passos:["Refogue cebola e alho.","Junte todos os legumes picados e cubra com água.","Cozinhe até amaciar; amasse parte para engrossar.","Acerte sal e finalize com cheiro-verde, se tiver."]},
    {id:"frango-desfiado", nome:"Frango desfiado coringa", tempo:40, porcoes:4, custoRef:16,
     ingredientes:[{chave:"frango",rotulo:"Peito de frango",qtd:500,un:"g"},{chave:"cebola",rotulo:"Cebola",qtd:1,un:"un."},{chave:"tomate",rotulo:"Tomate",qtd:2,un:"un."}],
     opcionais:["pimentão","milho","cenoura","requeijão"],
     passos:["Cozinhe o frango com sal e desfie.","Refogue cebola e tomate até virar molho.","Misture o frango e cozinhe 5 min.","Use em tapioca, sanduíche, escondidinho ou congele em porções."]},
    {id:"macarrao-alho", nome:"Macarrão alho, óleo e o que tiver", tempo:20, porcoes:3, custoRef:10,
     ingredientes:[{chave:"macarrão",rotulo:"Macarrão",qtd:300,un:"g"},{chave:"alho",rotulo:"Alho",qtd:4,un:"dentes"}],
     opcionais:["brócolis","tomate","atum","linguiça","queijo","abobrinha"],
     passos:["Cozinhe o macarrão e reserve 1 xícara da água.","Doure o alho fatiado no azeite/óleo.","Junte o acompanhamento que estiver vencendo.","Misture a massa com um pouco da água do cozimento."]},
    {id:"feijao-tropeiro", nome:"Feijão tropeiro de sobras", tempo:25, porcoes:4, custoRef:13,
     ingredientes:[{chave:"feijão",rotulo:"Feijão cozido escorrido",qtd:3,un:"xíc."},{chave:"ovo",rotulo:"Ovos",qtd:3,un:"un."},{chave:"farinha",rotulo:"Farinha de mandioca",qtd:1,un:"xíc."}],
     opcionais:["linguiça","bacon","couve","cebola"],
     passos:["Frite linguiça/bacon e reserve.","Mexa os ovos na mesma panela.","Junte feijão escorrido e farinha aos poucos.","Finalize com couve fatiada e cebola."]},
    {id:"escondidinho", nome:"Escondidinho de sobras", tempo:45, porcoes:4, custoRef:18,
     ingredientes:[{chave:"batata",rotulo:"Batata ou mandioca",qtd:600,un:"g"},{chave:"carne",rotulo:"Carne moída/frango desfiado",qtd:400,un:"g"},{chave:"leite",rotulo:"Leite",qtd:200,un:"ml"}],
     opcionais:["queijo","manteiga","milho"],
     passos:["Faça purê com batata/mandioca, leite e manteiga.","Refogue o recheio bem temperado.","Monte camadas: recheio, purê, queijo.","Gratine até dourar."]},
    {id:"torta-liquidificador", nome:"Torta de liquidificador do que sobrou", tempo:50, porcoes:6, custoRef:15,
     ingredientes:[{chave:"farinha de trigo",rotulo:"Farinha de trigo",qtd:2,un:"xíc."},{chave:"leite",rotulo:"Leite",qtd:1,un:"xíc."},{chave:"ovo",rotulo:"Ovos",qtd:3,un:"un."}],
     opcionais:["frango","presunto","queijo","milho","cenoura","atum"],
     passos:["Bata massa: leite, ovos, óleo, farinha e fermento.","Despeje metade, espalhe o recheio de sobras, cubra.","Asse a 180 °C por cerca de 35 min."]},
    {id:"salada-grao", nome:"Salada de grão-de-bico/feijão-fradinho", tempo:15, porcoes:3, custoRef:11,
     ingredientes:[{chave:"grão-de-bico",rotulo:"Grão-de-bico cozido",qtd:2,un:"xíc."},{chave:"tomate",rotulo:"Tomate",qtd:2,un:"un."},{chave:"cebola",rotulo:"Cebola roxa/comum",qtd:1,un:"un."}],
     opcionais:["pepino","pimentão","atum","ovo"],
     passos:["Misture tudo picado.","Tempere com azeite, limão/vinagre e sal.","Descanse 10 min na geladeira."]},
    {id:"vitamina", nome:"Vitamina salva-fruta", tempo:5, porcoes:2, custoRef:7,
     ingredientes:[{chave:"banana",rotulo:"Banana madura",qtd:2,un:"un."},{chave:"leite",rotulo:"Leite",qtd:400,un:"ml"}],
     opcionais:["mamão","morango","aveia","iogurte","manga"],
     passos:["Bata tudo no liquidificador.","Fruta muito madura = menos açúcar necessário.","Sirva na hora; o excedente vira picolé no freezer."]},
    {id:"bolo-banana", nome:"Bolo de banana madura", tempo:45, porcoes:8, custoRef:12,
     ingredientes:[{chave:"banana",rotulo:"Bananas bem maduras",qtd:3,un:"un."},{chave:"farinha de trigo",rotulo:"Farinha de trigo/aveia",qtd:2,un:"xíc."},{chave:"ovo",rotulo:"Ovos",qtd:2,un:"un."}],
     opcionais:["canela","açúcar","leite"],
     passos:["Amasse as bananas e misture ovos e óleo.","Incorpore farinha, açúcar e fermento.","Asse a 180 °C por cerca de 30 min."]},
    {id:"panqueca", nome:"Panqueca recheada de sobras", tempo:30, porcoes:4, custoRef:12,
     ingredientes:[{chave:"farinha de trigo",rotulo:"Farinha de trigo",qtd:1,un:"xíc."},{chave:"leite",rotulo:"Leite",qtd:1,un:"xíc."},{chave:"ovo",rotulo:"Ovo",qtd:1,un:"un."}],
     opcionais:["carne","frango","queijo","presunto","molho de tomate"],
     passos:["Bata a massa e frite discos finos.","Recheie com a sobra que precisa sair.","Enrole, cubra com molho/queijo e gratine."]},
    {id:"risoto-sobras", nome:"Arroz cremoso de geladeira", tempo:30, porcoes:3, custoRef:13,
     ingredientes:[{chave:"arroz",rotulo:"Arroz",qtd:1,un:"xíc."},{chave:"queijo",rotulo:"Queijo ralado",qtd:50,un:"g"},{chave:"cebola",rotulo:"Cebola",qtd:1,un:"un."}],
     opcionais:["frango","ervilha","milho","cenoura","presunto"],
     passos:["Refogue cebola e o arroz.","Adicione água quente aos poucos, mexendo.","Junte sobras picadas no meio do cozimento.","Finalize com queijo e manteiga."]},
    {id:"strogonoff", nome:"Strogonoff econômico", tempo:30, porcoes:4, custoRef:20,
     ingredientes:[{chave:"frango",rotulo:"Frango em tiras",qtd:500,un:"g"},{chave:"creme de leite",rotulo:"Creme de leite",qtd:1,un:"caixa"},{chave:"tomate",rotulo:"Molho/extrato de tomate",qtd:3,un:"colheres"}],
     opcionais:["champignon","mostarda","batata"],
     passos:["Doure o frango temperado.","Junte molho de tomate e cozinhe 5 min.","Desligue o fogo e misture o creme de leite.","Sirva com arroz e batata palha ou frita."]},
    {id:"sanduiche-forno", nome:"Sanduíche de forno com pão amanhecido", tempo:25, porcoes:4, custoRef:14,
     ingredientes:[{chave:"pão",rotulo:"Pão de forma amanhecido",qtd:8,un:"fatias"},{chave:"presunto",rotulo:"Presunto",qtd:150,un:"g"},{chave:"queijo",rotulo:"Queijo",qtd:150,un:"g"}],
     opcionais:["tomate","requeijão","orégano"],
     passos:["Monte camadas de pão, presunto e queijo.","Cubra com molho branco simples ou requeijão.","Gratine até o queijo derreter."]},
    {id:"cuscuz", nome:"Cuscuz nordestino com ovo e queijo", tempo:15, porcoes:2, custoRef:6,
     ingredientes:[{chave:"flocão",rotulo:"Flocão de milho",qtd:1,un:"xíc."},{chave:"ovo",rotulo:"Ovos",qtd:2,un:"un."}],
     opcionais:["queijo","manteiga","leite de coco","frango"],
     passos:["Hidrate o flocão com água e sal por 10 min.","Cozinhe no vapor por cerca de 10 min.","Sirva com ovo mexido/frito e queijo."]},
    {id:"tapioca", nome:"Tapioca de sobras", tempo:10, porcoes:1, custoRef:5,
     ingredientes:[{chave:"tapioca",rotulo:"Goma de tapioca",qtd:3,un:"colheres"}],
     opcionais:["queijo","frango","presunto","banana","ovo"],
     passos:["Espalhe a goma peneirada na frigideira quente.","Quando firmar, recheie com a sobra.","Dobre ao meio e sirva."]},
    {id:"caldo-verde", nome:"Caldo verde simples", tempo:35, porcoes:4, custoRef:13,
     ingredientes:[{chave:"batata",rotulo:"Batata",qtd:4,un:"un."},{chave:"couve",rotulo:"Couve fatiada",qtd:1,un:"maço"},{chave:"linguiça",rotulo:"Linguiça calabresa",qtd:200,un:"g"}],
     opcionais:["cebola","alho","bacon"],
     passos:["Cozinhe as batatas e amasse com a água.","Frite a linguiça em rodelas.","Junte couve fatiada fina e cozinhe 3 min."]},
    {id:"salpicao", nome:"Salpicão de frango e legumes", tempo:20, porcoes:4, custoRef:17,
     ingredientes:[{chave:"frango",rotulo:"Frango desfiado",qtd:400,un:"g"},{chave:"cenoura",rotulo:"Cenoura ralada",qtd:1,un:"un."},{chave:"maionese",rotulo:"Maionese",qtd:4,un:"colheres"}],
     opcionais:["milho","ervilha","maçã","batata palha","uva-passa"],
     passos:["Misture frango, cenoura e o que tiver.","Envolva na maionese temperada.","Gele 30 min; batata palha só na hora de servir."]},
    {id:"quiche-sobras", nome:"Quiche/torta aberta de legumes", tempo:50, porcoes:6, custoRef:16,
     ingredientes:[{chave:"ovo",rotulo:"Ovos",qtd:4,un:"un."},{chave:"creme de leite",rotulo:"Creme de leite/leite",qtd:200,un:"ml"},{chave:"queijo",rotulo:"Queijo",qtd:100,un:"g"}],
     opcionais:["abobrinha","tomate","presunto","espinafre","cenoura"],
     passos:["Misture ovos, creme e temperos.","Despeje sobre os legumes/sobras numa forma.","Asse a 180 °C até firmar e dourar."]},
    {id:"pure-aproveita", nome:"Purê rústico de raízes", tempo:25, porcoes:4, custoRef:9,
     ingredientes:[{chave:"mandioca",rotulo:"Mandioca/batata-doce",qtd:600,un:"g"},{chave:"leite",rotulo:"Leite",qtd:150,un:"ml"}],
     opcionais:["manteiga","queijo","alho"],
     passos:["Cozinhe as raízes até desmanchar.","Amasse com leite quente e manteiga.","Sirva como acompanhamento ou base de escondidinho."]},
    {id:"molho-tomate", nome:"Molho de tomate caseiro (congela bem)", tempo:30, porcoes:6, custoRef:10,
     ingredientes:[{chave:"tomate",rotulo:"Tomates maduros",qtd:8,un:"un."},{chave:"cebola",rotulo:"Cebola",qtd:1,un:"un."},{chave:"alho",rotulo:"Alho",qtd:3,un:"dentes"}],
     opcionais:["cenoura","manjericão","pimentão"],
     passos:["Refogue cebola e alho.","Junte tomates picados e cozinhe 20 min.","Bata se quiser liso; congele em porções."]},
    {id:"farofa", nome:"Farofa de talos e sobras", tempo:15, porcoes:4, custoRef:7,
     ingredientes:[{chave:"farinha",rotulo:"Farinha de mandioca",qtd:1,un:"xíc."},{chave:"cebola",rotulo:"Cebola",qtd:1,un:"un."}],
     opcionais:["cenoura","couve","bacon","ovo","banana"],
     passos:["Doure cebola e os talos/legumes picados.","Junte a farinha e toste mexendo.","Acerte sal e finalize com cheiro-verde."]},
    {id:"salada-frutas", nome:"Salada de frutas da semana", tempo:10, porcoes:4, custoRef:10,
     ingredientes:[{chave:"maçã",rotulo:"Maçã",qtd:2,un:"un."},{chave:"banana",rotulo:"Banana",qtd:2,un:"un."},{chave:"laranja",rotulo:"Laranja (suco)",qtd:2,un:"un."}],
     opcionais:["mamão","manga","morango","uva","melão"],
     passos:["Pique todas as frutas que precisam sair.","Regue com suco de laranja para não escurecer.","Gele e consuma em até 2 dias."]}
  ];

  /* Reaproveitamento de sobras: sobra -> transformação. */
  var SOBRAS = [
    {sobra:"Arroz cozido", ideias:["Bolinho de arroz","Arroz de forno com queijo","Canja com frango desfiado","Arroz carreteiro de sobras"]},
    {sobra:"Feijão cozido", ideias:["Caldinho de feijão","Feijão tropeiro","Sopa de feijão com macarrão","Tutu de feijão"]},
    {sobra:"Frango assado/cozido", ideias:["Desfiar para tapioca/sanduíche","Salpicão","Escondidinho","Canja"]},
    {sobra:"Carne de churrasco", ideias:["Arroz carreteiro","Farofa de carne","Escondidinho","Recheio de pastel/torta"]},
    {sobra:"Pão amanhecido", ideias:["Torrada temperada","Sanduíche de forno","Pudim de pão","Farinha de rosca caseira"]},
    {sobra:"Banana muito madura", ideias:["Bolo de banana","Vitamina","Congelar para vitamina/sorvete","Panqueca de banana"]},
    {sobra:"Legumes cozidos", ideias:["Sopa batida","Torta de liquidificador","Omelete","Quiche sem massa"]},
    {sobra:"Macarrão cozido", ideias:["Macarrão de forno gratinado","Salada de macarrão fria","Sopa com macarrão"]},
    {sobra:"Leite quase vencendo", ideias:["Molho branco","Purê","Vitamina","Arroz-doce / canjica"]},
    {sobra:"Queijo ressecado", ideias:["Ralar e congelar para gratinar","Pão de queijo rápido","Farofa com queijo"]}
  ];

  function dataRelativa(dias){
    var d=new Date(); d.setHours(12,0,0,0); d.setDate(d.getDate()+dias);
    return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
  }
  function uid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,8); }

  function estadoExemplo(){
    return {
      versao:2, exemplos:true, pessoas:3,
      itens:[
        {id:uid(),nome:"Leite integral (exemplo)",categoria:"Laticínios",local:"geladeira",qtd:1,unidade:"caixa",validade:dataRelativa(1),preco:5.5},
        {id:uid(),nome:"Peito de frango (exemplo)",categoria:"Carnes e frios",local:"geladeira",qtd:500,unidade:"g",validade:dataRelativa(2),preco:14},
        {id:uid(),nome:"Ovos (exemplo)",categoria:"Outros",local:"geladeira",qtd:10,unidade:"un.",validade:dataRelativa(9),preco:12},
        {id:uid(),nome:"Tomate (exemplo)",categoria:"Verduras e legumes",local:"geladeira",qtd:6,unidade:"un.",validade:dataRelativa(3),preco:7},
        {id:uid(),nome:"Banana (exemplo)",categoria:"Frutas",local:"despensa",qtd:6,unidade:"un.",validade:dataRelativa(2),preco:6},
        {id:uid(),nome:"Queijo mussarela (exemplo)",categoria:"Laticínios",local:"geladeira",qtd:200,unidade:"g",validade:dataRelativa(6),preco:11},
        {id:uid(),nome:"Arroz branco (exemplo)",categoria:"Grãos e massas",local:"despensa",qtd:1,unidade:"pacote",validade:dataRelativa(90),preco:24},
        {id:uid(),nome:"Feijão carioca (exemplo)",categoria:"Grãos e massas",local:"despensa",qtd:1,unidade:"kg",validade:dataRelativa(60),preco:9},
        {id:uid(),nome:"Macarrão espaguete (exemplo)",categoria:"Grãos e massas",local:"despensa",qtd:500,unidade:"g",validade:dataRelativa(120),preco:6},
        {id:uid(),nome:"Cebola (exemplo)",categoria:"Verduras e legumes",local:"despensa",qtd:4,unidade:"un.",validade:dataRelativa(14),preco:5},
        {id:uid(),nome:"Carne moída (exemplo)",categoria:"Carnes e frios",local:"freezer",qtd:1,unidade:"kg",validade:dataRelativa(40),preco:38,congeladoEm:dataRelativa(-10)}
      ],
      compras:[
        {id:uid(),nome:"Café em pó (exemplo)",categoria:"Outros",local:"despensa",qtd:1,unidade:"pacote",precoEst:18,validade:""}
      ],
      cardapio:{}, sobras:[], historico:[], desafio:{}
    };
  }

  window.GeladeiraData={STORAGE_KEY:STORAGE_KEY,STORAGE_KEY_V1:STORAGE_KEY_V1,CATEGORIAS:CATEGORIAS,LOCAIS:LOCAIS,UNIDADES:UNIDADES,CORREDORES:CORREDORES,corredorDe:corredorDe,CONGELAMENTO:CONGELAMENTO,RECEITAS:RECEITAS,SOBRAS:SOBRAS,dataRelativa:dataRelativa,uid:uid,estadoExemplo:estadoExemplo};
})();
