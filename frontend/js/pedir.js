(() => {
  const api = window.RecreioAPI;
  const u = window.RecreioUtils;
  const cart = new Map();
  let products = [];
  let settings = null;
  let category = "todos";
  let lastOrder = null;

  const els = {
    products: u.qs("#products"),
    filters: u.qs("#filters"),
    search: u.qs("#search"),
    cartCount: u.qs("#cart-count"),
    barQty: u.qs("#bar-qty"),
    barTotal: u.qs("#bar-total"),
    drawer: u.qs("#drawer"),
    backdrop: u.qs("#backdrop"),
    drawerItems: u.qs("#drawer-items"),
    drawerEmpty: u.qs("#drawer-empty"),
    catalog: u.qs("#view-catalog"),
    checkout: u.qs("#view-checkout"),
    confirm: u.qs("#view-confirm"),
    cartBar: u.qs("#cart-bar"),
    series: u.qs("#series"),
    recess: u.qs("#recess-slot"),
    pixBox: u.qs("#pix-box"),
    pixKey: u.qs("#pix-key"),
    pixName: u.qs("#pix-name"),
    summary: u.qs("#summary"),
    ticket: u.qs("#ticket"),
    closed: u.qs("#closed-banner"),
    whatsappLink: u.qs("#whatsapp-link"),
    whatsappWarning: u.qs("#whatsapp-aviso"),
  };

  function qtyOf(id) {
    return cart.get(id) || 0;
  }

  function cartItems() {
    return [...cart.entries()]
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const product = products.find((p) => p.id === id);
        return { product, qty };
      });
  }

  function totals() {
    const items = cartItems();
    const qty = items.reduce((s, i) => s + i.qty, 0);
    const total = items.reduce((s, i) => s + i.qty * i.product.price, 0);
    return { items, qty, total };
  }

  function setQty(id, qty) {
    const product = products.find((p) => p.id === id);
    if (!product) return;
    const next = Math.max(0, Math.min(qty, product.stock, product.maxPerOrder));
    if (next === 0) cart.delete(id);
    else cart.set(id, next);
    renderProducts();
    renderCart();
  }

  function renderFilters() {
    const cats = [{ id: "todos", label: "Todos" }, ...api.categories];
    els.filters.innerHTML = cats
      .map(
        (c) =>
          `<button class="botao-filtro ${c.id === category ? "ativo" : ""}" data-cat="${u.esc(c.id)}" type="button">${u.esc(c.label)}</button>`
      )
      .join("");
  }

  function filteredProducts() {
    const term = els.search.value.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = category === "todos" || p.category === category;
      const matchTerm =
        !term || p.name.toLowerCase().includes(term) || (p.description || "").toLowerCase().includes(term);
      return p.active && matchCat && matchTerm;
    });
  }

  function renderProducts() {
    const list = filteredProducts();
    els.products.innerHTML = list
      .map((p) => {
        const qty = qtyOf(p.id);
        const low = p.stock <= 8;
        return `
          <article class="cartao-produto">
            <div class="emoji-produto">${u.esc(p.emoji || "🍱")}</div>
            <h3>${u.esc(p.name)}</h3>
            <p>${u.esc(p.description || "")}</p>
            <div class="preco">${u.formatMoney(p.price)}</div>
            <div class="estoque ${low ? "baixo" : ""}">${p.stock} em estoque${low ? " · acabando" : ""}</div>
            <div class="linha-quantidade">
              <div class="quantidade">
                <button type="button" data-minus="${u.esc(p.id)}" ${qty <= 0 ? "disabled" : ""}>−</button>
                <span>${qty}</span>
                <button type="button" data-plus="${u.esc(p.id)}" ${qty >= Math.min(p.stock, p.maxPerOrder) ? "disabled" : ""}>+</button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderCart() {
    const { items, qty, total } = totals();
    els.cartCount.textContent = qty;
    els.barQty.textContent = qty ? `${qty} ${qty === 1 ? "item" : "itens"}` : "Nenhum item";
    els.barTotal.textContent = qty ? u.formatMoney(total) : "Adicione lanches para continuar";
    els.drawerItems.innerHTML = items
      .map(
        ({ product, qty }) => `
        <div class="item-sacola">
          <div>
            <strong>${u.esc(product.emoji)} ${u.esc(product.name)}</strong>
            <div class="nota">${u.formatMoney(product.price)} cada</div>
          </div>
          <div class="quantidade">
            <button type="button" data-minus="${u.esc(product.id)}">−</button>
            <span>${qty}</span>
            <button type="button" data-plus="${u.esc(product.id)}">+</button>
          </div>
        </div>
      `
      )
      .join("");
    els.drawerEmpty.classList.toggle("oculto", items.length > 0);
    renderSummary();
  }

  function renderSummary() {
    const { items, total } = totals();
    els.summary.innerHTML = `
      <h2>Resumo</h2>
      ${items
        .map(
          ({ product, qty }) =>
            `<div class="item-sacola"><span>${qty}× ${u.esc(product.name)}</span><strong>${u.formatMoney(qty * product.price)}</strong></div>`
        )
        .join("")}
      <div class="item-sacola"><span>Total</span><strong>${u.formatMoney(total)}</strong></div>
      <p class="nota">Depois de finalizar, você envia o pedido pelo WhatsApp para a cantina confirmar.</p>
    `;
  }

  function toggleDrawer(open) {
    els.drawer.classList.toggle("aberto", open);
    els.backdrop.classList.toggle("aberto", open);
  }

  function showView(name) {
    els.catalog.classList.toggle("oculto", name !== "catalog");
    els.checkout.classList.toggle("oculto", name !== "checkout");
    els.confirm.classList.toggle("oculto", name !== "confirm");
    els.cartBar.classList.toggle("oculto", name !== "catalog");
    toggleDrawer(false);
  }

  function selectedPay() {
    return u.qs('input[name="paymentMethod"]:checked').value;
  }

  function updatePayUI() {
    u.qsa(".opcao-pagamento").forEach((el) => {
      el.classList.toggle("selecionado", el.querySelector("input").checked);
    });
    els.pixBox.classList.toggle("oculto", selectedPay() !== "pix");
  }

  function labelPay(method) {
    return { pix: "PIX", dinheiro: "Dinheiro", cartao: "Cartão" }[method] || method;
  }

  // Mensagem que o responsável envia à cantina; é ela que confirma o pedido.
  function buildWhatsappMessage(order) {
    const lines = [
      `Olá! Fiz um pedido na cantina (código ${order.code}).`,
      "",
      `Aluno: ${order.student.name} (${order.student.series})`,
      `Retirada: ${order.recessSlot}`,
      "",
      "Itens:",
      ...order.items.map((i) => `• ${i.qty}× ${i.name} — ${u.formatMoney(i.qty * i.price)}`),
      "",
      `Total: ${u.formatMoney(order.total)}`,
      `Pagamento: ${labelPay(order.paymentMethod)}${order.paymentMethod === "pix" ? " (vou enviar o comprovante)" : " (na retirada)"}`,
    ];
    if (order.student.notes) lines.push(`Observações: ${order.student.notes}`);
    return lines.join("\n");
  }

  function renderTicket(order) {
    els.ticket.innerHTML = `
      <p class="nota">Código do pedido</p>
      <p class="codigo-grande">${u.esc(order.code)}</p>
      <p><strong>${u.esc(order.student.name)}</strong> · ${u.esc(order.student.series)}</p>
      <p class="nota">${u.esc(order.recessSlot)}</p>
      ${order.items.map((i) => `<div class="item-sacola"><span>${i.qty}× ${u.esc(i.name)}</span><span>${u.formatMoney(i.qty * i.price)}</span></div>`).join("")}
      <div class="item-sacola"><strong>Total</strong><strong>${u.formatMoney(order.total)}</strong></div>
      <p class="nota">Pagamento: ${labelPay(order.paymentMethod)} · ${order.paymentStatus === "pago" ? "pago" : order.paymentMethod === "pix" ? "comprovante a conferir" : "na retirada"}</p>
    `;
    u.qs("#track-link").href = `acompanhar.html?code=${encodeURIComponent(order.code)}`;

    const link = u.whatsappLink(settings.whatsapp, buildWhatsappMessage(order));
    els.whatsappLink.classList.toggle("oculto", !link);
    els.whatsappWarning.classList.toggle("oculto", !!link);
    if (link) els.whatsappLink.href = link;
  }

  async function boot() {
    try {
      [products, settings] = await Promise.all([api.getProducts(), api.getSettings()]);
    } catch (err) {
      u.toast(err.message, "err");
      return;
    }

    els.closed.classList.toggle("oculto", settings.open);
    u.qs("#go-checkout").disabled = !settings.open;
    els.pixKey.textContent = settings.pixKey;
    els.pixName.textContent = `${settings.pixName} · ${settings.pixCity}`;
    els.series.innerHTML = api.series.map((s) => `<option>${u.esc(s)}</option>`).join("");
    els.recess.innerHTML = (settings.recessSlots || []).map((s) => `<option>${u.esc(s)}</option>`).join("");
    renderFilters();
    renderProducts();
    renderCart();
  }

  document.addEventListener("click", (e) => {
    const plus = e.target.closest("[data-plus]");
    const minus = e.target.closest("[data-minus]");
    const filter = e.target.closest("[data-cat]");
    if (plus) setQty(plus.dataset.plus, qtyOf(plus.dataset.plus) + 1);
    if (minus) setQty(minus.dataset.minus, qtyOf(minus.dataset.minus) - 1);
    if (filter) {
      category = filter.dataset.cat;
      renderFilters();
      renderProducts();
    }
  });

  els.search.addEventListener("input", u.debounce(renderProducts, 120));
  u.qs("#open-cart").addEventListener("click", () => toggleDrawer(true));
  u.qs("#close-cart").addEventListener("click", () => toggleDrawer(false));
  els.backdrop.addEventListener("click", () => toggleDrawer(false));

  function goCheckout() {
    if (!settings.open) return u.toast("A cantina está fechada.", "err");
    if (!totals().qty) return u.toast("Escolha pelo menos um lanche.");
    showView("checkout");
    updatePayUI();
  }
  u.qs("#go-checkout").addEventListener("click", goCheckout);
  u.qs("#drawer-checkout").addEventListener("click", goCheckout);
  u.qs("#back-catalog").addEventListener("click", () => showView("catalog"));
  u.qs("#student-form").addEventListener("change", updatePayUI);
  u.qs("#copy-pix").addEventListener("click", async () => {
    await u.copyText(settings.pixKey);
    u.toast("Chave PIX copiada.");
  });

  u.qs("#student-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const submit = e.target.querySelector('[type="submit"]');
    const form = new FormData(e.target);
    const payload = {
      paymentMethod: form.get("paymentMethod"),
      recessSlot: form.get("recessSlot"),
      student: {
        name: form.get("name").trim(),
        series: form.get("series"),
        notes: form.get("notes").trim(),
      },
      items: cartItems().map(({ product, qty }) => ({ productId: product.id, qty })),
    };
    submit.disabled = true; // evita pedido duplicado por clique duplo
    try {
      lastOrder = await api.createOrder(payload);
      localStorage.setItem(`${window.RecreioConfig.STORAGE_PREFIX}last_order`, lastOrder.code);
      cart.clear();
      products = await api.getProducts();
      renderCart();
      renderTicket(lastOrder);
      showView("confirm");
      u.toast("Pedido registrado. Envie pelo WhatsApp para confirmar.");
    } catch (err) {
      u.toast(err.message, "err");
    } finally {
      submit.disabled = false;
    }
  });

  boot();
})();