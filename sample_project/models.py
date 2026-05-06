"""sample_project/models.py - Data models."""
from dataclasses import dataclass


@dataclass
class User:
    username: str
    password_hash: str
    email: str
    role: str = "user"


@dataclass
class Product:
    id: int
    name: str
    price: float
    stock: int


@dataclass
class Order:
    order_id: str
    user: User
    items: list
    total: float
    status: str = "pending"
