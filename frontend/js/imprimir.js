(() => {
  const api = window.RecreioAPI;
  const u = window.RecreioUtils;
  const pagamento = { pix: "PIX", dinheiro: "Dinheiro", cartao: "Cartão" };

  const estilo = document.createElement("style");
  estilo.textContent = `
    #folha { display: none; }
    @media print {
      body { background: #fff; min-height: 0; }
      body > *:not(#folha) { display: none !important; }
      #folha { display: block; color: #000; font-size: 11pt; }
      #folha h2 { margin: 18px 0 6px; }
      #folha table { width: 100%; border-collapse: collapse; }
      #folha th, #folha td { border: 1px solid #000; padding: 5px; text-align: left; vertical-align: top; }
      #folha tr { break-inside: avoid; }
    }
  `;
  document.head.appendChild(estilo);

  const folha = document.createElement("div");
  folha.id = "folha";
  document.body.appendChild(folha);

  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "item-menu";
  botao.textContent = "Imprimir pedidos";
  u.qs("#logout").before(botao);

  function montar(pedidos) {
    const totais = {};
    pedidos.forEach((p) => p.items.forEach((i) => {
      totais[i.name] = (totais[i.name] || 0) + i.qty;
    }));

    const porSerie = api.series
      .map((serie) => {
        const lista = pedidos
          .filter((p) => p.student.series === serie)
          .sort((a, b) => a.student.name.localeCompare(b.student.name, "pt-BR"));
        if (!lista.length) return "";
        return `
          <h2>${u.esc(serie)}</h2>
          <table>
            <tr><th>✓</th><th>Aluno</th><th>Lanches</th><th>Pagamento</th><th>Código</th></tr>
            ${lista.map((p) => `
              <tr>
                <td>☐</td>
                <td>${u.esc(p.student.name)}${p.student.notes ? `<br><strong>Obs.: ${u.esc(p.student.notes)}</strong>` : ""}</td>
                <td>${p.items.map((i) => `${i.qty}× ${u.esc(i.name)}`).join("<br>")}</td>
                <td>${pagamento[p.paymentMethod]}<br>${p.paymentStatus === "pago" ? "Pago" : `<strong>Falta ${u.formatMoney(p.total)}</strong>`}</td>
                <td>${u.esc(p.code)}</td>
              </tr>`).join("")}
          </table>`;
      })
      .join("");

    folha.innerHTML = `
      <h1>Pedidos de ${new Date().toLocaleDateString("pt-BR")} (${pedidos.length})</h1>
      <h2>Total para preparar</h2>
      <table>
        ${Object.entries(totais).map(([nome, qtd]) => `<tr><td>${u.esc(nome)}</td><td>${qtd}</td></tr>`).join("")}
      </table>
      ${porSerie}
    `;
  }

  botao.addEventListener("click", async () => {
    try {
      const hoje = new Date().toDateString();
      const doDia = (await api.getOrders()).filter((p) => new Date(p.createdAt).toDateString() === hoje);
      const pedidos = doDia.filter((p) => ["recebido", "preparando", "pronto"].includes(p.status));
      const aguardando = doDia.filter((p) => p.status === "aguardando").length;
      if (aguardando) u.toast(`${aguardando} pedido(s) aguardando confirmação ficaram de fora.`);
      if (!pedidos.length) return u.toast("Nenhum pedido confirmado para imprimir.");
      montar(pedidos);
      window.print();
    } catch (err) {
      u.toast(err.message, "err");
    }
  });
})();