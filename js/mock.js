window.RecreioMock = (() => {
  const { STORAGE_PREFIX } = window.RecreioConfig;
  const KEYS = {
    products: `${STORAGE_PREFIX}products`,
    orders: `${STORAGE_PREFIX}orders`,
    settings: `${STORAGE_PREFIX}settings`,
    session: `${STORAGE_PREFIX}session`,
  };

  const { SERIES, CATEGORIES } = window.RecreioConfig;

  const SEED_PRODUCTS = [
    {
      id: "p1",
      name: "Coxinha de frango",
      description: "Massa crocante com recheio cremoso de frango.",
      category: "salgados",
      price: 8.5,
      stock: 40,
      emoji: "🍗",
      active: true,
      maxPerOrder: 5,
    },
    {
      id: "p2",
      name: "Pão de queijo",
      description: "Porção com 4 unidades, quentinho.",
      category: "salgados",
      price: 7,
      stock: 60,
      emoji: "🧀",
      active: true,
      maxPerOrder: 6,
    },
    {
      id: "p3",
      name: "Empada de palmito",
      description: "Massa amanteigada e recheio leve.",
      category: "salgados",
      price: 7.5,
      stock: 25,
      emoji: "🥧",
      active: true,
      maxPerOrder: 4,
    },
    {
      id: "p4",
      name: "Misto quente",
      description: "Pão de forma, queijo e presunto.",
      category: "sanduiches",
      price: 9,
      stock: 30,
      emoji: "🥪",
      active: true,
      maxPerOrder: 3,
    },
    {
      id: "p5",
      name: "Natural de frango",
      description: "Pão integral, frango desfiado e alface.",
      category: "sanduiches",
      price: 12,
      stock: 20,
      emoji: "🥬",
      active: true,
      maxPerOrder: 3,
    },
    {
      id: "p6",
      name: "Brownie",
      description: "Fatia de chocolate com nozes.",
      category: "doces",
      price: 6.5,
      stock: 18,
      emoji: "🍫",
      active: true,
      maxPerOrder: 4,
    },
    {
      id: "p7",
      name: "Bolo de cenoura",
      description: "Com cobertura de chocolate.",
      category: "doces",
      price: 6,
      stock: 22,
      emoji: "🍰",
      active: true,
      maxPerOrder: 4,
    },
    {
      id: "p8",
      name: "Suco de laranja 300ml",
      description: "Natural, sem açúcar adicionado.",
      category: "bebidas",
      price: 5.5,
      stock: 50,
      emoji: "🍊",
      active: true,
      maxPerOrder: 3,
    },
    {
      id: "p9",
      name: "Água mineral 500ml",
      description: "Sem gás.",
      category: "bebidas",
      price: 3,
      stock: 80,
      emoji: "💧",
      active: true,
      maxPerOrder: 4,
    },
    {
      id: "p10",
      name: "Achocolatado 200ml",
      description: "Caixinha gelada.",
      category: "bebidas",
      price: 4.5,
      stock: 35,
      emoji: "🥛",
      active: true,
      maxPerOrder: 3,
    },
    {
      id: "p11",
      name: "Salada de frutas",
      description: "Porção individual da estação.",
      category: "frutas",
      price: 8,
      stock: 15,
      emoji: "🍓",
      active: true,
      maxPerOrder: 2,
    },
    {
      id: "p12",
      name: "Maçã",
      description: "Unidade lavada e selecionada.",
      category: "frutas",
      price: 3.5,
      stock: 40,
      emoji: "🍎",
      active: true,
      maxPerOrder: 3,
    },
  ];

  const SEED_SETTINGS = {
    schoolName: "Colégio IEST",
    pixKey: "cantina@iest.com.br",
    pixName: "Cantina Colégio IEST",
    pixCity: "MADALENA",
    whatsapp: "",
    recessSlots: ["Intervalo manhã (8h40)"],
    cutoffMinutes: 20,
    open: true,
  };

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function write(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function seed() {
    if (!localStorage.getItem(KEYS.products)) write(KEYS.products, SEED_PRODUCTS);
    if (!localStorage.getItem(KEYS.orders)) write(KEYS.orders, sampleOrders());
    if (!localStorage.getItem(KEYS.settings)) write(KEYS.settings, SEED_SETTINGS);
  }

  function sampleOrders() {
    const now = Date.now();
    return [
      {
        id: "o1",
        code: "RC-1842",
        createdAt: new Date(now - 1000 * 60 * 35).toISOString(),
        status: "preparando",
        paymentMethod: "pix",
        paymentStatus: "pago",
        recessSlot: "Intervalo manhã (8h40)",
        student: { name: "Helena Martins", series: "4º ano", notes: "" },
        items: [
          { productId: "p1", name: "Coxinha de frango", qty: 1, price: 8.5 },
          { productId: "p8", name: "Suco de laranja 300ml", qty: 1, price: 5.5 },
        ],
        total: 14,
      },
      {
        id: "o2",
        code: "RC-1843",
        createdAt: new Date(now - 1000 * 60 * 80).toISOString(),
        status: "retirado",
        paymentMethod: "dinheiro",
        paymentStatus: "na_retirada",
        recessSlot: "Intervalo manhã (8h40)",
        student: { name: "Pedro Alves", series: "7º ano", notes: "Sem cebola" },
        items: [
          { productId: "p4", name: "Misto quente", qty: 1, price: 9 },
          { productId: "p9", name: "Água mineral 500ml", qty: 1, price: 3 },
        ],
        total: 12,
      },
      {
        id: "o3",
        code: "RC-1844",
        createdAt: new Date(now - 1000 * 60 * 12).toISOString(),
        status: "aguardando",
        paymentMethod: "pix",
        paymentStatus: "a_confirmar",
        recessSlot: "Intervalo manhã (8h40)",
        student: { name: "Sofia Lima", series: "2ª série EM", notes: "" },
        items: [
          { productId: "p5", name: "Natural de frango", qty: 1, price: 12 },
          { productId: "p6", name: "Brownie", qty: 1, price: 6.5 },
        ],
        total: 18.5,
      },
    ];
  }

  function delay(data, ms = 180) {
    return new Promise((resolve) => setTimeout(() => resolve(structuredClone(data)), ms));
  }

  function fail(message, status = 400) {
    const error = new Error(message);
    error.status = status;
    throw error;
  }

  seed();

  return {
    SERIES,
    CATEGORIES,
    async getProducts() {
      seed();
      return delay(read(KEYS.products, []));
    },
    async saveProduct(product) {
      const products = read(KEYS.products, []);
      if (product.id) {
        const idx = products.findIndex((p) => p.id === product.id);
        if (idx < 0) fail("Produto não encontrado", 404);
        products[idx] = { ...products[idx], ...product };
      } else {
        product.id = window.RecreioUtils.uid("p");
        products.push({
          active: true,
          stock: 0,
          maxPerOrder: 5,
          emoji: "🍱",
          ...product,
        });
      }
      write(KEYS.products, products);
      return delay(product);
    },
    async deleteProduct(id) {
      const products = read(KEYS.products, []).filter((p) => p.id !== id);
      write(KEYS.products, products);
      return delay({ ok: true });
    },
    async getOrders() {
      return delay(read(KEYS.orders, []).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    },
    async getOrder(idOrCode) {
      const orders = read(KEYS.orders, []);
      const found = orders.find((o) => o.id === idOrCode || o.code === idOrCode);
      if (!found) fail("Pedido não encontrado", 404);
      return delay(found);
    },
    async createOrder(payload) {
      const products = read(KEYS.products, []);
      const settings = read(KEYS.settings, SEED_SETTINGS);
      if (!settings.open) fail("A cantina está fechada para pedidos no momento.");

      if (!payload.items?.length) fail("Escolha pelo menos um lanche.");

      const items = payload.items.map((item) => {
        const product = products.find((p) => p.id === item.productId);
        if (!product || !product.active) fail("Um dos lanches não está disponível.");
        if (item.qty > product.stock) fail(`Estoque insuficiente: ${product.name}.`);
        if (item.qty > product.maxPerOrder) fail(`Limite por pedido excedido: ${product.name}.`);
        product.stock -= item.qty;
        return {
          productId: product.id,
          name: product.name,
          qty: item.qty,
          price: product.price,
        };
      });

      const order = {
        id: window.RecreioUtils.uid("o"),
        code: window.RecreioUtils.orderCode(),
        createdAt: new Date().toISOString(),
        status: "aguardando",
        paymentMethod: payload.paymentMethod,
        paymentStatus: payload.paymentMethod === "pix" ? "a_confirmar" : "na_retirada",
        recessSlot: payload.recessSlot,
        student: payload.student,
        items,
        total: items.reduce((sum, i) => sum + i.qty * i.price, 0),
      };

      write(KEYS.products, products);
      const orders = read(KEYS.orders, []);
      orders.unshift(order);
      write(KEYS.orders, orders);
      return delay(order, 320);
    },
    async updateOrder(id, patch) {
      const orders = read(KEYS.orders, []);
      const idx = orders.findIndex((o) => o.id === id);
      if (idx < 0) fail("Pedido não encontrado", 404);
      orders[idx] = { ...orders[idx], ...patch };
      write(KEYS.orders, orders);
      return delay(orders[idx]);
    },
    async getDashboard() {
      const orders = read(KEYS.orders, []);
      const products = read(KEYS.products, []);
      const today = window.RecreioUtils.todayISO();
      const confirmed = orders.filter((o) => !["aguardando", "cancelado"].includes(o.status));
      const todayOrders = confirmed.filter((o) => o.createdAt.slice(0, 10) === today);
      const sold = {};
      confirmed.forEach((o) => {
        o.items.forEach((i) => {
          sold[i.productId] = (sold[i.productId] || 0) + i.qty;
        });
      });
      const ranking = products
        .map((p) => ({
          id: p.id,
          name: p.name,
          emoji: p.emoji,
          qty: sold[p.id] || 0,
          revenue: (sold[p.id] || 0) * p.price,
        }))
        .sort((a, b) => b.qty - a.qty);

      return delay({
        todayOrders: todayOrders.length,
        todayRevenue: todayOrders.reduce((s, o) => s + o.total, 0),
        pending: orders.filter((o) => ["recebido", "preparando", "pronto"].includes(o.status)).length,
        lowStock: products.filter((p) => p.active && p.stock <= 8),
        ranking,
        byStatus: ["aguardando", "recebido", "preparando", "pronto", "retirado", "cancelado"].map((status) => ({
          status,
          count: orders.filter((o) => o.status === status).length,
        })),
        byPayment: ["pix", "dinheiro", "cartao"].map((method) => ({
          method,
          count: orders.filter((o) => o.paymentMethod === method).length,
          total: orders
            .filter((o) => o.paymentMethod === method)
            .reduce((s, o) => s + o.total, 0),
        })),
      });
    },
    async getSettings() {
      return delay(read(KEYS.settings, SEED_SETTINGS));
    },
    async saveSettings(settings) {
      const current = read(KEYS.settings, SEED_SETTINGS);
      const next = { ...current, ...settings };
      write(KEYS.settings, next);
      return delay(next);
    },
    async login(email, password) {
      if (email === "admin@recreio.escola" && password === "admin123") {
        const session = {
          token: "mock-token-admin",
          user: { name: "Cantina", role: "admin", email },
        };
        write(KEYS.session, session);
        return delay(session);
      }
      fail("E-mail ou senha inválidos.", 401);
    },
    async session() {
      return delay(read(KEYS.session, null));
    },
    async logout() {
      localStorage.removeItem(KEYS.session);
      return delay({ ok: true });
    },
    resetDemo() {
      localStorage.removeItem(KEYS.products);
      localStorage.removeItem(KEYS.orders);
      localStorage.removeItem(KEYS.settings);
      seed();
    },
  };
})();