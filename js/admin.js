(() => {
  const api = window.RecreioAPI;
  const u = window.RecreioUtils;
  const loginScreen = u.qs("#login-screen");
  const app = u.qs("#admin-app");
  const modal = u.qs("#product-modal");
  let currentView = "dashboard";

  const statusLabel = {
    aguardando: "Aguardando",
    recebido: "Recebido",
    preparando: "Preparando",
    pronto: "Pronto",
    retirado: "Retirado",
    cancelado: "Cancelado",
  };
  const payLabel = { pix: "PIX", dinheiro: "Dinheiro", cartao: "Cartão" };

  function showView(name) {
    currentView = name;
    u.qsa(".menu-lateral .item-menu[data-view]").forEach((btn) => {
      btn.classList.toggle("ativo", btn.dataset.view === name);
    });
    ["dashboard", "orders", "products", "settings"].forEach((v) => {
      u.qs(`#view-${v}`).classList.toggle("oculto", v !== name);
    });
    loadView();
  }

  async function loadView() {
    if (currentView === "dashboard") return renderDashboard();
    if (currentView === "orders") return renderOrders();
    if (currentView === "products") return renderProducts();
    if (currentView === "settings") return renderSettings();
  }

  async function renderDashboard() {
    const data = await api.getDashboard();
    const max = Math.max(...data.ranking.map((r) => r.qty), 1);
    u.qs("#view-dashboard").innerHTML = `
      <div class="cabecalho-pagina">
        <div>
          <p class="sobretitulo">Visão geral</p>
          <h1>Dashboard</h1>
        </div>
        <button class="botao botao-contorno" id="refresh" type="button">Atualizar</button>
      </div>
      <div class="estatisticas">
        <article class="cartao-estatistica"><span>Pedidos hoje</span><strong>${data.todayOrders}</strong></article>
        <article class="cartao-estatistica"><span>Faturamento hoje</span><strong>${u.formatMoney(data.todayRevenue)}</strong></article>
        <article class="cartao-estatistica"><span>Na fila</span><strong>${data.pending}</strong></article>
        <article class="cartao-estatistica"><span>Estoque baixo</span><strong>${data.lowStock.length}</strong></article>
      </div>
      <div class="duas-colunas">
        <article class="cartao-tabela" style="padding:16px">
          <h2 style="font-family:var(--display);margin-top:0">Separar hoje</h2>
          ${data.ranking
            .map(
              (r) => `
            <div style="margin:10px 0 14px">
              <div style="display:flex;justify-content:space-between;gap:8px">
                <span>${u.esc(r.emoji)} ${u.esc(r.name)}</span>
                <strong>${r.qty} un. · ${u.formatMoney(r.revenue)}</strong>
              </div>
              <div class="barra"><i style="width:${(r.qty / max) * 100}%"></i></div>
            </div>
          `
            )
            .join("")}
        </article>
        <div>
          <article class="cartao-tabela" style="padding:16px;margin-bottom:12px">
            <h2 style="font-family:var(--display);margin-top:0">Status</h2>
            ${data.byStatus.map((s) => `<div class="item-sacola"><span>${statusLabel[s.status]}</span><strong>${s.count}</strong></div>`).join("")}
          </article>
          <article class="cartao-tabela" style="padding:16px">
            <h2 style="font-family:var(--display);margin-top:0">Pagamentos</h2>
            ${data.byPayment.map((s) => `<div class="item-sacola"><span>${payLabel[s.method]}</span><strong>${s.count} · ${u.formatMoney(s.total)}</strong></div>`).join("")}
          </article>
          <article class="cartao-tabela" style="padding:16px;margin-top:12px">
            <h2 style="font-family:var(--display);margin-top:0">Atenção de estoque</h2>
            ${
              data.lowStock.length
                ? data.lowStock.map((p) => `<div class="item-sacola"><span>${u.esc(p.emoji)} ${u.esc(p.name)}</span><strong>${p.stock} un.</strong></div>`).join("")
                : `<p class="nota">Nenhum lanche crítico no momento.</p>`
            }
          </article>
        </div>
      </div>
    `;
    u.qs("#refresh").addEventListener("click", renderDashboard);
  }

  async function renderOrders() {
    const orders = await api.getOrders();
    u.qs("#view-orders").innerHTML = `
      <div class="cabecalho-pagina">
        <div>
          <p class="sobretitulo">Cantina</p>
          <h1>Pedidos</h1>
        </div>
      </div>
      <article class="cartao-tabela" style="padding:8px 16px; overflow:auto">
        <table class="tabela">
          <thead>
            <tr>
              <th>Código</th>
              <th>Aluno</th>
              <th>Itens</th>
              <th>Total</th>
              <th>Pagamento</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${orders
              .map(
                (o) => `
              <tr>
                <td><strong>${o.code}</strong><div class="nota">${u.formatDateTime(o.createdAt)}</div></td>
                <td>${u.esc(o.student.name)}<div class="nota">${o.student.series}${o.student.notes ? ` · ${u.esc(o.student.notes)}` : ""}</div></td>
                <td>${o.items.map((i) => `${i.qty}× ${u.esc(i.name)}`).join("<br>")}</td>
                <td>${u.formatMoney(o.total)}</td>
                <td>${payLabel[o.paymentMethod]}<div class="nota">${o.paymentStatus === "pago" ? "Pago" : `<button class="botao botao-contorno botao-pequeno" data-paid="${o.id}" type="button">Marcar pago</button>`}</div></td>
                <td>
                  <select data-status="${o.id}">
                    ${Object.entries(statusLabel)
                      .map(([k, v]) => `<option value="${k}" ${o.status === k ? "selected" : ""}>${v}</option>`)
                      .join("")}
                  </select>
                </td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
      </article>
    `;
    u.qsa("[data-paid]").forEach((btn) => btn.addEventListener("click", async () => {
      await api.updateOrder(btn.dataset.paid, { paymentStatus: "pago" });
      renderOrders();
    }));
    u.qsa("[data-status]").forEach((sel) => {
      sel.addEventListener("change", async () => {
        try {
          await api.updateOrder(sel.dataset.status, { status: sel.value });
          u.toast("Status atualizado.");
        } catch (err) {
          u.toast(err.message, "err");
        }
      });
    });
  }

  async function renderProducts() {
    const products = await api.getProducts();
    u.qs("#product-category").innerHTML = api.categories
      .map((c) => `<option value="${c.id}">${c.label}</option>`)
      .join("");
    u.qs("#view-products").innerHTML = `
      <div class="cabecalho-pagina">
        <div>
          <p class="sobretitulo">Cardápio</p>
          <h1>Lanches</h1>
        </div>
        <button class="botao botao-primario" id="new-product" type="button">Novo lanche</button>
      </div>
      <article class="cartao-tabela" style="padding:8px 16px; overflow:auto">
        <table class="tabela">
          <thead>
            <tr>
              <th>Lanche</th>
              <th>Categoria</th>
              <th>Preço</th>
              <th>Estoque</th>
              <th>Ativo</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            ${products
              .map(
                (p) => `
              <tr>
                <td>${u.esc(p.emoji)} <strong>${u.esc(p.name)}</strong><div class="nota">${u.esc(p.description)}</div></td>
                <td>${api.categories.find((c) => c.id === p.category)?.label || p.category}</td>
                <td>${u.formatMoney(p.price)}</td>
                <td class="${p.stock <= 8 ? "estoque baixo" : ""}">${p.stock}</td>
                <td>${p.active ? "Sim" : "Não"}</td>
                <td>
                  <button class="botao botao-contorno botao-pequeno" data-edit="${p.id}" type="button">Editar</button>
                  <button class="botao botao-perigo botao-pequeno" data-del="${p.id}" type="button">Excluir</button>
                </td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
      </article>
    `;
    u.qs("#new-product").addEventListener("click", () => openProduct());
    u.qsa("[data-edit]").forEach((btn) => {
      btn.addEventListener("click", () => openProduct(products.find((p) => p.id === btn.dataset.edit)));
    });
    u.qsa("[data-del]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("Excluir este lanche?")) return;
        await api.deleteProduct(btn.dataset.del);
        u.toast("Lanche removido.");
        renderProducts();
      });
    });
  }

  function openProduct(product = null) {
    const form = u.qs("#product-form");
    form.reset();
    u.qs("#product-form-title").textContent = product ? "Editar lanche" : "Novo lanche";
    form.id.value = product?.id || "";
    form.name.value = product?.name || "";
    form.description.value = product?.description || "";
    form.category.value = product?.category || "salgados";
    form.emoji.value = product?.emoji || "🍱";
    form.price.value = product?.price ?? "";
    form.stock.value = product?.stock ?? 0;
    form.maxPerOrder.value = product?.maxPerOrder ?? 5;
    form.active.value = String(product?.active ?? true);
    modal.classList.add("aberto");
  }

  async function renderSettings() {
    const s = await api.getSettings();
    u.qs("#view-settings").innerHTML = `
      <div class="cabecalho-pagina">
        <div>
          <p class="sobretitulo">Escola</p>
          <h1>Configurações</h1>
        </div>
      </div>
      <form class="painel" id="settings-form" style="max-width:640px">
        <div class="grade-formulario">
          <label class="largura-total">Nome da escola
            <input name="schoolName" value="${u.esc(s.schoolName)}" required />
          </label>
          <label class="largura-total">Chave PIX
            <input name="pixKey" value="${u.esc(s.pixKey)}" required />
          </label>
          <label>Nome no PIX
            <input name="pixName" value="${u.esc(s.pixName)}" required />
          </label>
          <label>Cidade
            <input name="pixCity" value="${u.esc(s.pixCity)}" required />
          </label>
          <label class="largura-total">Horários de intervalo (um por linha)
            <textarea name="recessSlots" rows="3">${(s.recessSlots || []).join("\n")}</textarea>
          </label>
          <label>WhatsApp (com DDD)
            <input name="whatsapp" value="${u.esc(s.whatsapp)}" required />
          </label>
          <label>Pedidos até
            <input name="cutoff" type="time" value="${u.esc(s.cutoff)}" required />
          </label>
          <label>Cantina aberta
            <select name="open">
              <option value="true" ${s.open ? "selected" : ""}>Sim</option>
              <option value="false" ${!s.open ? "selected" : ""}>Não</option>
            </select>
          </label>
        </div>
        <button class="botao botao-verde" type="submit" style="margin-top:16px">Salvar configurações</button>
      </form>
    `;
    u.qs("#settings-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const form = new FormData(e.target);
      await api.saveSettings({
        schoolName: form.get("schoolName"),
        pixKey: form.get("pixKey"),
        pixName: form.get("pixName"),
        pixCity: form.get("pixCity"),
        recessSlots: form.get("recessSlots").split("\n").map((x) => x.trim()).filter(Boolean),
        open: form.get("open") === "true",
        whatsapp: form.get("whatsapp"),
        cutoff: form.get("cutoff"),
      });
      u.toast("Configurações salvas.");
    });
  }

  u.qs("#login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    try {
      await api.login(form.get("email"), form.get("password"));
      enter();
    } catch (err) {
      u.toast(err.message, "err");
    }
  });

  u.qs("#logout").addEventListener("click", async () => {
    await api.logout();
    loginScreen.classList.remove("oculto");
    app.classList.add("oculto");
  });

  u.qsa(".menu-lateral .item-menu[data-view]").forEach((btn) => {
    btn.addEventListener("click", () => showView(btn.dataset.view));
  });

  u.qs("#product-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    await api.saveProduct({
      id: form.get("id") || undefined,
      name: form.get("name"),
      description: form.get("description"),
      category: form.get("category"),
      emoji: form.get("emoji"),
      price: Number(form.get("price")),
      stock: Number(form.get("stock")),
      maxPerOrder: Number(form.get("maxPerOrder")),
      active: form.get("active") === "true",
    });
    modal.classList.remove("aberto");
    u.toast("Lanche salvo.");
    renderProducts();
  });

  modal.addEventListener("click", (e) => {
    if (e.target.closest("[data-close-modal]")) modal.classList.remove("aberto");
  });

  async function enter() {
    loginScreen.classList.add("oculto");
    app.classList.remove("oculto");
    showView("dashboard");
  }

  api.session().then((session) => {
    if (session) enter();
  });
})();