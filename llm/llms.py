from concurrent.futures import ThreadPoolExecutor, as_completed
from itertools import cycle
from threading import Lock
from dotenv import load_dotenv
import os
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_groq import ChatGroq
from langchain_mistralai import ChatMistralAI

load_dotenv()

MODELS=[
    ChatGroq(
        model="llama-3.3-70b-versatile",
        api_key=os.getenv("GROQ_API_KEY_1")
    ),

    # ---------- Mistral ----------
    ChatMistralAI(
        model="mistral-large-latest",
        api_key=os.getenv("MISTRAL_API_KEY_1")
    ),
    ChatMistralAI(
        model="mistral-large-latest",
        api_key=os.getenv("MISTRAL_API_KEY_2")
    ),
    ChatGoogleGenerativeAI(
        model="gemini-3.1-flash-lite",
        google_api_key=os.getenv("GEMINI_API_KEY_1")
    ),
    ChatGoogleGenerativeAI(
        model="gemini-3.1-flash-lite",
        google_api_key=os.getenv("GEMINI_API_KEY_2")
    ),

]

Fallbacks=[
        ChatGroq(
            model="deepseek-r1-distill-qwen-32b",
            api_key=os.getenv("GROQ_API_KEY_1")
        ),
        ChatGroq(
            model="gpt-oss-120b",
            api_key=os.getenv("GROQ_API_KEY_1")
        ),
        ChatGroq(
            model="mixtral-8x7b-32768",
            api_key=os.getenv("GROQ_API_KEY_1")
        ),
        ChatGoogleGenerativeAI(
            model="gemini-2.5-flash-lite",
            google_api_key=os.getenv("GEMINI_API_KEY_1")
        ),
        ChatGoogleGenerativeAI(
            model="gemini-2.5-flash-lite",
            google_api_key=os.getenv("GEMINI_API_KEY_2")
        ),
        # ---------- Mistral ----------
        ChatMistralAI(
            model="mistral-medium",
            api_key=os.getenv("MISTRAL_API_KEY_1")
        ),
        ChatMistralAI(
            model="mistral-medium",
            api_key=os.getenv("MISTRAL_API_KEY_2")
        ),
]


_lock=Lock()
_pool = cycle(range(len(MODELS)))

def get_llm():
    with _lock:
        primary_index=next(_pool)

    print("Index =", primary_index)

    primary=MODELS[primary_index]

    remaining_primary = [
        model
        for i, model in enumerate(MODELS)
        if i != primary_index
    ]


    return (primary.with_fallbacks(remaining_primary+Fallbacks))

def send_request(i):
    llm = get_llm()

    try:
        response = llm.invoke("Explain what is RAG in one line")

        print(f"{response.response_metadata['model_name']}:{response.content[:20]}")

    except Exception as e:
        print(e)

if __name__ == "__main__":

    with ThreadPoolExecutor(max_workers=15) as executor:
        futures = [
            executor.submit(send_request, i)
            for i in range(15)
        ]

        for future in as_completed(futures):
            try:
                future.result()
            except Exception as e:
                print("ERROR:", e)