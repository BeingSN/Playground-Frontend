import React, { useContext, useEffect, useState } from "react";
import { GlobalStateContext } from "../Context/appContext";
import { ENDPOINTS } from "../apiConfig";
import FreeFormMainPromptResult from "./FreeFormMainPromptResult";

const FreeForm = () => {
  const [traceIdsState, setTraceIds] = useState([]);

  const [traceIdStatus, setTraceIdStatus] = useState({});
  console.log(traceIdStatus);

  const [loading, setLoading] = useState(false);
  console.log(loading, setLoading);

  const {
    freeFormtraceIdsResponse,
    setFreeFormTraceIdsResponse,
    baseUrl,
    activeTabName,
    selectedSubTab,
    selectedFileForPreview,
  } = useContext(GlobalStateContext);

  console.log("freeForm data", freeFormtraceIdsResponse);

  useEffect(() => {
    const checkTraceStatus = async () => {
      // Create a function to check a single trace ID
      const checkSingleTraceId = async (traceId) => {
        let status = "in_progress";

        // Construct the traceId URL
        const traceIdUrl = baseUrl
          ? `${baseUrl.replace(/\/+$/, "")}/v1/trace_id/${traceId}`
          : ENDPOINTS.TRACE_ID(traceId);

        while (status === "in_progress") {
          try {
            const response = await fetch(traceIdUrl, {
              method: "GET",
              // headers: {
              //   apiKey: "fGZ2faFYUVBTl4anBLG5mu2WUXdYSyrN",
              // },
              headers: {
                Authorization:
                  "Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm",
              },
            });

            const data = await response.json();

            setTraceIdStatus((prevState) => ({
              ...prevState,
              [traceId]: data,
            }));

            if (data.status === "fulfilled" || data.status === "failed") {
              status = data.status;

              setTraceIds((prevState) =>
                prevState.filter((id) => id !== traceId)
              );

              if (status === "failed") {
                console.log(`Trace ID ${traceId} has failed.`);
              }
            } else {
              console.log(`Trace ID ${traceId} is still in progress.`);
            }
          } catch (error) {
            console.error(`Error checking trace ID ${traceId}:`, error);
          }

          // Wait for 30 seconds before retrying
          await new Promise((resolve) => setTimeout(resolve, 30000));
        }
      };

      // Create an array of promises to check the trace IDs concurrently
      const promises = [];
      for (let i = 0; i < traceIdsState.length; i++) {
        promises.push(checkSingleTraceId(traceIdsState[i]));
      }

      // Limit concurrency by only running maxConcurrentRequests at once
      while (promises.length > 0) {
        await Promise.all(promises.splice(0, 5)); // Limit to 5 concurrent requests at a time
      }
    };

    if (traceIdsState.length > 0) {
      checkTraceStatus();
    }
  }, [traceIdsState, baseUrl]);

  return (
    <>
      {activeTabName === "Free Form" &&
        selectedSubTab === "Compare" &&
        (() => {
          const allEntries = Object.entries(
            freeFormtraceIdsResponse
          );

          const filteredTraces = selectedFileForPreview?.name
            ? allEntries.filter(([traceId, traceData]) => {
                const traceFiles = Array.isArray(traceData?.files)
                  ? traceData.files
                  : [];
                // Include entries for the selected file OR prompt-only entries
                // Use strict exact matching for file comparison
                return (
                  traceFiles.some(
                    (fileName) => fileName === selectedFileForPreview.name
                  ) || traceFiles.length === 0
                );
              })
            : allEntries; // When no file selected, show all traces (both file-based and prompt-only)

          return filteredTraces.map(
            (
              [
                traceId,
                {
                  status,
                  step,
                  value,
                  files,
                  request_response,
                  request_response_md5,
                  estimated_time,
                },
              ],
              filteredIndex
            ) => {
              // Calculate the correct original index for the traceId
              const allKeys = Object.keys(freeFormtraceIdsResponse);
              const originalIndex = allKeys.indexOf(traceId);

              return (
                <FreeFormMainPromptResult
                  key={traceId}
                  traceId={traceId}
                  status={status}
                  step={step}
                  value={value}
                  file={files}
                  fulfilledData={request_response}
                  md5Hash={request_response_md5}
                  data={freeFormtraceIdsResponse}
                  index={originalIndex} // Pass the correct original index
                  setFreeFormTraceIdsResponse={setFreeFormTraceIdsResponse}
                  estimated_time={estimated_time}
                />
              );
            }
          );
        })()}
    </>
  );
};

export default FreeForm;
