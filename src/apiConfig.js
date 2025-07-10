// apiConfig.js
const API_BASE_URL = `${process.env.REACT_APP_API_ENDPOINT}`;
const SPLIT_PDF_URL = `${process.env.REACT_APP_SPLITPDF_API_ENDPOINT}`;

const ENDPOINTS = {
  TRACE_ID: (traceId) => `${API_BASE_URL}/trace_id/${traceId}`,
  QNA_ASYNC: `${API_BASE_URL}/llm/qna/async`,
  QNA_CONVERSATION_ASYNC: `${API_BASE_URL}/llm/qna/conversations/async`,
  SPLITPDFANALYZEURL: `${SPLIT_PDF_URL}/llm/analyze`,
};

export { API_BASE_URL, ENDPOINTS };
