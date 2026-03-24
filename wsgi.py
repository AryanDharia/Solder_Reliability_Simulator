"""WSGI entry-point for PythonAnywhere.

PythonAnywhere only supports WSGI, so we wrap the FastAPI (ASGI) app
using the a2wsgi adapter.
"""

from a2wsgi import ASGIMiddleware

from app.main import app as fastapi_app

application = ASGIMiddleware(fastapi_app)
