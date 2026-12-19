
from app.analyzer.parser import (
    extract_endpoints_from_source,
    extract_models
)


sample_code = """
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()

class User(BaseModel):
    name: str
    age: int

@app.get("/users/{user_id}")
def get_user(user_id: int) -> dict:
    return {
        "user_id": user_id,
        "message": "User found"
    }

@app.post("/users")
def create_user(user: User) -> dict:
    return {"message": "User created"}
"""


def test_endpoint_extraction():
    endpoints = extract_endpoints_from_source(sample_code)

    assert len(endpoints) == 2
    assert endpoints[0]["method"] == "GET"
    assert endpoints[0]["path"] == "/users/{user_id}"


def test_path_parameter_extraction():
    endpoints = extract_endpoints_from_source(sample_code)

    parameters = endpoints[0]["path_parameters"]

    assert parameters[0]["name"] == "user_id"
    assert parameters[0]["type"] == "int"


def test_response_schema_extraction():
    endpoints = extract_endpoints_from_source(sample_code)

    response = endpoints[0]["response_schema"]

    assert response["user_id"] == "int"
    assert response["message"] == "str"


def test_pydantic_model_extraction():
    models = extract_models(sample_code)

    assert "User" in models
    assert models["User"] == [
        {"name": "name", "type": "str"},
        {"name": "age", "type": "int"}
    ]


def test_query_parameter_extraction():
    endpoints = extract_endpoints_from_source(sample_code)

    # Add a query parameter endpoint to the test source
    query_code = """
@app.get("/products")
def get_products(category: str, limit: int = 10):
    return {"category": category, "limit": limit}
"""

    endpoints = extract_endpoints_from_source(
        sample_code + query_code
    )

    product_endpoint = endpoints[-1]
    parameters = product_endpoint["query_parameters"]

    assert parameters[0]["name"] == "category"
    assert parameters[0]["required"] is True

    assert parameters[1]["name"] == "limit"
    assert parameters[1]["required"] is False
    assert parameters[1]["default"] == 10


def test_request_body_linking():
    endpoints = extract_endpoints_from_source(sample_code)

    create_endpoint = endpoints[1]

    assert create_endpoint["body_parameters"][0]["type"] == "User"

    assert create_endpoint["request_body_schema"]["User"] == [
        {"name": "name", "type": "str"},
        {"name": "age", "type": "int"}
    ]


def test_invalid_python_syntax():
    import pytest

    invalid_code = """
    def broken_function(
    """

    with pytest.raises(SyntaxError):
        extract_endpoints_from_source(invalid_code)

def test_missing_return_annotation():
    code = """
@app.get("/health")
def health_check():
    return {"status": "healthy"}
"""

    endpoints = extract_endpoints_from_source(code)

    assert endpoints[0]["response_type"] == "unknown"
    assert endpoints[0]["response_schema"] == {
        "status": "str"
    }

def test_router_prefix_extraction():

    source_code = '''
from fastapi import APIRouter

router = APIRouter(prefix="/api/v1")

@router.get("/orders")
def get_orders():
    """Retrieve all orders."""
    return {"message": "Orders retrieved"}
'''

    endpoints = extract_endpoints_from_source(source_code)

    assert len(endpoints) == 1
    assert endpoints[0]["path"] == "/api/v1/orders"
    assert endpoints[0]["method"] == "GET"

def test_include_router_prefix():

    source_code = '''
from fastapi import FastAPI, APIRouter

app = FastAPI()

router = APIRouter(prefix="/api/v1")

@router.get("/orders")
def get_orders():
    """Retrieve all orders."""
    return {"message": "Orders retrieved"}

app.include_router(router, prefix="/v2")
'''

    endpoints = extract_endpoints_from_source(source_code)

    assert len(endpoints) == 1
    assert endpoints[0]["method"] == "GET"
    assert endpoints[0]["path"] == "/v2/api/v1/orders"    