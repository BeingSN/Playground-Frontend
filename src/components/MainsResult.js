import React, { useContext, useEffect, useState } from "react";
import { GlobalStateContext } from "../Context/appContext";
import MainPromptResult from "./MainPromptResult";
import { ENDPOINTS } from "../apiConfig";
import { toast } from "react-toastify";

const MainsResult = () => {
  const [traceIdsState, setTraceIds] = useState([]);

  const [traceIdStatus, setTraceIdStatus] = useState({});
  console.log(traceIdStatus);

  const [loading, setLoading] = useState(false);
  console.log(loading, setLoading);

  const { apiKey } = useContext(GlobalStateContext);

  useEffect(() => {
    let activePollingPromises = new Map(); // Track active polling promises
    const MAX_RETRY_ATTEMPTS = 3; // Maximum retry attempts for failed API calls
    const failedTraceIds = new Set(); // Track trace IDs that have permanently failed

    const checkTraceStatus = async () => {
      // Create a function to check a single trace ID
      const checkSingleTraceId = async (traceId) => {
        console.log(`Starting polling for trace ID: ${traceId}`);

        // Move retryCount outside the loop to fix ESLint error
        const pollTraceId = async (currentRetryCount = 0) => {
          try {
            const response = await fetch(ENDPOINTS.TRACE_ID(traceId), {
              method: "GET",

              // headers: {
              //   apiKey: "fGZ2faFYUVBTl4anBLG5mu2WUXdYSyrN",
              // },
              headers: {
                Authorization: `Bearer ${
                  apiKey?.trim()
                    ? apiKey.trim()
                    : "20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm"
                }`,
              },
            });

            // Check if response is ok
            if (!response.ok) {
              throw new Error(
                `HTTP ${response.status}: ${response.statusText}`
              );
            }

            const data = await response.json();

            // Update the status for this trace ID
            setTraceIdStatus((prevState) => ({
              ...prevState,
              [traceId]: data,
            }));

            if (data.status === "fulfilled") {
              console.log(`Trace ID ${traceId} completed successfully.`);
              // Remove from active polling and trace IDs list
              setTraceIds((prevState) =>
                prevState.filter((id) => id !== traceId)
              );
              activePollingPromises.delete(traceId);
              return; // Exit successfully
            } else if (data.status === "failed") {
              console.log(`Trace ID ${traceId} has failed.`);
              // Remove from active polling and trace IDs list
              setTraceIds((prevState) =>
                prevState.filter((id) => id !== traceId)
              );
              activePollingPromises.delete(traceId);
              failedTraceIds.add(traceId);

              // Show error notification (assuming toast is available in scope)
              if (typeof toast !== "undefined") {
                toast.error(`Processing failed for trace ID: ${traceId}`, {
                  className: "bg-red-100 text-red-600",
                  position: "top-right",
                  autoClose: 3000,
                  theme: "colored",
                  icon: "❌",
                });
              }

              return; // Exit on failure status
            } else {
              // Status is still in_progress, continue polling
              console.log(`Trace ID ${traceId} is still in progress...`);
              // Wait for 30 seconds before checking again
              await new Promise((resolve) => setTimeout(resolve, 30000));
              return pollTraceId(0); // Reset retry count on successful call, continue polling
            }
          } catch (error) {
            const nextRetryCount = currentRetryCount + 1;
            console.error(
              `Error checking trace ID ${traceId} (attempt ${nextRetryCount}/${MAX_RETRY_ATTEMPTS}):`,
              error
            );

            // Check if it's a CORS error or network error
            if (
              error.name === "TypeError" &&
              error.message.includes("Failed to fetch")
            ) {
              console.error(`CORS or network error for trace ID ${traceId}`);
            }

            if (nextRetryCount >= MAX_RETRY_ATTEMPTS) {
              console.error(
                `Max retry attempts reached for trace ID ${traceId}. Removing from polling.`
              );

              // Remove from active polling and trace IDs list
              setTraceIds((prevState) =>
                prevState.filter((id) => id !== traceId)
              );
              activePollingPromises.delete(traceId);
              failedTraceIds.add(traceId);

              // Show error notification (assuming toast is available in scope)
              if (typeof toast !== "undefined") {
                toast.error(
                  `Failed to poll trace ID ${traceId} after ${MAX_RETRY_ATTEMPTS} attempts. Removing from queue.`,
                  {
                    className: "bg-red-100 text-red-600",
                    position: "top-right",
                    autoClose: 5000,
                    theme: "colored",
                    icon: "🚨",
                  }
                );
              }

              return; // Exit after max retries
            }

            // Wait a bit longer before retrying on error
            await new Promise((resolve) =>
              setTimeout(resolve, 5000 * nextRetryCount)
            );
            return pollTraceId(nextRetryCount); // Retry with incremented count
          }
        };

        try {
          await pollTraceId(0);
        } catch (error) {
          console.error(`Fatal error polling trace ID ${traceId}:`, error);
          activePollingPromises.delete(traceId);
          failedTraceIds.add(traceId);

          // Remove from trace IDs list
          setTraceIds((prevState) => prevState.filter((id) => id !== traceId));
        }
      };

      // Get new trace IDs that aren't already being polled and haven't permanently failed
      const newTraceIds = traceIdsState.filter(
        (traceId) =>
          !activePollingPromises.has(traceId) && !failedTraceIds.has(traceId)
      );

      if (newTraceIds.length > 0) {
        console.log(
          `Starting polling for ${newTraceIds.length} new trace IDs:`,
          newTraceIds
        );

        // Start polling for new trace IDs
        newTraceIds.forEach((traceId) => {
          const pollingPromise = checkSingleTraceId(traceId);
          activePollingPromises.set(traceId, pollingPromise);
        });
      }

      // Log current polling status
      if (activePollingPromises.size > 0) {
        console.log(
          `Currently polling ${activePollingPromises.size} trace IDs`
        );
      }

      if (failedTraceIds.size > 0) {
        console.log(
          `${failedTraceIds.size} trace IDs have permanently failed and been removed from polling`
        );
      }
    };

    // Only start polling if there are trace IDs to process
    if (traceIdsState.length > 0) {
      checkTraceStatus();
    }

    // Cleanup function to handle component unmount
    return () => {
      console.log("Cleaning up polling processes...");
      activePollingPromises.clear();
    };
  }, [traceIdsState, apiKey]); // This will trigger whenever new trace IDs are added

  const {
    traceIdsResponse,
    setTraceIdsResponse,
    activeTabName,
    selectedSubTab,
    selectedFileForPreview,
  } = useContext(GlobalStateContext);
  console.log("traceIdResponse", traceIdsResponse);
  console.log("fileSelected", selectedFileForPreview);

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
