"""sample_project/order_service.py"""
from db import get_connection
from product_service import get_product
from models import Order
import uuid


def create_order(username: str, product_id: int, qty: int) -> dict:
    product = get_product(product_id)
    if not product:
        raise ValueError("Product not found")
    if product["stock"] < qty:
        raise ValueError("Insufficient stock")
    order_id = str(uuid.uuid4())
    total = product["price"] * qty
    with get_connection() as conn:
        conn.execute(
            "INSERT INTO orders (order_id, username, product_id, qty, total) VALUES (?,?,?,?,?)",
            (order_id, username, product_id, qty, total),
        )
    return {"order_id": order_id, "total": total}


def get_order(order_id: str) -> dict | None:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM orders WHERE order_id=?", (order_id,)).fetchone()
    return dict(row) if row else None
