import React from "react";

const SplitPdfResults = ({ apiResponses, fileName }) => {
  // Extract filename string from File object or use string directly
  const fileNameString =
    typeof fileName === "string" ? fileName : fileName?.name;

  // Find the response that matches the provided fileName
  const matchedResponse = apiResponses?.find(
    (response) => response.fileName === fileNameString
  );

  // If no matching response found, show a message
  if (!matchedResponse) {
    return (
      <div className="mt-6 p-4 text-center text-gray-500 bg-gray-50 rounded-lg">
        <p>No response found for the selected file.</p>
        <p className="text-sm mt-2">
          Selected file: {fileNameString || "None"}
        </p>
      </div>
    );
  }

  return (
    <div className="mt-6">
      <div
        className={`p-4 border rounded-lg ${
          matchedResponse.success
            ? "bg-green-50 border-green-200"
            : "bg-red-50 border-red-200"
        }`}
      >
        <div className="font-medium text-base mb-2 flex items-center">
          📄 <span className="ml-2">{matchedResponse.fileName}</span>
        </div>

        {matchedResponse.success ? (
          <div className="text-sm">
            {/* Display document results in readable text format */}
            <div className="text-gray-700 space-y-3">
              {Array.isArray(matchedResponse?.data?.results) &&
              matchedResponse.data.results.length > 0 ? (
                matchedResponse.data.results.map((doc, docIndex) => (
                  <div
                    key={docIndex}
                    className="bg-white p-3 rounded-lg border shadow-sm"
                  >
                    <div className="space-y-2">
                      <div className="text-gray-700">
                        <strong>Document Type:</strong>{" "}
                        {doc.docType
                          ? doc.docType.replace(/_/g, " ").toUpperCase()
                          : "Unknown"}
                      </div>
                      <div className="text-gray-700">
                        <strong>Start Page:</strong> {doc.startPage || "N/A"}
                      </div>
                      <div className="text-gray-700">
                        <strong>End Page:</strong> {doc.endPage || "N/A"}
                      </div>
                      <div className="text-gray-700">
                        <strong>Confidence:</strong>{" "}
                        {doc.confidence ? doc.confidence : "N/A"}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-gray-500 text-sm">
                  No document data available to display
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="text-sm text-red-700 flex items-center">
            ❌ <span className="ml-2">Error: {matchedResponse.error}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default SplitPdfResults;
