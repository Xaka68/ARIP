"""Load default modules from JSON instead of embedding them in Python.

This module exposes `DEFAULT_MODULES` (a list of dicts) so existing
imports (for example `from app.db.default_data import DEFAULT_MODULES`)
continue to work unchanged.
"""

from pathlib import Path
import json

_DATA_FILE = Path(__file__).with_name("default_modules.json")

try:
    with _DATA_FILE.open("r", encoding="utf-8") as _f:
        DEFAULT_MODULES = json.load(_f)
except FileNotFoundError:
    DEFAULT_MODULES = []

