
from fastapi import FastAPI, UploadFile, File, HTTPException
from app.analyzer.parser import extract_endpoints_from_source
from app.database import engine, Base
from app import models
from app.database import SessionLocal
from app.services.database_service import save_documentation
from fastapi import Depends
from app.database import get_db
from fastapi.middleware.cors import CORSMiddleware

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="API Documentation Generator",
    description="Automatically analyse Python FastAPI repositories",
    version="0.1.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://docu-forge-six.vercel.app",
    ],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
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

    try:
        endpoints = extract_endpoints_from_source(source_code)

    except SyntaxError:
        raise HTTPException(
            status_code=400,
            detail="Invalid Python syntax"
        )

    db = SessionLocal()

    try:
        project_id = save_documentation(
            db,
            file.filename,
            endpoints
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to save documentation: {str(error)}"
        )

    finally:
        db.close()

    return {
        "project_id": project_id,
        "filename": file.filename,
        "total_endpoints": len(endpoints),
        "endpoints": endpoints,
        "message": "Documentation generated and saved successfully"
    }


@app.get("/projects/{project_id}")
def get_project(project_id: int, db=Depends(get_db)):

    project = db.query(models.Project).filter(
        models.Project.id == project_id
    ).first()

    if project is None:
        raise HTTPException(
            status_code=404,
            detail="Project not found"
        )

    endpoints = []

    for endpoint in project.endpoints:

        parameters = []

        for parameter in endpoint.parameters:
            parameters.append({
                "name": parameter.name,
                "type": parameter.type,
                "location": parameter.location,
                "required": parameter.required,
                "default": parameter.default_value
            })

        schemas = {}

        for schema in endpoint.schemas:
            schemas[schema.schema_type] = schema.schema_data

        endpoints.append({
            "method": endpoint.method,
            "path": endpoint.path,
            "function": endpoint.function_name,
            "description": endpoint.description,
            "response_type": endpoint.response_type,
            "parameters": parameters,
            "schemas": schemas
        })

    return {
        "project_id": project.id,
        "filename": project.name,
        "created_at": project.created_at,
        "total_endpoints": len(endpoints),
        "endpoints": endpoints
    }

@app.get("/projects")
def get_all_projects(db=Depends(get_db)):

    projects = db.query(models.Project).all()

    result = []

    for project in projects:
        result.append({
            "project_id": project.id,
            "filename": project.name,
            "created_at": project.created_at,
            "total_endpoints": len(project.endpoints)
        })

    return {
        "total_projects": len(result),
        "projects": result
    }