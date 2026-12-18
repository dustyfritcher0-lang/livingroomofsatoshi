class ApiValidationError(Exception):
    """Raised when a request payload fails validation.

    The API blueprint documents validation failures as a bare JSON array of
    ``{"field": ..., "message": ...}`` objects, so main.py installs an exception
    handler that returns ``errors`` verbatim with a 400 status.
    """

    def __init__(self, errors: list[dict]):
        super().__init__("validation failed")
        self.errors = errors
