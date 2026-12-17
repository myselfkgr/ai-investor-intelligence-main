from rag import rag_model
from fastapi import FastAPI,File, UploadFile, HTTPException, status, Form
from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path
import shutil
from pydantic import BaseModel,Field
app=FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = Path("D:/DL/AI_Investor_Intelligence/data")
UPLOAD_DIR.mkdir(exist_ok=True)

class QueryRequest(BaseModel):
    query: str = Field(..., description="The question you want to ask the RAG model")
    company: str = Field(..., description="The name of the company")
    year: int = Field(..., description="The financial year")

class RequestDetail(BaseModel):
    company: str = Field(..., description="The name of the company")
    year: int = Field(..., description="The financial year")

@app.post('/ingest')
async def ingest(    company: str = Form(...),
    year: int = Form(...),
    file: UploadFile = File(...)
    ):
    if file.content_type != "application/pdf":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file type. Only PDFs are allowed."
        )

    file_path = UPLOAD_DIR/f"{year}_{company}.pdf"
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    try:
        rag_model.add_new_doc(file_path,company,year)
        return {
            'status' : 200,
            'detail' : 'successfuly ingested the document'
        }
    except Exception as e:
        if file_path.exists():
            file_path.unlink()
        raise HTTPException(status_code=500,detail=f"Internal Server Error{str(e)}")

@app.post('/list_all_companies_with_year')
async def list():
    return rag_model.fetch_companies()

@app.post('/get_details_of_company_and_year')
async def get_details(req : RequestDetail):
    return rag_model.fetch_company_year_details(req.company,req.year)


@app.post('/ask')
async def ask(payload: QueryRequest):
    try:
        response=rag_model.ask_query(payload.query,payload.company,payload.year)
        return {
                    'status' : 200,
                    'response' : response
                }
    except Exception as e:
        raise HTTPException(status_code=500,detail=f"Internal Server Error{str(e)}")

@app.post('/clear_records')
def clear_records():
    try:
        rag_model.clear_records()
        return{
                    'status' : 200,
                    'response' : "Cleared the table"
        }
    except Exception as e:
            raise HTTPException(status_code=500,detail=f"Internal Server Error{str(e)}")

@app.post('/clear_vector_store')
def clear_vector_store():
    try:
        rag_model.clear_vector_store()
        return{
                    'status' : 200,
                    'response' : "Cleared the vector store"
                }
    except Exception as e:
            raise HTTPException(status_code=500,detail=f"Internal Server Error{str(e)}")
    

@app.get('/health')
async def health():
    return {
                'status' : 200,
                'details' : "ok"
            }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="127.0.0.1", port=8000, reload=True)

    
    
