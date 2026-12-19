
from app.models import Project, Endpoint, Parameter, Schema


def save_documentation(db, filename, endpoints):

    try:
        # Create a project record
        project = Project(name=filename)

        db.add(project)
        db.flush()

        # Save each extracted endpoint
        for endpoint_data in endpoints:

            endpoint = Endpoint(
                project_id=project.id,
                method=endpoint_data["method"],
                path=endpoint_data["path"],
                function_name=endpoint_data["function"],
                description=endpoint_data["description"],
                response_type=endpoint_data["response_type"]
            )

            db.add(endpoint)
            db.flush()

            # Save path parameters
            for parameter_data in endpoint_data["path_parameters"]:
                parameter = Parameter(
                    endpoint_id=endpoint.id,
                    name=parameter_data["name"],
                    type=parameter_data["type"],
                    location="path",
                    required=parameter_data["required"],
                    default_value=str(parameter_data["default"])
                    if parameter_data["default"] is not None else None
                )
                db.add(parameter)

            # Save query parameters
            for parameter_data in endpoint_data["query_parameters"]:
                parameter = Parameter(
                    endpoint_id=endpoint.id,
                    name=parameter_data["name"],
                    type=parameter_data["type"],
                    location="query",
                    required=parameter_data["required"],
                    default_value=str(parameter_data["default"])
                    if parameter_data["default"] is not None else None
                )
                db.add(parameter)

            
            # Save request body parameters
            for parameter_data in endpoint_data["body_parameters"]:
                parameter = Parameter(
                    endpoint_id=endpoint.id,
                    name=parameter_data["name"],
                    type=parameter_data["type"],
                    location="body",
                    required=parameter_data.get("required", True),
                    default_value=None
                )
                db.add(parameter)


            # Save request body schema
            request_schema = endpoint_data["request_body_schema"]

            if request_schema:
                schema = Schema(
                    endpoint_id=endpoint.id,
                    schema_type="request",
                    schema_data=request_schema
                )
                db.add(schema)

            # Save response schema
            response_schema = endpoint_data["response_schema"]

            if response_schema:
                schema = Schema(
                    endpoint_id=endpoint.id,
                    schema_type="response",
                    schema_data=response_schema
                )
                db.add(schema)

        # Commit all records together
        db.commit()

        return project.id

    except Exception:
        db.rollback()
        raise
