from langchain_community.document_compressors import FlashrankRerank
compressor = FlashrankRerank(model="ms-marco-MiniLM-L-12-v2", top_n=6)

def rerank(docs,query: str):

    reranked_documents = compressor.compress_documents(
    documents=docs, 
    query=query 
    )

    return reranked_documents
