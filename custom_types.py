import typing

# Class to hold comparison results
class ComparisonResult(typing.TypedDict):
    overlap_percentage: int
    matched_topics: list[str]
    missing_topics: list[str]
    justification: str