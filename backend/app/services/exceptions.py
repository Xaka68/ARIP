
# Documentation
"""Custom exceptions for the application services."""



class ModuleExistsError(Exception):
    """Raised when attempting to create a module that already exists."""


class SubmissionNotFoundError(Exception):
    """Raised when a submission cannot be found."""


class RecognitionNotFoundError(Exception):
    """Raised when a recognition entry cannot be found within a submission."""


class UserNotFoundError(Exception):
    """Raised when a user cannot be found."""

class AuthenticationError(Exception):
    """Raised when authentication fails."""    
