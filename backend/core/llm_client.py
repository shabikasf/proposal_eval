import instructor
from openai import OpenAI
from dotenv import load_dotenv
import httpx
import os

load_dotenv()

openai_client = OpenAI(
    api_key="none",
    base_url=os.getenv("LLM_API_ENDPOINT", ""),
    http_client=httpx.Client(verify=False),
)
llm_client = instructor.from_openai(openai_client)