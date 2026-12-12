/* Geladeira Inteligente — landing page
   Apenas o acordeão do FAQ. Sem rastreadores, sem contagem regressiva falsa. */
(function () {
  "use strict";

  var perguntas = document.querySelectorAll(".faq-pergunta");

  perguntas.forEach(function (botao) {
    botao.addEventListener("click", function () {
      var resposta = botao.nextElementSibling;
      var aberta = botao.getAttribute("aria-expanded") === "true";

      /* Fecha as outras para manter a leitura limpa no celular */
      perguntas.forEach(function (outro) {
        outro.setAttribute("aria-expanded", "false");
        if (outro.nextElementSibling) outro.nextElementSibling.hidden = true;
      });

      botao.setAttribute("aria-expanded", aberta ? "false" : "true");
      if (resposta) resposta.hidden = aberta;
    });
  });
})();
