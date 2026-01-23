
import yake
from typing import List, Set

class KeywordExtractionService:
    """Service for extracting keywords from text using YAKE."""
    
    def __init__(self, lan: str = "en", n: int = 2, dedup_lim: float = 0.9, top: int = 20):
        """Initialize YAKE keyword extractor.
        
        Args:
            lan: Language (default "en")
            n: Max N-gram size (default 2)
            dedup_lim: Deduplication threshold (default 0.9)
            top: Number of keywords to extract (default 20)
        """
        self.kw_extractor = yake.KeywordExtractor(
            lan=lan,
            n=n,
            dedupLim=dedup_lim,
            top=top,
            features=None
        )

    def extract_keywords(self, text: str, limit: int = 5) -> List[str]:
        """Extract top keywords from text.
        
        Args:
            text: Input text
            limit: Max keywords to return (default 5)
            
        Returns:
            List of top keywords (lowercase)
        """
        if not text:
            return []
            
        keywords = self.kw_extractor.extract_keywords(text)
        # YAKE returns [(keyword, score), ...] where lower score is better
        # They are already sorted by score (ascending)
        return [kw[0].lower() for kw in keywords[:limit]]
