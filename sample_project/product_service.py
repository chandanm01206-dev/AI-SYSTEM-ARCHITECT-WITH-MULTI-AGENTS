"""sample_project/product_service.py"""
from db import get_connection


def get_product(product_id: int) -> dict | None:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM products WHERE id=?", (product_id,)).fetchone()
    return dict(row) if row else None


def list_products() -> list[dict]:
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM products").fetchall()
    return [dict(r) for r in rows]


def update_stock(product_id: int, delta: int) -> None:
    with get_connection() as conn:
        conn.execute("UPDATE products SET stock=stock+? WHERE id=?", (delta, product_id))
