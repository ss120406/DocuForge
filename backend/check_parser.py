
from app.analyzer.parser import extract_endpoints
from app.analyzer.parser import extract_endpoints, extract_models

file_path = "../sample_repo/main.py"

endpoints = extract_endpoints(file_path)

for endpoint in endpoints:
    print(endpoint)

print("\nExtracted Models:")

with open("../sample_repo/main.py", "r", encoding="utf-8") as file:
    source_code = file.read()

models = extract_models(source_code)

print(models)
