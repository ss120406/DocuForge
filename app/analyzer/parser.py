
import ast


def extract_endpoints_from_source(source_code):

    syntax_tree = ast.parse(source_code)

    endpoints = []

    for node in ast.walk(syntax_tree):

        if isinstance(node, ast.FunctionDef):

            for decorator in node.decorator_list:

                if not isinstance(decorator, ast.Call):
                    continue

                if not isinstance(decorator.func, ast.Attribute):
                    continue

                method = decorator.func.attr.upper()

                supported_methods = [
                    "GET", "POST", "PUT", "PATCH", "DELETE"
                ]

                if method not in supported_methods:
                    continue

                if len(decorator.args) == 0:
                    continue

                route = decorator.args[0]

                if not isinstance(route, ast.Constant):
                    continue

                endpoints.append({
                    "method": method,
                    "path": route.value,
                    "function": node.name,
                    "description": ast.get_docstring(node)
                })

    return endpoints


def extract_endpoints(file_path):

    with open(file_path, "r", encoding="utf-8") as file:
        source_code = file.read()

    return extract_endpoints_from_source(source_code)
