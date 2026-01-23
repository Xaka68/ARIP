from langchain_core.output_parsers import PydanticOutputParser
from pydantic import BaseModel
from typing import Optional

class ContentAndOutcomes(BaseModel):
    """Lightweight extraction for RAG query."""
    content: Optional[str] = None
    intended_learning_outcomes: Optional[str] = None

parser = PydanticOutputParser(pydantic_object=ContentAndOutcomes)
print(parser.get_format_instructions())
