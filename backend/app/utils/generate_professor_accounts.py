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
    base_dir = Path(__file__).parent.parent.parent / "utils"
    
    prof_names = set()
    
    for filename in ["/Users/jerrytakou/University/TUM/Semester 2/generative AI course/arip/utils/modules_bsc.json", "/Users/jerrytakou/University/TUM/Semester 2/generative AI course/arip/utils/modules_msc.json"]:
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


def create_professor_accounts(parsed_names: list[dict]) -> list[dict]:
    """Create professor account data with usernames and passwords."""
    accounts = []
    
    for prof in parsed_names:
        first_name = prof["first_name"]
        last_name = prof["last_name"]
        
        # Create username: first_name.last_name (lowercase)
        username = f"{first_name}.{last_name}".lower()
        
        # Generate password
        password = generate_password(12)
        
        accounts.append({
            "first_name": first_name,
            "last_name": last_name,
            "username": username,
            "password": password,
            "role": "professor"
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
    
    print("\nStep 2: Parsing names with LLM...")
    parsed_names = parse_names_with_llm(names)
    print(f"Parsed {len(parsed_names)} names")
    
    print("\nStep 3: Creating professor accounts...")
    accounts = create_professor_accounts(parsed_names)
    
    print("\nStep 4: Saving accounts...")
    output_path = save_professor_accounts(accounts)
    
    print("\n✅ Professor account generation complete!")
    print(f"📁 Output file: {output_path}")
    
    # Print first few accounts as sample
    print("\nSample accounts (first 3):")
    for acc in accounts[:3]:
        print(f"  {acc['username']} | {acc['first_name']} {acc['last_name']} | Password: {acc['password']}")


if __name__ == "__main__":
    main()
