
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()


class User(BaseModel):
    name: str
    email: str
    age: int


@app.get("/")
def home():
    """Return the home page."""
    return {"message": "Welcome"}


@app.get("/users")
def get_users():
    """Retrieve all users."""
    return [
        {"name": "Sai", "email": "sai@example.com"}
    ]


@app.get("/users/{user_id}")
def get_user(user_id: int) -> dict:
    """Retrieve a specific user."""
    return {
        "user_id": user_id,
        "message": "User retrieved successfully"
    }


@app.get("/products")
def get_products(category: str, limit: int = 10):
    """Retrieve products based on category."""
    return {"category": category, "limit": limit}


@app.post("/users")
def create_user(user: User) -> dict:
    """Create a new user."""
    return {"message": "User created"}


@app.delete("/users/{user_id}")
def delete_user(user_id: int):
    """Delete a user."""
    return {"message": "User deleted"}

from fastapi import APIRouter

router = APIRouter(prefix="/api/v1")

@router.get("/orders")
def get_orders():
    """Retrieve all orders."""
    return {"message": "Orders retrieved"}
app.include_router(router, prefix="/v2")