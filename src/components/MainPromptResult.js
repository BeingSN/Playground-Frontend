import React, { useState, useEffect } from "react";

const MainPromptResult = ({
  traceId,
  status,
  step,
  value,
  file,
  fulfilledData,
  md5Hash, // Receiving the MD5 hash directly from parent
}) => {
  const [currentStatus, setCurrentStatus] = useState(status);
  const [currentValue, setCurrentValue] = useState(value);
  const [currentRequestResponse, setCurrentRequestResponse] =
    useState(fulfilledData);

  // Re-render component if the status changes (from "in_progress" to "fulfilled")
  useEffect(() => {
    setCurrentStatus(status);
    setCurrentValue(value);
    setCurrentRequestResponse(fulfilledData);
  }, [status, value, fulfilledData]);

  const getFileName = (fileName) => {
    if (!fileName) return "";

    return (
      <div className="w-full text-md font-bold text-black max-w-[800px] break-words whitespace-normal overflow-wrap">
        {fileName}
      </div>
    );
  };

  const renderFileName = () => {
    if (!file || file.length === 0) return "No file uploaded";

    return getFileName(file[0]); // Assuming file[0] contains the file name
  };

  // In-progress status layout
  if (currentStatus === "in_progress") {
    return (
      <div className="p-6 bg-white rounded-lg shadow-lg mb-6">
        <div className="space-y-6">
          {/* File Section */}
          <div className="flex items-center space-x-4">
            <h2 className="text-md font-semibold text-black">File:</h2>
            <div className="text-sm text-gray-600">{renderFileName()}</div>
          </div>

          {/* Status Section */}
          <div className="flex items-center space-x-4">
            <p className="text-sm font-medium text-black">Status:</p>
            <span className="text-sm font-semibold text-yellow-600">
              {currentStatus}
            </span>
          </div>

          {/* Details Section */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
            <div>
              <p className="text-sm font-semibold text-black mb-2">
                <strong>Step:</strong> {step}
              </p>
              <p className="text-sm font-semibold text-black mb-2">
                <strong>Value:</strong> {currentValue || "Processing..."}
              </p>
              <p className="text-sm font-semibold text-black mb-2">
                <strong>Request Response:</strong>{" "}
                {currentRequestResponse || "Still processing..."}
              </p>
              {/* FileName Section (moved below Request Response) */}
              <p className="text-sm font-semibold text-black">
                <strong>FileName:</strong> {"Still processing..."}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Fulfilled status layout
  if (currentStatus === "fulfilled") {
    return (
      <div className="p-6 bg-white rounded-lg shadow-lg mb-6">
        <div className="space-y-6">
          {/* File Section */}
          <div className="flex items-center space-x-4">
            <h2 className="text-md font-semibold text-black">File:</h2>
            <div className="text-sm text-gray-600">{renderFileName()}</div>
          </div>

          {/* Status Section */}
          <div className="flex items-center space-x-4">
            <p className="text-sm font-medium text-black">Status:</p>
            <span className="text-sm font-semibold text-green-600">
              {currentStatus}
            </span>
          </div>

          {/* Details Section */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
            <div>
              <p className="text-sm font-semibold text-black mb-2">
                <strong>Step:</strong> {step}
              </p>
              <p className="text-sm font-semibold text-black mb-2">
                <strong>Value:</strong> {currentValue}
              </p>
              <p className="text-sm font-semibold text-black mb-2">
                <strong>Request Response:</strong> {currentRequestResponse}
              </p>
              {/* FileName Section (below Request Response) */}
              <p className="text-sm font-semibold text-black">
                <strong>FileName:</strong> {md5Hash || "Still processing..."}{" "}
                {/* Display MD5 hash */}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null; // Return nothing if no valid status
};

export default MainPromptResult;
