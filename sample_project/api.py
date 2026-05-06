"""sample_project/api.py - FastAPI routes."""
from fastapi import FastAPI, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from auth import AuthManager
from models import User, Product, Order
from db import get_user, list_users
from config import SECRET_KEY
from order_service import create_order, get_order
from product_service import get_product, list_products

app = FastAPI(title="Sample E-Commerce API")
auth_manager = AuthManager(secret_key=SECRET_KEY)
security = HTTPBearer()


def get_current_user(creds: HTTPAuthorizationCredentials = Depends(security)):
    payload = auth_manager.validate_token(creds.credentials)
    return payload["sub"]


@app.post("/auth/login")
def login(username: str, password: str):
    try:
        return auth_manager.login(username, password)
    except ValueError as e:
        raise HTTPException(status_code=401, detail=str(e))


@app.post("/auth/signup")
def signup(username: str, password: str, email: str):
    try:
        return auth_manager.signup(username, password, email)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/users/me")
def me(current_user: str = Depends(get_current_user)):
    return get_user(current_user)


@app.get("/users")
def users(current_user: str = Depends(get_current_user)):
    return list_users()


@app.get("/products")
def products():
    return list_products()


@app.get("/products/{product_id}")
def product(product_id: int):
    p = get_product(product_id)
    if not p:
        raise HTTPException(404, "Product not found")
    return p


@app.post("/orders")
def order(product_id: int, qty: int, current_user: str = Depends(get_current_user)):
    return create_order(current_user, product_id, qty)
