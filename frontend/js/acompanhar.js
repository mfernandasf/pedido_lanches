(() => {
  const api = window.RecreioAPI;
  const u = window.RecreioUtils;
  const form = u.qs("#track-form");
  const result = u.qs("#result");
  const labels = {
    aguardando: "Aguardando confirmação da cantina",
    recebido: "Recebido pela cantina",
    preparando: "Em preparo",
    pronto: "Pronto para retirar",
    retirado: "Já foi retirado",
    cancelado: "Cancelado",
  };

  async function show(code) {
    try {
      const order = await api.getOrder(code.trim().toUpperCase());
      result.classList.remove("oculto");
      result.innerHTML = `
        <p class="nota">Pedido</p>
        <p class="codigo-grande">${u.esc(order.code)}</p>
        <span class="selo selo-${u.esc(order.status)}">${u.esc(labels[order.status] || order.status)}</span>
        ${order.status === "aguardando" ? `<p class="nota">O pedido só é confirmado depois que a mensagem do WhatsApp chega até a cantina.</p>` : ""}
        <p style="margin-top:12px"><strong>${u.esc(order.student.name)}</strong><br>${u.esc(order.student.series)}</p>
        <p class="nota">${u.esc(order.recessSlot)} · ${u.formatDateTime(order.createdAt)}</p>
        ${order.items.map((i) => `<div class="item-sacola"><span>${i.qty}× ${u.esc(i.name)}</span><span>${u.formatMoney(i.qty * i.price)}</span></div>`).join("")}
        <div class="item-sacola"><strong>Total</strong><strong>${u.formatMoney(order.total)}</strong></div>
      `;
    } catch (err) {
      result.classList.add("oculto");
      u.toast(err.message, "err");
    }
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    show(new FormData(form).get("code"));
  });

  const params = new URLSearchParams(location.search);
  const code = params.get("code") || localStorage.getItem(`${window.RecreioConfig.STORAGE_PREFIX}last_order`);
  if (code) {
    form.code.value = code;
    show(code);
  }
})();