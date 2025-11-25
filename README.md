
## Setup

```bash
# Install dependencies
pip install google-genai

# Set API key
```

## Structure

- `extraction.py` - Extracts structured data from raw text
- `comparison.py` - Semantic comparison logic
- `main.ipynb` - Interactive testing notebook for prompt tuning

## Output Format

```json
{
  "overlap_percentage": 75,
  "matched_topics": ["OOP", "Data Structures"],
  "missing_topics": ["Concurrency"],
  "justification": "Strong coverage of core topics..."
}
```
