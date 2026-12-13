from django.db import models

class Product(models.Model):
    name = models.CharField(max_length=80)
    description = models.CharField(max_length=200, blank=True)
    category = models.CharField(max_length=20)
    emoji = models.CharField(max_length=8, default="🍱")
    price = models.DecimalField(max_digits=7, decimal_places=2)
    stock = models.PositiveIntegerField(default=0)
    max_per_order = models.PositiveIntegerField(default=5)
    active = models.BooleanField(default=True)

    def data(self):
        return {"id": str(self.pk), "name": self.name, "description": self.description,
                "category": self.category, "emoji": self.emoji, "price": float(self.price),
                "stock": self.stock, "maxPerOrder": self.max_per_order, "active": self.active}

class Order(models.Model):
    code = models.CharField(max_length=12, unique=True)
    created = models.DateTimeField(auto_now_add=True)
    status = models.CharField(max_length=12, default="aguardando")
    payment_method = models.CharField(max_length=10)
    payment_status = models.CharField(max_length=12)
    recess = models.CharField(max_length=60)
    student = models.JSONField()
    items = models.JSONField()
    total = models.DecimalField(max_digits=8, decimal_places=2)

    def data(self):
        return {"id": str(self.pk), "code": self.code, "createdAt": self.created.isoformat(),
                "status": self.status, "paymentMethod": self.payment_method,
                "paymentStatus": self.payment_status, "recessSlot": self.recess,
                "student": self.student, "items": self.items, "total": float(self.total)}

class Config(models.Model):
    data = models.JSONField(default=dict)