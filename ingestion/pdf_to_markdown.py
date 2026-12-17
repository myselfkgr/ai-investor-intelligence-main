from langchain_opendataloader_pdf import OpenDataLoaderPDFLoader
from pathlib import Path


def convert(path: str | Path,company: str,year: int|str):
    loader=OpenDataLoaderPDFLoader(
        file_path=[path],
        format='markdown',
        split_pages=True
    )

    docs=loader.load()

    with open(f"D:/DL/AI_Investor_Intelligence/markdown/{year}_{company.lower()}.md","w", encoding="utf-8") as f:
        for doc in docs:
            f.write(doc.page_content)
            f.write('\n\n')

    markdown_content=Path(f"D:/DL/AI_Investor_Intelligence/markdown/{year}_{company.lower()}.md").read_text(encoding='utf-8')

    return markdown_content

def main():
    print("Converting to md.............")
    path=Path("../data/2024_Apple.pdf")
    markdown_content=convert(path,'Apple',2024)
    print("-"*50)
    print(markdown_content)




if __name__=='__main__':
    main()

    