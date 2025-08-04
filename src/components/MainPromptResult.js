import React, { useState, useEffect } from "react";
import JsonModal from "./Modals/JsonModal";
import { RxCross2 } from "react-icons/rx";

const MainPromptResult = ({
  traceId,
  status,
  step,
  value,
  file,
  fulfilledData,
  md5Hash,
  data, // Receiving the MD5 hash directly from parent
  index,
  setTraceIdsResponse,
  estimated_time,
}) => {
  const [currentStatus, setCurrentStatus] = useState(status);
  const [currentValue, setCurrentValue] = useState(value);
  const [currentRequestResponse, setCurrentRequestResponse] =
    useState(fulfilledData);

  console.log("esitmatedTime", estimated_time, traceId);
  console.log(currentStatus);

  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);
  const [jsonData, setJsonData] = useState({});

  // Re-render component if the status changes (from "in_progress" to "fulfilled")
  useEffect(() => {
    setCurrentStatus(status);
    setCurrentValue(value);
    setCurrentRequestResponse(fulfilledData);
  }, [status, value, fulfilledData]);

  const getFileName = (fileName) => {
    if (!fileName) return "";

    return (
      <div className="w-96 text-md font-semibold break-words whitespace-normal overflow-wrap ">
        {fileName}
      </div>
    );
  };

  const renderFileName = () => {
    if (!file || file.length === 0) return "No file uploaded";

    return getFileName(file[0]); // Assuming file[0] contains the file name
  };

  const handleViewJson = (data, traceId) => {
    if (!data || !traceId) {
      console.error("Invalid data or traceId");
      return;
    }

    // Find the matching data for the traceId
    const matchingData = data[traceId];

    if (matchingData) {
      // Set the JSON data and open the modal
      setJsonData(matchingData);
      setIsJsonModalOpen(true);
    } else {
      console.error(`TraceId: ${traceId} not found in data`);
    }
  };

  const handleClear = (traceIdToRemove) => {
    console.log("handleClearByTraceId called with traceId:", traceIdToRemove);

    setTraceIdsResponse((prev) => {
      console.log("Previous traceIdsResponse:", prev);

      if (prev.hasOwnProperty(traceIdToRemove)) {
        const newData = { ...prev };
        delete newData[traceIdToRemove];
        console.log("Successfully deleted traceId:", traceIdToRemove);
        console.log("New data after deletion:", newData);
        return newData;
      } else {
        console.log("TraceId not found:", traceIdToRemove);
        return prev;
      }
    });
  };
  const statusClasses = "text-yellow-600";
  const fulfilledStatusClasses = "text-green-600";
  const cardBackground = "bg-white";
  const textColor = "text-black";

  // In-progress status layout
  if (currentStatus === "in_progress") {
    const closeJsonModal = () => {
      setIsJsonModalOpen(false);
    };

    return (
      <div className={`p-6 ${cardBackground} rounded-lg shadow-lg mb-6`}>
        <div className="space-y-2">
          {/* File Section */}
          <div className="flex items-center space-x-4">
            <h2 className={`text-sm font-semibold ${textColor}`}>
              <strong>File:</strong>
            </h2>
            <div className="text-sm text-gray-600">{renderFileName()}</div>

            {estimated_time?.estimated_execution_time_utc && (
              <div className="text-xs font-bold text-gray-800">
                <strong className="mr-2">Est. Completion:</strong>
                <span>
                  {new Date(
                    estimated_time.estimated_execution_time_utc
                  ).toLocaleString(undefined, {
                    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, // User's local time zone
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                    hour12: true, // Set to false for 24-hour format
                  })}
                </span>
              </div>
            )}
          </div>

          {/* Status Section */}
          <div className="flex items-center space-x-4">
            <p className={`text-sm font-semibold ${textColor}`}>
              <strong>Status:</strong>
            </p>

            <span
              className={`text-sm capitalize font-bold ${statusClasses} mx-2`}
            >
              {currentStatus}
            </span>
          </div>

          {/* Details Section */}
          <div>
            <p className={`text-sm font-semibold ${textColor} mb-2`}>
              <strong>Step:</strong> {step}
            </p>
            <p className={`text-sm font-semibold ${textColor} mb-2`}>
              <strong>Value:</strong> {currentValue || "Processing..."}
            </p>
            <p className={`text-sm font-semibold ${textColor} mb-2`}>
              <strong>Request Response:</strong>{" "}
              {currentRequestResponse || "Still processing..."}
            </p>
            <p className={`text-sm font-semibold ${textColor}`}>
              <strong>FileName:</strong> {"Still processing..."}
            </p>

            {/* Trace ID and View JSON Button */}
            <div className="w-full flex justify-between items-center mt-4">
              <div className="flex items-center space-x-4">
                <div className="text-xs font-bold text-gray-800">
                  <strong className="mr-2">Trace ID:</strong>
                  <span
                    className={traceId ? "text-xs font-bold text-gray-800" : ""}
                  >
                    {traceId || "N/A"}
                  </span>
                </div>
              </div>

              <button
                onClick={() => handleViewJson(data, traceId)}
                className="px-3 py-2 bg-purple-500 text-white rounded-md"
              >
                View JSON
              </button>
            </div>
            {isJsonModalOpen && (
              <JsonModal
                isOpen={isJsonModalOpen}
                closeModal={closeJsonModal}
                data={jsonData}
                file={renderFileName()}
              />
            )}
          </div>
        </div>
      </div>
    );
  }

  // Fulfilled status layout
  if (currentStatus === "fulfilled") {
    const closeJsonModal = () => {
      setIsJsonModalOpen(false);
    };
    return (
      <div className={`p-6 ${cardBackground} rounded-lg shadow-lg mb-6`}>
        <div className="space-y-2">
          {/* File Section */}
          <div className="relative flex justify-between">
            <div>
              <h2 className={`text-sm font-semibold ${textColor}`}>
                <strong>File:</strong>
              </h2>
              <div className="text-sm text-gray-600 mx-2">
                {renderFileName()}
              </div>
            </div>
            <div>
              <button
                onClick={() => handleClear(traceId)}
                className="text-red-500 hover:text-red-700"
              >
                <RxCross2 className="w-6 h-6" />
              </button>
            </div>
          </div>

          {/* Status Section */}
          <div className="flex items-center">
            <p className={`text-sm font-semibold ${textColor}`}>
              <strong>Status:</strong>
            </p>
            <span
              className={`text-sm font-bold capitalize ${fulfilledStatusClasses} mx-2`}
            >
              {currentStatus}
            </span>
          </div>

          {/* Details Section */}
          <div>
            <p className={`text-sm font-semibold ${textColor} mb-2`}>
              <strong>Step:</strong> {step}
            </p>
            <p className={`text-sm font-semibold ${textColor} mb-2`}>
              <strong>Value:</strong> {currentValue}
            </p>
            <p className={`text-sm font-semibold ${textColor} mb-2`}>
              <strong>Request Response:</strong> {currentRequestResponse}
            </p>
            <p className={`text-sm font-semibold ${textColor}`}>
              <strong>FileName:</strong> {md5Hash || "Still processing..."}{" "}
            </p>

            {/* Trace ID and View JSON Button */}
            <div className="w-full flex justify-between items-center">
              <div className="flex items-center space-x-4">
                <div className="text-xs font-bold text-gray-800">
                  <strong className="mr-2">Trace ID:</strong>
                  <span
                    className={traceId ? "text-xs font-bold text-gray-800" : ""}
                  >
                    {traceId || "N/A"}
                  </span>
                </div>
              </div>

              <button
                onClick={() => handleViewJson(data, traceId)}
                className="px-3 py-2 bg-purple-500 text-white rounded-md"
              >
                View Json
              </button>
            </div>
            {isJsonModalOpen && (
              <JsonModal
                isOpen={isJsonModalOpen}
                closeModal={closeJsonModal}
                data={jsonData}
                file={renderFileName()}
              />
            )}
          </div>
        </div>
      </div>
    );
  }

  return null; // Return nothing if no valid status
};

export default MainPromptResult;
