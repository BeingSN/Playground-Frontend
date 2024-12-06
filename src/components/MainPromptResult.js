import React, { useState, useEffect } from "react";
import { Tooltip } from "react-tooltip";

const MainPromptResult = ({
  traceId,
  status,
  step,
  value,
  file,
  fulfilledData,
  md5Hash, // Receiving the MD5 hash directly from parent
}) => {
  console.log("file in vendor", file);
  const [currentStatus, setCurrentStatus] = useState(status);
  const [currentValue, setCurrentValue] = useState(value);
  const [currentRequestResponse, setCurrentRequestResponse] =
    useState(fulfilledData);
  console.log("inside mainprompt", currentRequestResponse);

  // Re-render component if the status changes (from "in_progress" to "fulfilled")
  useEffect(() => {
    setCurrentStatus(status);
    setCurrentValue(value);
    setCurrentRequestResponse(fulfilledData);
  }, [status, value, fulfilledData]);

  const getFileName = (fileName) => {
    const MAX_LENGTH = 30;

    if (!fileName) return "";

    if (fileName.length > MAX_LENGTH) {
      const truncatedName = fileName.substring(0, MAX_LENGTH) + "...";
      return (
        <>
          <span
            data-tooltip-id="fileNameTooltip"
            data-tooltip-content={fileName}
          >
            {truncatedName}
          </span>
          <Tooltip
            id="fileNameTooltip"
            style={{
              fontSize: "10px", // Adjust this value for smaller text
            }}
          />
        </>
      );
    }

    return fileName;
  };

  if (currentStatus === "in_progress") {
    return (
      <div className="p-4 border rounded-lg shadow-md bg-white mb-4 mt-4">
        <h2 className="text-xl font-bold text-blue-600">
          File: {getFileName(file[0])}
        </h2>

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
          <p>
            <strong>FileName:</strong> {"Still processing..."}
          </p>
        </div>
      </div>
    );
  }

  if (currentStatus === "fulfilled") {
    return (
      <div className="p-4 border rounded-lg shadow-md bg-white mb-4">
        <h2 className="text-xl font-bold text-blue-600">
          File: {getFileName(file[0])}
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
          <p>
            <strong>FileName:</strong> {md5Hash || "Still processing..."}{" "}
            {/* Display MD5 hash */}
          </p>
        </div>
      </div>
    );
  }

  return null; // Return nothing if no valid status
};

export default MainPromptResult;
