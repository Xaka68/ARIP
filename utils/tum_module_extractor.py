import fitz
import re
import json
from typing import List, Dict, Tuple, Optional

# ---------------------------------------------------------------------------
# 1) Text extraction
# ---------------------------------------------------------------------------


def extract_pdf_text(pdf_path: str) -> str:
    """
    Extracts text from a PDF using PyMuPDF.
    Returns one big string with page separators.
    """
    pages_text = []
    with fitz.open(pdf_path) as doc:
        for page in doc:
            pages_text.append(page.get_text("text"))
    return "\n".join(pages_text)


# ---------------------------------------------------------------------------
# 2) Cleaning helpers
# ---------------------------------------------------------------------------

def clean_text(text: str) -> str:
    """
    Remove headers/footers and normalize whitespace a bit,
    but do NOT aggressively change the text content.
    """
    # Remove obvious catalog footer/header patterns
    patterns_to_remove = [
        r"Module Catalog of the study program .*",   # header/footer lines
        r"Generated on \d{2}\.\d{2}\.\d{4}.*",      # generation date line
        # page counters like '34 of 480'
        r"\d{1,4} of \d{1,4}",
        r"campus\.tum\.de.*",                      # footer links
        r"https?://campus\.tum\.de/.*",
        r"https?://www\.tum\.de/.*",
        r"www\.tum\.de/.*",
    ]
    for pat in patterns_to_remove:
        text = re.sub(pat, "", text)

    text = re.sub(r"(\w+)-\n(\w+)", r"\1-\2", text)

    # Normalize multiple blank lines (3+ -> 2)
    text = re.sub(r"\n{3,}", "\n\n", text)

    return text.strip()


# ---------------------------------------------------------------------------
# 3) Split into module blocks *with* area information
# ---------------------------------------------------------------------------

# More general module code pattern:
# - Uppercase letters and digits, at least 3 digits at the end, then colon.
#   Example matches: INHN0015:, CITHN10001:, MGTHN0057:
MODULE_CODE_REGEX = r"^[A-Z]{2,}[A-Za-z0-9_]*\d+[A-Za-z0-9_]*:\s"

MODULE_END_MARKER = "For further information in this module, please click"


def infer_area_for_module(lines: List[str], module_desc_idx: int) -> Optional[str]:
    """
    Look upwards from a 'Module Description' line and try to find an area header.
    Heuristic:
    - Area header lines contain a '|' (English | German),
    - Do NOT match the module code regex,
    - Are above the 'Module Description' and not too far away.
    We join adjacent non-empty lines around the first hit.
    """
    search_limit = 20  # don't look arbitrarily far up

    k = module_desc_idx - 1
    while k >= 0 and module_desc_idx - k <= search_limit:
        txt = lines[k].strip()

        # skip empty lines
        if not txt:
            k -= 1
            continue

        # if we hit a module code or another 'Module Description',
        # we assume there is NO new area for this module
        if txt == "Module Description" or re.match(MODULE_CODE_REGEX, txt):
            return None

        # candidate: contains '|' and is not a code line
        if "|" in txt and not re.match(MODULE_CODE_REGEX, txt):
            # start area with this line
            area_lines = [txt]

            # expand downwards (until just before 'Module Description')
            d = k + 1
            while d < module_desc_idx:
                t2 = lines[d].strip()
                if (
                    not t2
                    or t2 == "Module Description"
                    or re.match(MODULE_CODE_REGEX, t2)
                ):
                    break
                area_lines.append(t2)
                d += 1

            return " ".join(area_lines)

        k -= 1

    return None


def split_into_modules_with_area(text: str) -> List[Tuple[str, Optional[str]]]:
    """
    Walks through the full text line by line and returns a list of
    (module_block_text, area_line_string).

    - Ignore TOC etc. automatically because we only open a module when
      we see: "Module Description" + a following module code line.
    - Track current area (e.g. "Required Modules Informatics | Pflichtmodule Informatik").
    - Area lines can appear:
        * before the first module
        * between groups of modules
      If an area line appears while a module is "open", we close that module
      BEFORE we start the new area.
    - A module starts at the line containing the module code (e.g. "INHN0015: ..."),
      right after a "Module Description".
    - A module ends when:
        * we encounter the next "Module Description" that has a code line after it, OR
        * we encounter a new area line (meaning new section starts).
    """

    lines = text.splitlines()
    n = len(lines)

    modules: List[Tuple[str, Optional[str]]] = []

    current_area_line: Optional[str] = None   # area for upcoming modules
    # index in lines where current module starts
    current_module_start: Optional[int] = None
    modules_started = False  # becomes True after first real module is found

    i = 0
    while i < n:
        raw_line = lines[i]
        line = raw_line.strip()

        # --- Hard module end at "For further information..." marker ---
        if modules_started and current_module_start is not None and line.startswith(MODULE_END_MARKER):
            block_text = "\n".join(lines[current_module_start:i + 1])
            modules.append((block_text.strip(), current_area_line))
            current_module_start = None
            i += 1
            continue

        # --- Module start detection via "Module Description" ---
        if line == "Module Description":
            # Look ahead a few lines to find the module code line
            j = i + 1
            code_idx = None
            while j < n and j <= i + 8:  # look ahead up to 8 lines
                code_candidate = lines[j].strip()
                if re.match(MODULE_CODE_REGEX, code_candidate):
                    code_idx = j
                    break
                j += 1

            if code_idx is not None:
                # Try to infer a new area header for this module
                new_area = infer_area_for_module(lines, i)
                if new_area:
                    current_area_line = new_area

                if not modules_started:
                    modules_started = True

                # If a previous module is open, close it at the current "Module Description"
                # (the new module starts here)
                if current_module_start is not None:
                    block_text = "\n".join(lines[current_module_start:i])
                    modules.append((block_text.strip(), current_area_line))

                # Open new module starting at the code line
                current_module_start = code_idx

                # Move i to the code line (outer loop will increment to code_idx + 1)
                i = code_idx
                i += 1
                continue

        # default: just move on
        i += 1

    # Close the last module if still open at end of document
    if current_module_start is not None and modules_started:
        block_text = "\n".join(lines[current_module_start:n])
        modules.append((block_text.strip(), current_area_line))

    return modules


# ---------------------------------------------------------------------------
# 4) Parsing a single module block
# ---------------------------------------------------------------------------

def _extract_simple_field(
    block: str,
    start_label: str,
    end_label_candidates: List[str]
) -> Optional[str]:
    """
    Helper: extract text after 'start_label:' until the next label in end_label_candidates
    or end of block.
    """
    escaped_start = re.escape(start_label)

    if not end_label_candidates:
        pattern = rf"{escaped_start}:\s*(.+)$"
    else:
        end_group = "|".join(
            [re.escape(lbl) + ":" for lbl in end_label_candidates])
        pattern = rf"{escaped_start}:\s*(.+?)(?=\n(?:{end_group})|\Z)"

    m = re.search(pattern, block, re.DOTALL)
    return m.group(1).strip() if m else None


def parse_module_block(block: str) -> Dict:
    """
    Parse one module text block into a structured dict.
    Cleans:
      - internal page markers (===PAGE_BREAK===)
      - repeated module header lines (e.g. 'INHN0012: ... | ...' inside the block)
    Then extracts:
      - module_id, title_en, title_de
      - version, level, language, duration, frequency
      - credits, hours
      - all text sections (Content, Prerequisites, ...)
    """
    data: Dict = {}

    # ------------------------------------------------------------------
    # 1) Clean internal noise inside this module block
    # ------------------------------------------------------------------
    # Remove repeated module header lines (only keep the first one)
    block_lines = block.splitlines()
    if block_lines:
        # Pattern for a module header line, e.g. "INHN0012: ... | ..."
        header_pattern = re.compile(r"^[A-Z]{2,}\w*\d{3,}:\s.*\|.*$")
        cleaned_lines = []
        first = True
        for ln in block_lines:
            if first:
                # always keep the first line (the real header)
                cleaned_lines.append(ln)
                first = False
                continue
            # skip any additional header-like lines in the middle of the block
            if header_pattern.match(ln.strip()):
                continue
            cleaned_lines.append(ln)
        block = "\n".join(cleaned_lines)

    # If you prefer raw_text to be the *cleaned* version, use this:

    # ------------------------------------------------------------------
    # 2) Extract module_id and multi-line title (EN/DE)
    # ------------------------------------------------------------------

    # We assume:
    #   CODE: <title_block...>
    #   ...
    #   Version of module description:
    #
    # So we grab everything from "CODE:" up to "Version of module description:".
    m = re.search(
        r"^(?P<code>[A-Z]{2,}[A-Za-z0-9_]*\d+[A-Za-z0-9_]*):\s*(?P<title_block>.+?)^Version of module description:",
        block,
        re.DOTALL | re.MULTILINE,
    )

    if m:
        data["module_id"] = m.group("code").strip()

        # title_block can span multiple lines – flatten it
        title_block = m.group("title_block")
        title_flat = " ".join(
            ln.strip() for ln in title_block.splitlines() if ln.strip()
        )

        # Split English / German at the first '|'
        if "|" in title_flat:
            en, de = title_flat.split("|", 1)
            data["title_en"] = en.strip()
            data["title_de"] = de.strip()
        else:
            # Fallback: no '|' found, put everything into English
            data["title_en"] = title_flat.strip()
            data["title_de"] = None
    else:
        # Fallback if pattern doesn't match at all
        lines = [ln for ln in block.splitlines() if ln.strip()]
        first_line = lines[0].strip() if lines else ""
        data["module_id"] = None
        data["title_en"] = None
        data["title_de"] = None
        data["raw_first_line"] = first_line

    # ------------------------------------------------------------------
    # 3) Version, level, language, duration, frequency, credits, hours
    # ------------------------------------------------------------------

    # --- version ---
    m = re.search(r"Version of module description:\s*(.+)", block)
    if m:
        data["version"] = m.group(1).strip()

    # Collapse newlines so we can regex fields that run across lines
    condensed = re.sub(r"\n", " ", block)

    # --- Level / language / duration / frequency ---
    m = re.search(
        r"Module Level:\s*(?P<level>.+?)Language:\s*(?P<language>.+?)"
        r"Duration:\s*(?P<duration>.+?)Frequency:\s*(?P<frequency>.+?)Credits:\*",
        condensed
    )
    if m:
        data["level"] = m.group("level").strip()
        data["language"] = m.group("language").strip()
        data["duration"] = m.group("duration").strip()
        data["frequency"] = m.group("frequency").strip()

    # --- Credits & hours ---
    m = re.search(r"Credits:\*\s*(\d+)", condensed)
    if m:
        data["credits"] = int(m.group(1))

    m = re.search(r"Total Hours:\s*(\d+)", condensed)
    if m:
        data["total_hours"] = int(m.group(1))

    m = re.search(r"Self-study Hours:\s*(\d+)", condensed)
    if m:
        data["self_study_hours"] = int(m.group(1))

    m = re.search(r"Contact Hours:\s*(\d+)", condensed)
    if m:
        data["contact_hours"] = int(m.group(1))

    # ------------------------------------------------------------------
    # 4) Text sections (use original block with newlines)
    # ------------------------------------------------------------------

    section_order = [
        "Description of Examination Method",
        "Repeat Examination",
        "(Recommended) Prerequisites",
        "Content",
        "Intended Learning Outcomes",
        "Teaching and Learning Methods",
        "Media",
        "Reading List",
        "Responsible for Module",
        "Courses (Type of course, Weekly hours per semester), Instructor",
    ]

    sections: Dict[str, Optional[str]] = {}

    for i, label in enumerate(section_order):
        remaining_labels = section_order[i + 1:]
        sections[label] = _extract_simple_field(block, label, remaining_labels)

    data["description_of_examination_method"] = sections["Description of Examination Method"]
    data["repeat_examination"] = sections["Repeat Examination"]
    data["prerequisites"] = sections["(Recommended) Prerequisites"]
    data["content"] = sections["Content"]
    data["intended_learning_outcomes"] = sections["Intended Learning Outcomes"]
    data["teaching_and_learning_methods"] = sections["Teaching and Learning Methods"]
    data["media"] = sections["Media"]
    data["reading_list"] = sections["Reading List"]
    data["responsible_for_module"] = sections["Responsible for Module"]
    data["courses"] = sections["Courses (Type of course, Weekly hours per semester), Instructor"]

    return data


# ---------------------------------------------------------------------------
# 6) Full pipeline
# ---------------------------------------------------------------------------

def parse_pdf_to_modules(pdf_path: str) -> List[Dict]:
    """
    Full pipeline:
      - Extract text from PDF
      - Clean
      - Split into module blocks with area information
      - Parse each block into a dict and add area metadata
    """
    raw_text = extract_pdf_text(pdf_path)
    cleaned = clean_text(raw_text)

    module_blocks_with_area = split_into_modules_with_area(cleaned)

    modules: List[Dict] = []
    for block, area_line in module_blocks_with_area:
        data = parse_module_block(block)
        # New fields requested:
        data["module_area"] = area_line          # e.g. "Wahlmodule Informatik"

        modules.append(data)

    return modules


# ---------------------------------------------------------------------------
# 7) Script entry point
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    pdf_path = "module_handbook_bsc.pdf"
    modules = parse_pdf_to_modules(pdf_path)

    # Save as JSON
    with open("modules_bsc.json", "w", encoding="utf-8") as f:
        json.dump(modules, f, ensure_ascii=False, indent=2)

    print(f"Parsed {len(modules)} bsc modules.")

    pdf_path = "module_handbook_msc.pdf"
    modules = parse_pdf_to_modules(pdf_path)

    # Save as JSON
    with open("modules_msc.json", "w", encoding="utf-8") as f:
        json.dump(modules, f, ensure_ascii=False, indent=2)

    print(f"Parsed {len(modules)} msc modules.")
