from ingestion.VectorStore import VectorStore
from database.database import Database
from .query_rewrite import rewrite
from .reranker import rerank
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain_groq import ChatGroq
from pathlib import Path
from llm.llms import get_llm
from dotenv import load_dotenv
import os
load_dotenv()


#DB_URL="postgresql://docker:docker@localhost:5432/docker" this old one 
DB_URL = (
    f"host={os.getenv('AZURE_DB_HOST')} "
    f"port={os.getenv('AZURE_DB_PORT')} "
    f"dbname={os.getenv('AZURE_DB_NAME')} "
    f"user={os.getenv('AZURE_DB_USER')} "
    f"password={os.getenv('AZURE_DB_PASSWORD')} "
    f"sslmode={os.getenv('AZURE_DB_SSLMODE')}"
)
vector_store=VectorStore()
db=Database(DB_URL)
db.create_table()

def fetch_companies():
    return db.extract_companies_year()

def fetch_company_year_details(company: str,year: int| str):
    return db.extract_data_of_company_year(company,year)

def clear_vector_store():
    db.clear_vectors()

def clear_records():
    db.clear_reports()


def add_new_doc(path: Path | str,company : str,year : int | str):

    vector_store.add(path,company,year)
    db.add_records(vector_store,company,year)

def ask_query(query: str,company : str,year : int | str):
    llm=get_llm()


    queries=rewrite(query)
    docs=vector_store.multi_query_hybrid_retriever(queries,company,year,4)
    relevant=rerank(docs,query)
    context=merge_retrieved_context(relevant)

    prompt=ChatPromptTemplate.from_messages([
        (
            'system',
            "You are a skilled financial analyst who can infer from financial reports.\n"
            "Answer only from the provided context only.\n"
            "If the context is insufficient strictly say Question is out of the box."
            "Dont use words like from the provided context , from the text , remember this"
        ),
        (
            "human",
            "Context:\n{context}\n\n"
            "Question: {question}"
        )

    ])

    response=""
    chain = prompt | llm | StrOutputParser()
    response=chain.invoke({"context": context, "question": query})
    print("Sucessfully sent response") 

    return response

def merge_retrieved_context(chunks):
    context="\n\n".join(chunk.page_content for chunk in chunks)
    return context

if __name__=='__main__':

    #add_new_doc("D:/DL/AI_Investor_Intelligence/data/2024_Microsoft.pdf",'microsoft',2024)
    while True:
        query = input("Human(only microsoft):")
        if query=='q':
            break
        print("AI: ")
        ask_query(query,'microsoft',2024) 
        print("\n")   


