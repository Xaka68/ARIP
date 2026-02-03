"""
Utility script to generate professor accounts from module data.

This script:
1. Extracts professor names from modules_bsc.json and modules_msc.json
2. Uses LLM to parse names into first_name and last_name
3. Generates usernames (first_name.last_name) and passwords
4. Saves the data to professor_accounts.json
"""

import json
import os
import random
import string
from pathlib import Path

from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import JsonOutputParser
from pydantic import BaseModel, Field

from app.core.config import get_settings


class ProfessorName(BaseModel):
    """Parsed professor name."""
    first_name: str = Field(description="First name of the professor")
    last_name: str = Field(description="Last name of the professor")


class ProfessorNameList(BaseModel):
    """List of professor names."""
    professors: list[ProfessorName] = Field(description="List of professors with parsed names")


def generate_password(length: int = 12) -> str:
    """Generate a random password with letters, digits, and special characters."""
    characters = string.ascii_letters + string.digits + "!@#$%^&*()"
    return ''.join(random.choice(characters) for _ in range(length))


def extract_professor_names() -> list[str]:
    """Extract unique professor names from module JSON files."""
    # Go up to project root: generate_professor_accounts.py -> utils -> app -> backend -> arip
    base_dir = Path(__file__).parent.parent.parent.parent / "utils"
    
    prof_names = set()
    
    for filename in ["modules_bsc.json", "modules_msc.json"]:
        filepath = base_dir / filename
        if not filepath.exists():
            print(f"Warning: {filename} not found at {filepath}")
            continue
            
        with open(filepath, 'r', encoding='utf-8') as f:
            modules = json.load(f)
            
        for module in modules:
            prof_name = module.get("responsible_for_module")
            if prof_name and prof_name.strip() and prof_name != "N/A":
                prof_names.add(prof_name.strip())
    
    return sorted(list(prof_names))


def extract_professor_module_mapping() -> dict[str, list[str]]:
    """Extract mapping of professor names to module IDs they are responsible for."""
    # Go up to project root: generate_professor_accounts.py -> utils -> app -> backend -> arip
    base_dir = Path(__file__).parent.parent.parent.parent / "utils"
    
    prof_to_modules = {}
    
    for filename in ["modules_bsc.json", "modules_msc.json"]:
        filepath = base_dir / filename
        if not filepath.exists():
            print(f"Warning: {filename} not found at {filepath}")
            continue
            
        with open(filepath, 'r', encoding='utf-8') as f:
            modules = json.load(f)
            
        for module in modules:
            prof_name = module.get("responsible_for_module")
            module_id = module.get("module_id")
            
            if prof_name and prof_name.strip() and prof_name != "N/A" and module_id:
                prof_name = prof_name.strip()
                if prof_name not in prof_to_modules:
                    prof_to_modules[prof_name] = []
                prof_to_modules[prof_name].append(module_id)
    
    return prof_to_modules


def parse_names_with_llm(names: list[str]) -> list[dict]:
    """Use LLM to parse professor names into first_name and last_name."""
    settings = get_settings()
    
    # Initialize LLM
    llm = ChatGoogleGenerativeAI(
        model=settings.gemini_model,
        google_api_key=settings.gemini_api_key,
        temperature=0
    )
    
    # Create parser
    parser = JsonOutputParser(pydantic_object=ProfessorNameList)
    
    # Create prompt
    prompt = ChatPromptTemplate.from_messages([
        ("system", """You are a name parser. You will receive a list of professor names with titles.
The format is typically: "Title LastName, FirstName" (e.g., "Prof. Dr. Smith, John").
Sometimes there may be multiple titles or middle names.

Your task:
1. Extract the first_name (given name, the name after the comma)
2. Extract the last_name (family name, the name before the comma, without titles)
3. Remove all titles (Prof., Dr., etc.)
4. duplicate names should be removed
5. Handle edge cases where format varies

Return ONLY valid JSON in this exact format, nothing else:
{format_instructions}

Example input: ["Prof. Dr. Müller, Hans", "Dr.-Ing. Schmidt, Maria Anna"]
Example output: {{"professors": [{{"first_name": "Hans", "last_name": "Müller"}}, {{"first_name": "Maria", "last_name": "Schmidt"}}]}}
"""),
        ("human", "Parse these professor names:\n{names}")
    ])
    
    # Create chain
    chain = prompt | llm | parser
    
    # Execute
    result = chain.invoke({
        "names": "\n".join(names),
        "format_instructions": parser.get_format_instructions()
    })
    
    return result.get("professors", [])


def create_professor_accounts(parsed_names: list[dict], prof_module_mapping: dict[str, list[str]], original_names: dict[str, str]) -> list[dict]:
    """Create professor account data with usernames, passwords, and assigned courses.
    
    Args:
        parsed_names: List of parsed professor names with first_name and last_name
        prof_module_mapping: Mapping of original professor names to their module IDs
        original_names: Mapping of parsed name keys to original professor names
    """
    accounts = []
    
    for prof in parsed_names:
        first_name = prof["first_name"]
        last_name = prof["last_name"]
        
        # Create username: first_name.last_name (lowercase)
        username = f"{first_name}.{last_name}".lower()
        
        # Generate password
        password = generate_password(12)
        
        # Get the original name to look up courses
        name_key = f"{first_name} {last_name}"
        original_name = original_names.get(name_key, "")
        courses = prof_module_mapping.get(original_name, [])
        
        accounts.append({
            "first_name": first_name,
            "last_name": last_name,
            "username": username,
            "password": password,
            "role": "professor",
            "courses": courses
        })
    
    return accounts


def save_professor_accounts(accounts: list[dict], output_file: str = "professor_accounts.json"):
    """Save professor accounts to JSON file."""
    dir = Path(__file__).parent.parent.parent / "utils" / output_file
    # Create parent directory if it doesn't exist
    dir.parent.mkdir(parents=True, exist_ok=True)
    
    with open(dir, 'w', encoding='utf-8') as f:
        json.dump(accounts, f, indent=2, ensure_ascii=False)
    
    print(f"Professor accounts saved to {dir}")
    print(f"Total accounts created: {len(accounts)}")
    
    return dir


def main():
    """Main function to generate professor accounts."""
    print("Step 1: Extracting professor names from module files...")
    names = extract_professor_names()
    print(f"Found {len(names)} unique professors")
    
    if not names:
        print("No professor names found. Exiting.")
        return
    
    print("\nStep 2: Extracting professor-to-module mappings...")
    prof_module_mapping = extract_professor_module_mapping()
    print(f"Found module assignments for {len(prof_module_mapping)} professors")
    
    print("\nStep 3: Parsing names with LLM...")
    parsed_names = parse_names_with_llm(names)
    print(f"Parsed {len(parsed_names)} names")
    
    # Create a mapping from parsed names back to original names
    original_names = {}
    for original in names:
        # Find matching parsed name by looking for last name in original
        for parsed in parsed_names:
            # Simple heuristic: if last name matches, assume it's the same person
            if parsed["last_name"] in original:
                name_key = f"{parsed['first_name']} {parsed['last_name']}"
                original_names[name_key] = original
                break
    
    print("\nStep 4: Creating professor accounts...")
    accounts = create_professor_accounts(parsed_names, prof_module_mapping, original_names)
    
    print("\nStep 5: Saving accounts...")
    output_path = save_professor_accounts(accounts)
    
    print("\n✅ Professor account generation complete!")
    print(f"📁 Output file: {output_path}")
    
    # Print first few accounts as sample
    print("\nSample accounts (first 3):")
    for acc in accounts[:3]:
        courses_str = f" | Courses: {len(acc['courses'])}" if acc.get('courses') else " | Courses: 0"
        print(f"  {acc['username']} | {acc['first_name']} {acc['last_name']} | Password: {acc['password']}{courses_str}")


if __name__ == "__main__":
    main()
