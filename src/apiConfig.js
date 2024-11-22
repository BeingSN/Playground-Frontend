// apiConfig.js
const API_BASE_URL = "https://dev-llm.hachiai.com/slm/v1";

const ENDPOINTS = {
  TRACE_ID: (traceId) => `${API_BASE_URL}/trace_id/${traceId}`,
  QNA_ASYNC: `${API_BASE_URL}/llm/qna/async`,
};

export { API_BASE_URL, ENDPOINTS };
