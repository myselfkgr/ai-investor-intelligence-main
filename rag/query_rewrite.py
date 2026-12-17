from langchain_groq import ChatGroq
from pydantic import BaseModel,Field
from typing import List
from dotenv import load_dotenv
import os

load_dotenv()

slm=ChatGroq(
    model="llama-3.1-8b-instant",
    api_key=os.getenv("GROQ_API_KEY_1")
)

class Queries(BaseModel):
    queries: List[str]=Field(description="List of queries")

rewriter=slm.with_structured_output(Queries)

def rewrite(query):
    financial_expansion_prompt = f"""
    Think of yourself as a expert financial analyst. You are working with a company's financial report.
    Given the user's question, rewrite it into exactly 4 distinct financial search queries or synonyms 
    that would be necessary to extract the correct context (e.g., targeting risk factors, headwinds, impairments, declines).

    User Question: {query}

    """
    queries=rewriter.invoke(financial_expansion_prompt)

    return queries.queries  

