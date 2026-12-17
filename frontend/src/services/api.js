import axios from 'axios';

const API = axios.create({
  baseURL: 'http://127.0.0.1:8000',
  timeout: 120000,
});

/**
 * POST /ingest — Upload a PDF with company name and year.
 * @param {string} company
 * @param {number} year
 * @param {File} file
 * @param {function} onUploadProgress — axios progress callback
 */
export const ingestDocument = (company, year, file, onUploadProgress) => {
  const formData = new FormData();
  formData.append('company', company);
  formData.append('year', String(year));
  formData.append('file', file);

  return API.post('/ingest', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  });
};

/**
 * POST /list_all_companies_with_year — Returns an array of [company, year] tuples.
 */
export const listAllCompanies = () => API.post('/list_all_companies_with_year');

/**
 * POST /get_details_of_company_and_year — Returns full row(s) for the given company+year.
 * @param {string} company
 * @param {number|string} year
 */
export const getCompanyDetails = (company, year) =>
  API.post('/get_details_of_company_and_year', { company, year });

/**
 * POST /ask — Ask the RAG chatbot a question about a specific company + year.
 * @param {string} query
 * @param {string} company
 * @param {number|string} year
 */
export const askQuestion = (query, company, year) =>
  API.post('/ask', { query, company, year: Number(year) });

export default API;
