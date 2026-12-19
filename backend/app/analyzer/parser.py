
import ast


def get_parameter_type(argument):
    if argument is None:
        return "unknown"

    if isinstance(argument, ast.arg):
        if argument.annotation is None:
            return "unknown"

        return ast.unparse(argument.annotation)

    return ast.unparse(argument)


def infer_expression_type(value, parameter_types=None, models=None):
    if parameter_types is None:
        parameter_types = {}

    if models is None:
        models = {}

    if isinstance(value, ast.Constant):
        return type(value.value).__name__

    if isinstance(value, ast.Dict):
        return "dict"

    if isinstance(value, ast.List):
        return "list"

    if isinstance(value, ast.Tuple):
        return "tuple"

    if isinstance(value, ast.Set):
        return "set"

    if isinstance(value, ast.Name):
        return parameter_types.get(value.id, "unknown")

    if isinstance(value, ast.Attribute):

        if isinstance(value.value, ast.Name):

            object_name = value.value.id
            object_type = parameter_types.get(object_name)

            if object_type in models:

                for field in models[object_type]:

                    if field["name"] == value.attr:
                        return field["type"]

        return "unknown"

    if isinstance(value, ast.Call):
        if isinstance(value.func, ast.Name):
            return value.func.id

    return "unknown"


def extract_function_parameters(function_node, route_path):

    path_parameters = []
    query_parameters = []
    body_parameters = []

    function_arguments = function_node.args.args
    defaults = function_node.args.defaults

    default_start = len(function_arguments) - len(defaults)

    route_parts = route_path.split("/")
    path_parameter_names = []

    for part in route_parts:
        if part.startswith("{") and part.endswith("}"):
            path_parameter_names.append(part[1:-1])

    for index, argument in enumerate(function_arguments):

        if argument.arg in ["self", "cls"]:
            continue

        parameter_type = get_parameter_type(argument)

        default_value = None
        required = True

        if index >= default_start:
            default_node = defaults[index - default_start]

            if isinstance(default_node, ast.Constant):
                default_value = default_node.value

            required = False

        if is_request_body_parameter(argument):
            body_parameters.append({
                "name": argument.arg,
                "type": parameter_type
            })
            continue

        parameter = {
            "name": argument.arg,
            "type": parameter_type,
            "required": required,
            "default": default_value
        }

        if argument.arg in path_parameter_names:
            path_parameters.append(parameter)
        else:
            query_parameters.append(parameter)

    return path_parameters, query_parameters, body_parameters


def extract_response_schema(function_node, models=None):

    if models is None:
        models = {}

    parameter_types = {}

    for argument in function_node.args.args:
        if argument.annotation is not None:
            parameter_types[argument.arg] = ast.unparse(
                argument.annotation
            )          

    response_fields = {}

    for statement in function_node.body:

        if isinstance(statement, ast.Return):

            if isinstance(statement.value, ast.Dict):

                for key, value in zip(
                    statement.value.keys,
                    statement.value.values
                ):

                    if isinstance(key, ast.Constant):
                        field_name = key.value

                        field_type = infer_expression_type(
                            value,
                            parameter_types,
                            models
                        )

                        response_fields[field_name] = field_type

                return response_fields

    return response_fields


def extract_router_prefixes(syntax_tree):

    router_prefixes = {}

    for node in ast.walk(syntax_tree):

        if not isinstance(node, ast.Assign):
            continue

        if not isinstance(node.value, ast.Call):
            continue

        if not isinstance(node.value.func, ast.Name):
            continue

        if node.value.func.id != "APIRouter":
            continue

        router_name = None

        for target in node.targets:
            if isinstance(target, ast.Name):
                router_name = target.id

        if router_name is None:
            continue

        prefix = ""

        for keyword in node.value.keywords:
            if keyword.arg == "prefix":
                if isinstance(keyword.value, ast.Constant):
                    prefix = keyword.value.value

        router_prefixes[router_name] = prefix

    return router_prefixes


def extract_include_router_prefixes(syntax_tree):

    include_prefixes = {}

    for node in ast.walk(syntax_tree):

        if not isinstance(node, ast.Expr):
            continue

        call = node.value

        if not isinstance(call, ast.Call):
            continue

        if not isinstance(call.func, ast.Attribute):
            continue

        if call.func.attr != "include_router":
            continue

        if len(call.args) == 0:
            continue

        router_argument = call.args[0]

        if not isinstance(router_argument, ast.Name):
            continue

        router_name = router_argument.id
        prefix = ""

        for keyword in call.keywords:
            if keyword.arg == "prefix":
                if isinstance(keyword.value, ast.Constant):
                    prefix = keyword.value.value

        include_prefixes[router_name] = prefix

    return include_prefixes


def extract_endpoints_from_source(source_code):

    syntax_tree = ast.parse(source_code)
    models = extract_models(source_code)

    router_prefixes = extract_router_prefixes(syntax_tree)
    include_prefixes = extract_include_router_prefixes(syntax_tree)

    endpoints = []

    for node in ast.walk(syntax_tree):

        if not isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            continue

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

            route_path = route.value

            router_name = None

            if isinstance(decorator.func.value, ast.Name):
                router_name = decorator.func.value.id

            router_prefix = router_prefixes.get(router_name, "")
            include_prefix = include_prefixes.get(router_name, "")

            route_path = (
                include_prefix.rstrip("/")
                + "/"
                + router_prefix.strip("/")
                + "/"
                + route_path.lstrip("/")
            )

            route_path = "/" + route_path.strip("/")

            path_parameters, query_parameters, body_parameters = (
                extract_function_parameters(node, route_path)
            )

            parameter_types = {}

            for argument in node.args.args:
                if argument.annotation is not None:
                    parameter_types[argument.arg] = ast.unparse(
                        argument.annotation
                    )

            response_type = (
                get_parameter_type(node.returns)
                if node.returns is not None
                else "unknown"
            )

            endpoint = {
                "method": method,
                "path": route_path,
                "function": node.name,
                "description": ast.get_docstring(node),
                "path_parameters": path_parameters,
                "query_parameters": query_parameters,
                "body_parameters": body_parameters,
                "request_body_schema": {
                    parameter["type"]: models.get(
                        parameter["type"], []
                    )
                    for parameter in body_parameters
                },
                "response_type": response_type,
                "response_schema": extract_response_schema(
                    node,
                    models
                )
            }

            endpoints.append(endpoint)

    return endpoints


def extract_endpoints(file_path):

    with open(file_path, "r", encoding="utf-8") as file:
        source_code = file.read()

    return extract_endpoints_from_source(source_code)


def is_request_body_parameter(argument):

    if argument.annotation is None:
        return False

    annotation = argument.annotation

    if isinstance(annotation, ast.Name):
        simple_types = ["int", "str", "float", "bool"]

        if annotation.id in simple_types:
            return False

        return True

    return False


def extract_models(source_code):

    syntax_tree = ast.parse(source_code)
    models = {}

    for node in ast.walk(syntax_tree):

        if isinstance(node, ast.ClassDef):

            is_model = False

            for base in node.bases:
                if isinstance(base, ast.Name) and base.id == "BaseModel":
                    is_model = True

            if not is_model:
                continue

            fields = []

            for item in node.body:

                if isinstance(item, ast.AnnAssign):

                    if isinstance(item.target, ast.Name):
                        field = {
                            "name": item.target.id,
                            "type": ast.unparse(item.annotation)
                        }

                        fields.append(field)

            models[node.name] = fields

    return models
