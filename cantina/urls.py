from django.urls import path, re_path
from django.views.static import serve
from django.conf import settings
from pedidos import views as v

FRONT = settings.BASE_DIR / "frontend"
urlpatterns = [
    path("api/products", v.products), path("api/products/<int:pk>", v.product),
    path("api/orders", v.orders), path("api/orders/<str:key>", v.order),
    path("api/dashboard", v.dashboard), path("api/settings", v.config),
    path("api/auth/login", v.login), path("api/auth/session", v.session), path("api/auth/logout", v.logout),
    path("", serve, {"path": "index.html", "document_root": FRONT}),
    re_path(r"^(?P<path>(css|js)/.+|[a-z]+\.html)$", serve, {"document_root": FRONT}),
]