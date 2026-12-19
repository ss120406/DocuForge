<div align="center">

<img src="banner.svg" alt="DocuForge: Automated API Documentation Generator" width="100%" />

<br />

**Turn FastAPI source code into structured API documentation by reading it, never running it.**

<br />

[![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)](https://react.dev/)
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-D71F00?style=flat-square&logo=sqlalchemy&logoColor=white)](https://www.sqlalchemy.org/)
[![Python AST](https://img.shields.io/badge/Python%20AST-306998?style=flat-square&logo=python&logoColor=FFD43B)](https://docs.python.org/3/library/ast.html)
[![Pytest](https://img.shields.io/badge/Pytest-0A9EDC?style=flat-square&logo=pytest&logoColor=white)](https://docs.pytest.org/)
[![Swagger UI](https://img.shields.io/badge/Swagger%20UI-85EA2D?style=flat-square&logo=swagger&logoColor=black)](https://swagger.io/tools/swagger-ui/)

![Tests](https://img.shields.io/badge/tests-10%20passing-2EA043?style=flat-square)
![Analysis](https://img.shields.io/badge/analysis-static%20AST-2352FF?style=flat-square)

<p>
  <a href="#live-demo">Demo</a> ·
  <a href="#features">Features</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#getting-started">Getting started</a> ·
  <a href="#limitations">Limitations</a> ·
  <a href="#roadmap">Roadmap</a>
</p>

</div>

<br />

| Input | Method | Output | Storage |
|:---:|:---:|:---:|:---:|
| A Python `.py` file | Python AST static analysis | Structured docs and a Markdown export | PostgreSQL |

---

## Live Demo {#live-demo}

**Try DocuForge:** https://docu-forge-six.vercel.app/

Upload a Python FastAPI source file and generate structured API documentation automatically.

## The problem

API documentation has a habit of drifting. An endpoint is added, a parameter changes, a response gains a field, and the reference someone wrote by hand last month quietly stops being true. Writing and maintaining that reference manually is repetitive work, and it is easy to get wrong.

DocuForge starts from the one source that is always correct: the code. Upload a FastAPI Python file and DocuForge reads its syntax tree to extract every route, its parameters, its request models and its response shape. It then presents the result as browsable documentation that you can download as Markdown.

It takes most of the manual work out of documenting an API. Descriptions come from your docstrings, so they are only as good as the docstrings you write.

> [!IMPORTANT]
> **The uploaded application is never executed.** DocuForge parses the file into a syntax tree with Python's built-in [`ast`](https://docs.python.org/3/library/ast.html) module and reads it as data.

---

## See it work

An illustrative example of what goes in and what comes out.

**Input:** a FastAPI file

```python
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()


class User(BaseModel):
    name: str
    email: str
    age: int


@app.get("/users/{user_id}")
def get_user(user_id: int) -> dict:
    """Retrieve a specific user."""
    return {"user_id": user_id, "message": "User found"}


@app.post("/users")
def create_user(user: User) -> dict:
    """Create a new user."""
    return {"message": "User created"}
```

**Output:** an excerpt of the generated Markdown documentation

````markdown
## POST /users

**Function:** create_user

**Description:** Create a new user.

**Response Type:** dict

### Parameters

| Name | Type | Location | Required |
|---|---|---|---|
| user | User | body | Yes |

### REQUEST Schema

```json
{
  "User": [
    { "name": "name", "type": "str" },
    { "name": "email", "type": "str" },
    { "name": "age", "type": "int" }
  ]
}
```

### RESPONSE Schema

```json
{
  "message": "str"
}
```
````

---

## Features

| | Feature | What it does |
|:---:|---|---|
| 01 | **Automatic endpoint detection** | Finds `GET`, `POST`, `PUT`, `PATCH` and `DELETE` endpoints. Extracts each path and function name, and uses the function docstring as the description. |
| 02 | **Parameter extraction** | Identifies path, query and request body parameters, with their types, whether they are required and any available default values. |
| 03 | **Pydantic model detection** | Finds Pydantic `BaseModel` classes, extracts their fields and data types, and uses them to build request body schemas. |
| 04 | **Response schema extraction** | Analyses return statements to extract response fields and their types. Handles simple expressions, including Pydantic model attributes such as `product.name`. |
| 05 | **Router prefix detection** | Supports `APIRouter` prefixes and the prefixes of directly included routers. |
| 06 | **Database storage** | Saves projects, endpoints, parameters and schemas in PostgreSQL through the SQLAlchemy ORM. |
| 07 | **Markdown export** | Generates structured API documentation that you can download as a Markdown file. |
| 08 | **Full-stack interface** | A React frontend for uploading files and exploring the generated documentation, backed by a FastAPI service. Handles invalid Python code and backend connection failures with clear error messages. |

---

## Tech stack

| Layer | Technology | Role in DocuForge |
|---|---|---|
| Frontend | [React](https://react.dev/) with JavaScript, built with [Vite](https://vite.dev/) | File upload and the documentation explorer |
| Backend | [FastAPI](https://fastapi.tiangolo.com/) on [Python](https://www.python.org/) | HTTP API that receives files and serves documentation |
| Analysis | [Python `ast` module](https://docs.python.org/3/library/ast.html) | Static analysis of the uploaded source code |
| Database | [PostgreSQL](https://www.postgresql.org/) with [SQLAlchemy](https://www.sqlalchemy.org/) | Persistent storage of analysis results |
| Testing | [Pytest](https://docs.pytest.org/) | Automated tests for the analyser |
| API exploration | [Swagger UI](https://swagger.io/tools/swagger-ui/) | Interactive backend documentation at `/docs` |

---

## Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend · React"]
        A["Upload .py file"]
        F["Documentation explorer"]
        G["Download Markdown"]
    end

    subgraph Server["Backend · FastAPI"]
        B["POST /analyze"]
        C["Python AST parser<br/>(parser.py)"]
        D["Database service<br/>(SQLAlchemy)"]
        E["GET /projects<br/>GET /projects/{id}"]
    end

    DB[("PostgreSQL")]

    A -->|"multipart upload"| B
    B -->|"source text, never executed"| C
    C -->|"endpoints · parameters<br/>models · response schemas"| D
    D -->|"persist"| DB
    DB -->|"load"| E
    E -->|"JSON"| F
    F --> G
```

<details>
<summary><b>Step by step</b></summary>

<br />

1. The user uploads a `.py` file through the React frontend.
2. The FastAPI backend receives the file.
3. Python's AST analyses the source code.
4. The parser extracts endpoints, parameters, Pydantic models and response schemas.
5. The extracted documentation is saved in PostgreSQL through SQLAlchemy.
6. The generated documentation is displayed in the frontend.
7. The user can download the documentation as a Markdown file.

</details>

---

## API reference

The backend exposes three endpoints. Interactive documentation for the deployed backend is available through [Swagger UI](https://docuforge-backend-kvul.onrender.com/docs).

| Method | Path | Description |
|:---:|---|---|
| `POST` | `/analyze` | Accepts a multipart upload with a `file` field containing a Python `.py` file, analyses it and returns the analysed project information. |
| `GET` | `/projects` | Lists all projects with their ID, filename, creation time and total endpoint count. |
| `GET` | `/projects/{project_id}` | Returns the full documentation for one project, including every endpoint, its parameters and its schemas. |

---

## Project structure

```text
api-documentation-generator/
│
├── backend/
│   ├── app/
│   │   ├── analyzer/
│   │   │   └── parser.py              # AST-based source analysis
│   │   ├── services/
│   │   │   └── database_service.py    # Saving and loading results
│   │   ├── main.py                    # FastAPI application and routes
│   │   ├── database.py                # Database connection
│   │   └── models.py                  # SQLAlchemy models
│   │
│   ├── tests/
│   │   └── test_parser.py
│   ├── check_parser.py
│   ├── requirements.txt
│   └── .env                           # Your database URL (keep out of Git)
│
├── frontend/
│   └── src/
│       ├── App.jsx
│       ├── App.css
│       └── index.css
│
├── sample_repo/
│   ├── main.py                        # Sample APIs to try DocuForge on
│   └── second_test_api.py
│
├── .gitignore
└── README.md
```

---

## Getting started

### Prerequisites

- [Python](https://www.python.org/downloads/) 3.10 or newer
- [Node.js](https://nodejs.org/) and npm
- [PostgreSQL](https://www.postgresql.org/download/)

### 1. Set up the backend

From the repository root:

```bash
python -m venv .venv
source .venv/bin/activate        # On Windows: .venv\Scripts\activate

cd backend
pip install -r requirements.txt
```

### 2. Create the database

Create a PostgreSQL database called `docuforge_db`, for example with `psql`:

```sql
CREATE DATABASE docuforge_db;
```

Then create `backend/.env` and add your connection string:

```env
DATABASE_URL=postgresql+psycopg://postgres:YOUR_PASSWORD@localhost:5432/docuforge_db
```

Replace `YOUR_PASSWORD` with your own PostgreSQL password. You can use any PostgreSQL database for local development; the deployed application uses Neon PostgreSQL.

### 3. Start the backend

```bash
python -m uvicorn app.main:app --reload
```

| Service | URL |
|---|---|
| Backend | `http://127.0.0.1:8000` |
| Swagger UI | `http://127.0.0.1:8000/docs` |

### 4. Start the frontend

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`, then upload a file from `sample_repo/` to generate your first documentation.

---

## Testing

From the `backend` directory:

```bash
python -m pytest -v
```

The test suite currently has **10 passing tests**.

---

## Limitations

DocuForge is an early version, and it is worth being clear about what it does not do yet.

- Only Python `.py` files are supported.
- One Python file is processed per analysis. Uploading a whole repository or several files together is not supported yet.
- Complex dynamic expressions and conditional return paths are only partly handled.
- Complex nested router configurations are not fully supported.
- The response type may be reported as `unknown` when a function has no explicit return annotation, even if its response schema was extracted successfully.

---

## Roadmap

The following improvements are planned.

- [ ] Multi-file and full repository analysis
- [ ] Improved static analysis and response type inference
- [ ] OpenAPI JSON export
- [ ] Docker containerisation
- [x] Cloud deployment (Render, Vercel and Neon)

---

<div align="center">

<sub>DocuForge · Source in, documentation out.</sub>

</div>
