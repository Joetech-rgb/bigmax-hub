class InternalSlashMiddleware:
    """Treat /api/x and /api/x/ the same, without redirecting (keeps POST data)."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        p = request.path_info
        if p.startswith("/api/") and not p.endswith("/"):
            request.path_info = p + "/"
            request.path = request.path + "/"
        return self.get_response(request)