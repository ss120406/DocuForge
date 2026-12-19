
from app.analyzer.parser import extract_endpoints

file_path = "../sample_repo/main.py"

endpoints = extract_endpoints(file_path)

for endpoint in endpoints:
    print(endpoint)
