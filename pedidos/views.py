import json, secrets
from decimal import Decimal
from functools import wraps
from django.contrib.auth import authenticate, get_user_model
from django.core import signing
from django.db import transaction
from django.db.models import F
from django.http import JsonResponse
from django.utils import timezone
from .models import Product, Order, Config

SERIES = ["Educação Infantil", *[f"{n}º ano" for n in range(1, 10)], *[f"{n}ª série EM" for n in range(1, 4)]]
STATUS = ["aguardando", "recebido", "preparando", "pronto", "retirado", "cancelado"]
PAY = ["pix", "dinheiro", "cartao"]
DEFAULTS = {"schoolName": "Colégio IEST", "pixKey": "", "pixName": "Cantina", "pixCity": "MADALENA",
            "whatsapp": "", "recessSlots": ["Intervalo manhã (8h40)"], "cutoff": "08:30", "open": True}

class Fail(Exception):
    def __init__(self, msg, status=400):
        self.msg, self.status = msg, status

def reply(data, status=200):
    return JsonResponse(data, safe=False, status=status)

def user_of(request):
    try:
        token = request.headers.get("Authorization", "").removeprefix("Bearer ")
        pk = signing.loads(token, max_age=43200)
        return get_user_model().objects.filter(pk=pk, is_staff=True, is_active=True).first()
    except signing.BadSignature:
        return None

def api(view):
    @wraps(view)
    def wrapper(request, *args, **kwargs):
        try:
            body = json.loads(request.body or "{}")
            return view(request, body, *args, **kwargs)
        except Fail as e:
            return reply({"detail": e.msg}, e.status)
        except (ValueError, KeyError, TypeError, AttributeError, ArithmeticError):
            return reply({"detail": "Dados inválidos."}, 400)
    return wrapper

def need_admin(request):
    if not user_of(request):
        raise Fail("Faça login novamente.", 401)

def current():
    row = Config.objects.filter(pk=1).first()
    return {**DEFAULTS, **(row.data if row else {})}

def accepting(cfg):
    return cfg["open"] and timezone.localtime().strftime("%H:%M") <= cfg["cutoff"]

def save_product(p, b):
    p.name, p.category = b["name"].strip(), b["category"]
    p.description, p.emoji = b.get("description", ""), b.get("emoji") or "🍱"
    p.price = Decimal(str(b["price"]))
    p.stock, p.max_per_order = int(b["stock"]), int(b["maxPerOrder"])
    p.active = bool(b["active"])
    if not p.name or p.price < 0 or p.stock < 0 or p.max_per_order < 1:
        raise Fail("Confira os dados do lanche.")
    p.save()
    return reply(p.data())

@api
def products(request, body):
    if request.method == "POST":
        need_admin(request)
        return save_product(Product(), body)
    qs = Product.objects.order_by("category", "name")
    if not user_of(request):
        qs = qs.filter(active=True)
    return reply([p.data() for p in qs])

@api
def product(request, body, pk):
    need_admin(request)
    p = Product.objects.filter(pk=pk).first()
    if not p:
        raise Fail("Lanche não encontrado.", 404)
    if request.method == "DELETE":
        p.delete()
        return reply({"ok": True})
    if request.method == "PUT":
        return save_product(p, body)
    raise Fail("Método não permitido.", 405)

@transaction.atomic
def create_order(b):
    cfg = current()
    if not accepting(cfg):
        raise Fail(f"Pedidos encerrados. O limite é {cfg['cutoff']}.")
    s, method = b["student"], b["paymentMethod"]
    name = s["name"].strip()[:80]
    if not name or s["series"] not in SERIES or method not in PAY or b["recessSlot"] not in cfg["recessSlots"]:
        raise Fail("Confira os dados do pedido.")
    wanted = {}
    for i in b["items"]:
        qty = int(i["qty"])
        if qty < 1:
            raise Fail("Quantidade inválida.")
        wanted[int(i["productId"])] = wanted.get(int(i["productId"]), 0) + qty
    if not wanted:
        raise Fail("Escolha pelo menos um lanche.")
    items, total = [], Decimal(0)
    for pk, qty in wanted.items():
        p = Product.objects.filter(pk=pk, active=True).first()
        if not p or qty > p.max_per_order:
            raise Fail("Lanche indisponível ou acima do limite.")
        # baixa atômica: só desconta se ainda houver estoque
        if not Product.objects.filter(pk=pk, stock__gte=qty).update(stock=F("stock") - qty):
            raise Fail(f"Estoque insuficiente: {p.name}.")
        items.append({"productId": str(pk), "name": p.name, "qty": qty, "price": float(p.price)})
        total += p.price * qty
    return Order.objects.create(
        code=f"RC-{secrets.token_hex(3).upper()}", payment_method=method,
        payment_status="a_confirmar" if method == "pix" else "na_retirada", recess=b["recessSlot"],
        student={"name": name, "series": s["series"], "notes": s.get("notes", "").strip()[:300]},
        items=items, total=total)

@api
def orders(request, body):
    if request.method == "POST":
        return reply(create_order(body).data(), 201)
    need_admin(request)
    return reply([o.data() for o in Order.objects.order_by("-created")[:300]])

@api
def order(request, body, key):
    if request.method == "GET":  # público: somente pelo código
        o = Order.objects.filter(code=key.upper()).first()
        if not o:
            raise Fail("Pedido não encontrado.", 404)
        return reply(o.data())
    need_admin(request)
    if request.method != "PATCH":
        raise Fail("Método não permitido.", 405)
    with transaction.atomic():
        o = Order.objects.filter(pk=int(key)).first()
        if not o:
            raise Fail("Pedido não encontrado.", 404)
        new = body.get("status", o.status)
        if new not in STATUS or (o.status == "cancelado" and new != "cancelado"):
            raise Fail("Mudança de status não permitida.")
        if new == "cancelado" and o.status != "cancelado":
            for i in o.items:  # devolve o estoque
                Product.objects.filter(pk=i["productId"]).update(stock=F("stock") + i["qty"])
        o.status = new
        if body.get("paymentStatus") == "pago":
            o.payment_status = "pago"
        o.save()
    return reply(o.data())

@api
def dashboard(request, body):
    need_admin(request)
    all_orders = list(Order.objects.filter(created__date=timezone.localdate()))
    ok = [o for o in all_orders if o.status not in ("aguardando", "cancelado")]
    sold = {}
    for o in ok:
        for i in o.items:
            r = sold.setdefault(i["productId"], {"name": i["name"], "emoji": "🍽️", "qty": 0, "revenue": 0})
            r["qty"] += i["qty"]
            r["revenue"] += i["qty"] * i["price"]
    valid = [o for o in all_orders if o.status != "cancelado"]
    return reply({
        "todayOrders": len(ok), "todayRevenue": float(sum(o.total for o in ok)),
        "pending": sum(o.status in ("recebido", "preparando", "pronto") for o in all_orders),
        "lowStock": [p.data() for p in Product.objects.filter(active=True, stock__lte=8)],
        "ranking": sorted(sold.values(), key=lambda r: -r["qty"]),
        "byStatus": [{"status": s, "count": sum(o.status == s for o in all_orders)} for s in STATUS],
        "byPayment": [{"method": m, "count": sum(o.payment_method == m for o in valid),
                       "total": float(sum(o.total for o in valid if o.payment_method == m))} for m in PAY]})

@api
def config(request, body):
    cfg = current()
    if request.method == "PUT":
        need_admin(request)
        cfg.update({k: v for k, v in body.items() if k in DEFAULTS})
        h, m = map(int, cfg["cutoff"].split(":")[:2])
        cfg["cutoff"] = f"{h:02}:{m:02}"
        Config.objects.update_or_create(pk=1, defaults={"data": cfg})
    elif not user_of(request):
        cfg["open"] = accepting(cfg)
    return reply(cfg)

@api
def login(request, body):
    user = authenticate(username=body.get("email"), password=body.get("password"))
    if request.method != "POST" or not user or not user.is_staff:
        raise Fail("E-mail ou senha inválidos.", 401)
    return reply({"token": signing.dumps(user.pk), "user": {"email": user.username}})

@api
def session(request, body):
    u = user_of(request)
    return reply({"user": {"email": u.username}} if u else None)

@api
def logout(request, body):
    return reply({"ok": True})