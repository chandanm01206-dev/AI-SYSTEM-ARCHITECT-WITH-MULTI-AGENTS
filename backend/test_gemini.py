"""Quick test of Gemini API connectivity and schema support."""
from ai_engine import get_client, MODEL, _parse_json
from google.genai import types
from pydantic import BaseModel
import traceback

class TestSchema(BaseModel):
    message: str
    works: bool

try:
    client = get_client()
    print(f"Client OK, model={MODEL}")
    
    # Test 1: Basic call
    r = client.models.generate_content(model=MODEL, contents="Say hello")
    print(f"Test 1 (basic): OK - {r.text[:80]}")
    
    # Test 2: With response_schema
    r2 = client.models.generate_content(
        model=MODEL,
        contents="Return JSON with message='hello' and works=true",
        config=types.GenerateContentConfig(
            temperature=0.1,
            max_output_tokens=200,
            response_mime_type="application/json",
            response_schema=TestSchema,
        ),
    )
    print(f"Test 2 (schema): OK - {r2.text[:80]}")
    
except Exception as e:
    print(f"ERROR: {e}")
    traceback.print_exc()
