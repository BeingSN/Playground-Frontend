import React, { useState, useEffect } from "react";

const MainPromptResult = ({
  traceId,
  status,
  step,
  value,
  file,
  fulfilledData,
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

  if (currentStatus === "in_progress") {
    return (
      <div className="p-4 border rounded-lg shadow-md bg-white mb-4 mt-4">
        <h2 className="text-xl font-bold text-blue-600">File: {file[0]}</h2>
        <div className="text-sm text-gray-500">
          Status: <span className="text-yellow-600">{currentStatus}</span>
        </div>
        <div className="mt-2">
          <p>
            <strong>Step:</strong> {step}
          </p>
          <p>
            <strong>Value:</strong> {currentValue || "Processing..."}
          </p>
          <p>
            <strong>Request Response:</strong>{" "}
            {currentRequestResponse || "Still processing..."}
          </p>
        </div>
      </div>
    );
  }

  if (currentStatus === "fulfilled") {
    return (
      <div className="p-4 border rounded-lg shadow-md bg-white mb-4">
        <h2 className="text-xl font-bold text-blue-600">
          File: {file[0] || "Not Available"}
        </h2>
        <div className="text-sm text-gray-500">
          Status: <span className="text-green-600">{currentStatus}</span>
        </div>
        <div className="mt-2">
          <p>
            <strong>Step:</strong> {step}
          </p>
          <p>
            <strong>Value:</strong> {currentValue}
          </p>
          <p>
            <strong>Request Response:</strong> {currentRequestResponse}
          </p>
        </div>
      </div>
    );
  }

  return null; // Return nothing if no valid status
};

export default MainPromptResult;
