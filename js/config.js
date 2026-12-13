/**
 * Configuração do front-end.
 * Quando o back-end Python (Django + Django REST Framework) estiver no ar:
 * 1. Altere API_BASE para a URL da API
 * 2. Defina USE_MOCK como false (nesse caso o mock.js pode ser removido dos HTMLs)
 * 3. As rotas do api.js não usam barra final (ex.: /products). No DRF, use
 *    DefaultRouter(trailing_slash=False), senão o POST/PUT é redirecionado e perde o corpo.
 */
window.RecreioConfig = {
  API_BASE: "/api",
  USE_MOCK: false,
  SCHOOL_NAME: "Colégio IEST",
  STORAGE_PREFIX: "iest_",
  SERIES: [
    "Educação Infantil",
    "1º ano",
    "2º ano",
    "3º ano",
    "4º ano",
    "5º ano",
    "6º ano",
    "7º ano",
    "8º ano",
    "9º ano",
    "1ª série EM",
    "2ª série EM",
    "3ª série EM",
  ],
  CATEGORIES: [
    { id: "salgados", label: "Salgados" },
    { id: "sanduiches", label: "Sanduíches" },
    { id: "doces", label: "Doces" },
    { id: "bebidas", label: "Bebidas" },
    { id: "frutas", label: "Frutas" },
  ],
};