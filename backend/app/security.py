from fastapi import Security
from fastapi.security import HTTPBearer

# Documents that a route needs a login. The login task replaces this with a real check of the
# token and the role. Until then, the routes using it only answer 501.
login_required = Security(HTTPBearer(auto_error=False, scheme_name="Login token"))
