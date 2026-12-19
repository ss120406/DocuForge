
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()


# Request model
class Product(BaseModel):
    name: str
    price: float
    category: str


# GET endpoint without parameters
@app.get("/products")
def get_products():
    """Retrieve all products."""
    return {"message": "Products retrieved"}


# GET endpoint with path parameter
@app.get("/products/{product_id}")
def get_product(product_id: int):
    """Retrieve a specific product."""
    return {
        "product_id": product_id,
        "message": "Product retrieved"
    }


# GET endpoint with query parameters
@app.get("/search")
def search_products(keyword: str, limit: int = 10):
    """Search products using a keyword."""
    return {
        "keyword": keyword,
        "limit": limit
    }


# POST endpoint with request body
@app.post("/products")
def create_product(product: Product):
    """Create a new product."""
    return {
        "message": "Product created",
        "name": product.name
    }


# PUT endpoint with path and body parameters
@app.put("/products/{product_id}")
def update_product(product_id: int, product: Product):
    """Update an existing product."""
    return {
        "product_id": product_id,
        "message": "Product updated"
    }


# DELETE endpoint with path parameter
@app.delete("/products/{product_id}")
def delete_product(product_id: int):
    """Delete a product."""
    return {"message": "Product deleted"}
