class SubmissionNotFoundError(Exception):
    pass


class RecognitionNotFoundError(Exception):
    pass


class ModuleExistsError(Exception):
    pass


class LLMLimitError(Exception):
    """Raised when the upstream LLM reports a rate/usage limit."""
    pass
