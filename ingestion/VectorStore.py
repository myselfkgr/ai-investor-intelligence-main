from .semantic_chunker import convert_to_chunk,embeddings
from langchain_azure_postgresql.common import AzurePGConnectionPool,BasicAuth,ConnectionInfo
from langchain_azure_postgresql.langchain import AzurePGVectorStore
from langchain_azure_postgresql import FilterCondition, AndFilter
from langchain_community.retrievers import BM25Retriever
from pathlib import Path
from .pdf_to_markdown import convert
from langchain_classic.retrievers import EnsembleRetriever
from langchain_core.documents import Document
import psycopg2
import time
import os
from dotenv import load_dotenv
load_dotenv()


class VectorStore:

    def __init__(self):
        self.embeddings=embeddings

        self.connection=AzurePGConnectionPool(
            azure_conn_info=ConnectionInfo(
                host=os.getenv("AZURE_DB_HOST"),
                dbname=os.getenv("AZURE_DB_NAME"),
                port=os.getenv("AZURE_DB_PORT"),
                sslmode=os.getenv("AZURE_DB_SSLMODE"),
                credentials=BasicAuth(
                    username=os.getenv("AZURE_DB_USER"),
                    password=os.getenv("AZURE_DB_PASSWORD"),
                ),
            )
        )

        self.vector_store=AzurePGVectorStore(
        embedding=self.embeddings,
        connection=self.connection,
        table_name="financial_reports",
        embedding_dimension=384
        )

        self.db_connection = psycopg2.connect(
            host=os.getenv("AZURE_DB_HOST"),
            port=os.getenv("AZURE_DB_PORT"),
            dbname=os.getenv("AZURE_DB_NAME"),
            user=os.getenv("AZURE_DB_USER"),
            password=os.getenv("AZURE_DB_PASSWORD"),
            sslmode=os.getenv("AZURE_DB_SSLMODE")
        )

        self.cursor = self.db_connection.cursor()

    def add(self,path: Path | str,company : str,year : int | str):
        print("Converting to markdown........")
        markdown_content=convert(path,company,year)
        print("Converting to chunks........")
        start=time.time()
        chunks=convert_to_chunk(markdown_content,company,year)
        latency=time.time()-start
        print(f"no. of chunks:{len(chunks)}\nlatency:{latency}")


        print("Adding to vector db........")
        start=time.time()
        self.vector_store.add_documents(chunks)
        latency=time.time()-start
        print(f"Added to vector db\nlatency:{latency}")

    def semantic_retriever(
                    self,
                    company: str | None = None,
                    year: int | None = None,
                    k: int = 8
                    ):
        conditions = []

        if company:
            conditions.append(
                FilterCondition(
                    column="metadata->>'company'",
                    operator="in",
                    value=[company.lower()]
                )
            )

        if year:
            conditions.append(
                FilterCondition(
                    column="(metadata->>'year')::int",
                    operator="in",
                    value=[year]
                )
            )

        if len(conditions) == 0:
            search_filter = None

        elif len(conditions) == 1:
            search_filter = conditions[0]

        else:
            search_filter = AndFilter(AND=conditions)

        retriever = self.vector_store.as_retriever(
            search_kwargs={
                "k": k,
                **({"filter": search_filter} if search_filter else {})
            }
        )

        return retriever

    def keyword_retriever(self,
                        company: str | None = None,
                        year: int | None = None,
                        k: int = 8):
        query = """
            SELECT content, metadata
            FROM financial_reports
            WHERE 1=1
        """
        params = []

        if company:

            query += """
                AND metadata->>'company' = %s
            """

            params.append(
                company.lower()
            )

        if year:

            query += """
                AND (metadata->>'year')::int = %s
            """

            params.append(year)

        self.cursor.execute(
            query,
            params
        )

        rows = self.cursor.fetchall()

        docs = [
            Document(
                page_content=row[0],
                metadata=row[1]
            )
            for row in rows
        ]

        retriever=BM25Retriever.from_documents(docs)
        retriever.k=k

        return retriever

    def hybrid_retriever(self,
                         query: str,
                        company: str | None = None,
                        year: int | None = None,
                        k: int = 8):

        keyword_retriever=self.keyword_retriever(company,year,k)
        semantic_retriever=self.semantic_retriever(company,year,k)

        retriever=EnsembleRetriever(
        retrievers=[semantic_retriever,keyword_retriever],
        weights=[0.4,0.6]
        )

        return retriever.invoke(query)

    def multi_query_hybrid_retriever(
                        self,
                        queries: list,
                        company: str | None = None,
                        year: int | None = None,
                        k: int = 4):

        all_retrieved_documents = []

        for sub_query in queries:
            docs = self.hybrid_retriever(sub_query, company, year, k)
            all_retrieved_documents.extend(docs)

        seen_content = set()
        unique_documents = []

        for doc in all_retrieved_documents:
            if doc.page_content not in seen_content:
                seen_content.add(doc.page_content)
                unique_documents.append(doc)

        return unique_documents

    

