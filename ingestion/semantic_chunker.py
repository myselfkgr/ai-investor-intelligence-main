from langchain_experimental.text_splitter import SemanticChunker
from langchain_huggingface import HuggingFaceEmbeddings
from pathlib import Path
import os
from dotenv import load_dotenv


load_dotenv()
model_name = "all-MiniLM-L6-v2"
encode_kwargs = {'normalize_embeddings': True}

embeddings = HuggingFaceEmbeddings(
    model_name=model_name,
    encode_kwargs=encode_kwargs
)

def convert_to_chunk(markdown_content: str,company: str,year: int|str):
    splitter=SemanticChunker(embeddings=embeddings,breakpoint_threshold_type='percentile')

    chunks=splitter.create_documents([markdown_content])

    for chunk in chunks:
        chunk.metadata['company']=company.lower()
        chunk.metadata['year']=year

    return chunks

def main():
    import time

    markdown_content=Path(f"../markdown/2024_apple.md").read_text(encoding='utf-8')
    print("started chunking........")
    start=time.time()
    chunks=convert_to_chunk(markdown_content,'apple',2024)
    latency=time.time()-start
    print(f"{len(chunks)}:{latency}")

if __name__=='__main__':
    main()


