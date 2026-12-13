# Cantina IEST

    python3 -m venv .venv
    source .venv/bin/activate        # Windows: .venv\Scripts\activate
    pip install -r requirements.txt
    python manage.py makemigrations pedidos
    python manage.py migrate
    python manage.py createsuperuser --username voce@email.com
    python manage.py runserver

Abra http://localhost:8000. No login da cantina, use o e-mail informado em --username.
Depois entre em Configurações (chave Pix e WhatsApp) e cadastre os lanches.

Em produção: defina SECRET_KEY, DEBUG=0 e ALLOWED_HOSTS, use HTTPS e um servidor como o Gunicorn.