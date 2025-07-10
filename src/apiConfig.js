// apiConfig.js
const API_BASE_URL = `${process.env.REACT_APP_API_ENDPOINT}`;
// const SPLIT_PDF_URL = `${process.env.REACT_APP_SPLITPDF_API_ENDPOINT}`;

const ENDPOINTS = {
  TRACE_ID: (traceId) => `${API_BASE_URL}/v1/trace_id/${traceId}`,
  QNA_ASYNC: `${API_BASE_URL}/v1/llm/qna/async`,
  QNA_CONVERSATION_ASYNC: `${API_BASE_URL}/v1/llm/qna/conversations/async`,
  SPLITPDFANALYZEURL: `${API_BASE_URL}/v2/llm/analyze`,
};

export { API_BASE_URL, ENDPOINTS };
