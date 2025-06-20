import React, { useContext, useEffect, useState } from "react";
import { GlobalStateContext } from "../Context/appContext";
import MainPromptResult from "./MainPromptResult";
import { ENDPOINTS } from "../apiConfig";

const MainsResult = () => {
  const [traceIdsState, setTraceIds] = useState([]);

  const [traceIdStatus, setTraceIdStatus] = useState({});
  console.log(traceIdStatus);

  const [loading, setLoading] = useState(false);
  console.log(loading, setLoading);

  const {
    traceIdsResponse,
    setTraceIdsResponse,
    activeTabName,
    selectedSubTab,
    selectedFileForPreview,
  } = useContext(GlobalStateContext);
  console.log("traceIdResponse", traceIdsResponse);
  console.log("fileSelected", selectedFileForPreview);

  useEffect(() => {
    const checkTraceStatus = async () => {
      // Create a function to check a single trace ID
      const checkSingleTraceId = async (traceId) => {
        let status = "in_progress"; // Initial status

        while (status === "in_progress") {
          try {
            const response = await fetch(ENDPOINTS.TRACE_ID(traceId), {
              method: "GET",
              headers: {
                Authorization: `Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm`,
              },
            });

            const data = await response.json();

            setTraceIdStatus((prevState) => ({
              ...prevState,
              [traceId]: data, // Store status of the traceId
            }));
            // If status is fulfilled, remove the trace ID from the list
            if (data.status === "fulfilled") {
              status = "fulfilled";
              setTraceIds((prevState) =>
                prevState.filter((id) => id !== traceId)
              );
            } else if (data.status === "failed") {
              // If status is failed, remove the trace ID from the list
              status = "failed";
              setTraceIds((prevState) =>
                prevState.filter((id) => id !== traceId)
              );
              console.log(`Trace ID ${traceId} has failed.`);
            } else {
              // If status is in_progress, continue checking
              console.log(`Trace ID ${traceId} is still in progress.`);
            }
          } catch (error) {
            console.error(`Error checking trace ID ${traceId}:, error`);
          }

          // Wait for 15 seconds before checking again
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
  }, [traceIdsState]);

  return (
    <>
      {activeTabName === "Vendor Identifier" &&
        selectedSubTab === "Compare" &&
        Object.entries(traceIdsResponse)
          .filter(([_, { files }]) =>
            files?.includes(selectedFileForPreview?.name)
          )
          .map(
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
              index
            ) => {
              return (
                <MainPromptResult
                  key={traceId}
                  traceId={traceId}
                  status={status}
                  step={step}
                  value={value}
                  file={files}
                  fulfilledData={request_response}
                  md5Hash={request_response_md5}
                  data={traceIdsResponse}
                  index={index}
                  setTraceIdsResponse={setTraceIdsResponse}
                  estimated_time={estimated_time}
                />
              );
            }
          )}
    </>
  );
};

export default MainsResult;
