import os
import requests
from dotenv import load_dotenv

load_dotenv()

key = os.getenv("OPENROUTER_API_KEY")
base_url = "https://openrouter.ai/api/v1/chat/completions"

models_to_test = [
    "meta-llama/llama-3-8b-instruct:free",
    "google/gemini-2.0-flash-exp:free",
    "mistralai/mistral-7b-instruct:free",
    "qwen/qwen-2-7b-instruct:free",
    "openai/gpt-3.5-turbo", # just to see if it's 402
]

for model in models_to_test:
    payload = {
        "model": model,
        "messages": [{"role": "user", "content": "hi"}],
        "max_tokens": 10
    }
    headers = {
        "Authorization": f"Bearer {key}",
        "Content-Type": "application/json"
    }
    resp = requests.post(base_url, json=payload, headers=headers)
    print(f"Model {model}: {resp.status_code} - {resp.text}")
