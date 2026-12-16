
from fastapi import FastAPI, UploadFile, File, HTTPException
from app.analyzer.parser import extract_endpoints_from_source

app = FastAPI(
    title="API Documentation Generator",
    description="Automatically analyse Python FastAPI repositories",
    version="0.1.0"
)


@app.get("/")
def home():
    return {
        "message": "API Documentation Generator is running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }


@app.post("/analyze")
async def analyze_file(file: UploadFile = File(...)):

    if not file.filename.endswith(".py"):
        raise HTTPException(
            status_code=400,
            detail="Only Python files are supported"
        )

    content = await file.read()

    try:
        source_code = content.decode("utf-8")
    except UnicodeDecodeError:
        raise HTTPException(
            status_code=400,
            detail="File must contain valid UTF-8 text"
        )

    import ast

    try:
        endpoints = extract_endpoints_from_source(source_code)

    except SyntaxError:
        raise HTTPException(
            status_code=400,
            detail="Invalid Python syntax"
        )

    endpoints = []

    for node in ast.walk(syntax_tree):

        if isinstance(node, ast.FunctionDef):

            for decorator in node.decorator_list:

                if not isinstance(decorator, ast.Call):
                    continue

                if not isinstance(decorator.func, ast.Attribute):
                    continue

                method = decorator.func.attr.upper()

                if method not in ["GET", "POST", "PUT", "PATCH", "DELETE"]:
                    continue

                if len(decorator.args) == 0:
                    continue

                route = decorator.args[0]

                if isinstance(route, ast.Constant):

                    endpoints.append({
                        "method": method,
                        "path": route.value,
                        "function": node.name,
                        "description": ast.get_docstring(node)
                    })

    return {
        "filename": file.filename,
        "total_endpoints": len(endpoints),
        "endpoints": endpoints
    }
