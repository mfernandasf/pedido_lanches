/**
 * Cliente HTTP usado pelo front-end.
 * Contratos esperados no back-end Python (Django + Django REST Framework):
 *
 * GET    /api/products
 * POST   /api/products                 (admin)
 * PUT    /api/products/{id}            (admin)
 * DELETE /api/products/{id}            (admin)
 * GET    /api/orders                   (admin)
 * GET    /api/orders/{id ou código}    (o acompanhamento dos pais consulta pelo código)
 * POST   /api/orders                   (público; o pedido nasce com status "aguardando")
 * PATCH  /api/orders/{id}              (admin; ex.: { status, paymentStatus })
 * GET    /api/dashboard                (admin)
 * GET    /api/settings                 (público; inclui whatsapp, pixKey, pixName, pixCity, recessSlots, open)
 * PUT    /api/settings                 (admin)
 * POST   /api/auth/login   { email, password }
 * GET    /api/auth/session
 * POST   /api/auth/logout
 *
 * Erros: o front lê "detail" ou "message" no corpo JSON (o DRF já usa "detail").
 */
window.RecreioAPI = (() => {
  const { API_BASE, USE_MOCK, SERIES, CATEGORIES } = window.RecreioConfig;
  const mock = window.RecreioMock;

  async function request(path, options = {}) {
    const session = JSON.parse(localStorage.getItem(`${window.RecreioConfig.STORAGE_PREFIX}session`) || "null");
    const headers = {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    };
    if (session?.token) headers.Authorization = `Bearer ${session.token}`;

    const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
    if (!res.ok) {
      let message = "Não foi possível concluir a operação.";
      try {
        const body = await res.json();
        message = body.detail || body.message || message;
      } catch {
        /* ignore */
      }
      const error = new Error(message);
      error.status = res.status;
      throw error;
    }
    if (res.status === 204) return null;
    return res.json();
  }

  const seg = encodeURIComponent;

  return {
    series: SERIES,
    categories: CATEGORIES,
    async getProducts() {
      return USE_MOCK ? mock.getProducts() : request("/products");
    },
    async saveProduct(product) {
      if (USE_MOCK) return mock.saveProduct(product);
      if (product.id) {
        return request(`/products/${seg(product.id)}`, {
          method: "PUT",
          body: JSON.stringify(product),
        });
      }
      return request("/products", { method: "POST", body: JSON.stringify(product) });
    },
    async deleteProduct(id) {
      return USE_MOCK ? mock.deleteProduct(id) : request(`/products/${seg(id)}`, { method: "DELETE" });
    },
    async getOrders() {
      return USE_MOCK ? mock.getOrders() : request("/orders");
    },
    async getOrder(id) {
      return USE_MOCK ? mock.getOrder(id) : request(`/orders/${seg(id)}`);
    },
    async createOrder(payload) {
      return USE_MOCK
        ? mock.createOrder(payload)
        : request("/orders", { method: "POST", body: JSON.stringify(payload) });
    },
    async updateOrder(id, patch) {
      return USE_MOCK
        ? mock.updateOrder(id, patch)
        : request(`/orders/${seg(id)}`, { method: "PATCH", body: JSON.stringify(patch) });
    },
    async getDashboard() {
      return USE_MOCK ? mock.getDashboard() : request("/dashboard");
    },
    async getSettings() {
      return USE_MOCK ? mock.getSettings() : request("/settings");
    },
    async saveSettings(settings) {
      return USE_MOCK
        ? mock.saveSettings(settings)
        : request("/settings", { method: "PUT", body: JSON.stringify(settings) });
    },
    async login(email, password) {
      return USE_MOCK
        ? mock.login(email, password)
        : request("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }).then((s) => {
            localStorage.setItem(`${window.RecreioConfig.STORAGE_PREFIX}session`, JSON.stringify(s));
            return s;
          });
    },
    async session() {
      return USE_MOCK ? mock.session() : request("/auth/session");
    },
    async logout() {
      if (USE_MOCK) return mock.logout();
      localStorage.removeItem(`${window.RecreioConfig.STORAGE_PREFIX}session`);
      return null;
    },
  };
})();