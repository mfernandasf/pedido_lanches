window.RecreioUtils = (() => {
  const brl = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  function formatMoney(value) {
    return brl.format(Number(value) || 0);
  }

  function formatDateTime(iso) {
    const date = new Date(iso);
    return date.toLocaleString("pt-BR", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function formatDate(iso) {
    return new Date(iso).toLocaleDateString("pt-BR");
  }

  function uid(prefix = "id") {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function orderCode() {
    const n = Math.floor(1000 + Math.random() * 9000);
    return `RC-${n}`;
  }

  function todayISO() {
    return new Date().toISOString().slice(0, 10);
  }

  // Escapa texto digitado por pessoas antes de colocar em innerHTML (evita injeção de HTML/script).
  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[c]);
  }

  // Link do WhatsApp (wa.me) com mensagem pronta. Aceita número com ou sem DDI.
  function whatsappLink(phone, text) {
    let digits = String(phone || "").replace(/\D/g, "");
    if (!digits) return "";
    if (digits.length <= 11) digits = `55${digits}`;
    return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  }

  function toast(message, type = "ok") {
    const host = document.querySelector(".area-avisos") || createToastHost();
    const el = document.createElement("div");
    el.className = type === "err" ? "aviso aviso-erro" : "aviso";
    el.textContent = message;
    host.appendChild(el);
    setTimeout(() => el.classList.add("visivel"), 10);
    setTimeout(() => {
      el.classList.remove("visivel");
      setTimeout(() => el.remove(), 280);
    }, 2800);
  }

  function createToastHost() {
    const host = document.createElement("div");
    host.className = "area-avisos";
    document.body.appendChild(host);
    return host;
  }

  function qs(sel, root = document) {
    return root.querySelector(sel);
  }

  function qsa(sel, root = document) {
    return [...root.querySelectorAll(sel)];
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const input = document.createElement("textarea");
      input.value = text;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      input.remove();
      return true;
    }
  }

  function debounce(fn, ms = 250) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), ms);
    };
  }

  return {
    formatMoney,
    formatDateTime,
    formatDate,
    uid,
    orderCode,
    todayISO,
    esc,
    whatsappLink,
    toast,
    qs,
    qsa,
    copyText,
    debounce,
  };
})();