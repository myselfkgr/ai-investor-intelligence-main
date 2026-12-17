import psycopg2
from ingestion import VectorStore
from pydantic import BaseModel,Field
from llm.llms import get_llm
import time
import json

class Database():

    def __init__(self,db_url):
        self.db_url=db_url
        self.connection=psycopg2.connect(db_url)
        self.cursor=self.connection.cursor()

    def extract_companies_year(self):
        query="Select company,year from COMPANY_REPORTS"
        self.cursor.execute(query)
        return self.cursor.fetchall()

    def extract_data_of_company_year(self,company:str,year:int|str):
        query="Select * from COMPANY_REPORTS where company=%s and year::integer=%s"
        res=self.cursor.execute(query,(company,year))
        return self.cursor.fetchall()


    def create_table(self):
        create_table="""
        CREATE TABLE IF NOT EXISTS COMPANY_REPORTS(
            id SERIAL PRIMARY KEY,
            company VARCHAR(100),
            year VARCHAR(10),
            revenue TEXT,
            net_income TEXT,
            operating_income TEXT,
            cash_flow TEXT,
            total_assets TEXT,
            total_liabilities TEXT,
            risk_factors TEXT,
            growth_drivers TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP 
        );
        """

        self.cursor.execute(create_table)
        self.connection.commit()

    def add_records(self,vector_store: VectorStore,company: str,year: int|str):
        class Info(BaseModel):
            revenue: int | None = Field(None, description="Revenue")
            net_income: int | None = Field(None, description="Net Income")
            operating_income: int | None = Field(None, description="Operating Income")
            cash_flow: int | None = Field(None, description="Cash Flow from Operating Activities")
            total_assets: int | None = Field(None, description="Total Assets")
            total_liabilities: int | None = Field(None, description="Total Liabilities")
            risk_factors: str | list | None = Field(None, description="Top Risk Factors")
            growth_drivers: str | list | None = Field(None, description="Top Growth Drivers")   

        query="""
            Annual report financial statements,
            income statement,
            balance sheet,
            cash flow statement,
            risks,
            growth drivers,
            financial performance
            """
        print("Extracting info......")
        docs=vector_store.hybrid_retriever(query,company,year,14)
        context="\n\n".join(doc.page_content for doc in docs)
        llm=get_llm()
        print("Using llm")
        info_extractor=llm.with_structured_output(Info)
        info_query = f"""
        You are an expert financial analyst.

        Company: {company}
        Year: {year}

        Context:
        {context}

        Extract the following information:

        1. Revenue
        2. Net Income
        3. Operating Income
        4. Cash Flow from Operating Activities
        5. Total Assets
        6. Total Liabilities
        7. Top Risk Factors
        8. Top Growth Drivers

        Instructions:
        - Values should be exact, if it is in bilions add that many amount of zeroes, if it is in milion tan that many so it does not become misleading
        - Use only the provided context.
        - Return null if unavailable.
        - Financial values must match the report exactly.
        - Risk factors should be concise.
        - Growth drivers should be concise.
        - Return valid JSON only.
        """
        start=time.time()

        results=info_extractor.invoke(info_query)
        latency=time.time()-start
        print(f"llm latency:{latency}")

        insert_query="""
        INSERT INTO COMPANY_REPORTS(
            company,
            year,
            revenue ,
            net_income ,
            operating_income ,
            cash_flow ,
            total_assets ,
            total_liabilities ,
            risk_factors ,
            growth_drivers
        )

        VALUES(
                %(company)s,
                %(year)s,
                %(revenue)s,
                %(net_income)s,
                %(operating_income)s,
                %(cash_flow)s,
                %(total_assets)s,
                %(total_liabilities)s,
                %(risk_factors)s,
                %(growth_drivers)s   
        );
        """
        params= {
            "company" : company,
            "year": year,
            "revenue" : results.revenue,
            "net_income" : results.net_income ,
            "operating_income" : results.operating_income ,
            "cash_flow" : results.cash_flow ,
            "total_assets" : results.total_assets ,
            "total_liabilities" : results.total_liabilities ,
            "risk_factors" : json.dumps(results.risk_factors) ,
            "growth_drivers" : json.dumps(results.growth_drivers)
        }

        print("adding to database.....")

        self.cursor.execute(insert_query,params)
        self.connection.commit()
        print("added to database.....")

    def clear_reports(self):
        
        self.cursor.execute(
            "TRUNCATE TABLE COMPANY_REPORTS RESTART IDENTITY"
        )

        self.connection.commit()

    def clear_vectors(self):

        self.cursor.execute(
            "TRUNCATE TABLE financial_reports"
        )

        self.connection.commit()


