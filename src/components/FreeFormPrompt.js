import React, { useContext, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { GlobalStateContext } from "../Context/appContext";
import { ENDPOINTS } from "../apiConfig";
import useEffectAfterInitialRender from "../customHook/useEffectAfterInitialRender";
import pLimit from "p-limit";
import { MD5 } from "crypto-js"; // Correct import
import * as XLSX from "xlsx"; // Import xlsx

const FreeFormPrompt = () => {
  // eslint-disable-next-line no-useless-escape
  const defaultText = `Perform an OCR and return JSON result only.`;

  const [inputValue, setInputValue] = useState(defaultText);

  const [loading, setLoading] = useState(false);

  const [traceIdsState, setTraceIds] = useState([]);

  const [traceIdStatus, setTraceIdStatus] = useState({});
  console.log(setTraceIdStatus);
  console.log(traceIdStatus);

  const prevTraceIdsStateRef = useRef(null);
  const [hasToastShown, setHasToastShown] = useState(false);
  // eslint-disable-next-line
  const [enableDownload, setEnableDownload] = useState(true);

  const { apiKey } = useContext(GlobalStateContext);

  const uploadedFiles = useSelector((state) => {
    return state?.file?.files;
  });

  // const { traceIdsResponse, setTraceIdsResponse } =
  //   useContext(GlobalStateContext);

  const {
    freeFormtraceIdsResponse,
    setFreeFormTraceIdsResponse,
    baseUrl,
    activeTabName,
    selectedSubTab,
  } = useContext(GlobalStateContext);

  console.log("freeformresponse", freeFormtraceIdsResponse);

  useEffectAfterInitialRender(() => {
    // Only show toast if traceIdsState becomes empty and if it wasn't already shown
    if (
      traceIdsState.length === 0 &&
      prevTraceIdsStateRef.current?.length > 0 &&
      !hasToastShown
    ) {
      toast.success("All files processed successfully!", {
        className: "bg-green-100 text-green-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "✅",
      });
      setHasToastShown(true); // Set flag to true to prevent showing toast again
      setEnableDownload(false);
    }

    // Update the previous state after the effect
    prevTraceIdsStateRef.current = traceIdsState;
  }, [traceIdsState, hasToastShown]);

  const generateMD5Hash = (data) => {
    if (!data) return null;
    return MD5(data.toLowerCase()).toString(); // Convert to lowercase before generating MD5 hash
  };

  const inProgressTraceIds = useRef(new Set()); // Tracks trace IDs in progress

  const handleSubmit = async () => {
    const traceIdsList = [];
    // const limit = pLimit(5); // Limit concurrency to 5

    if (!inputValue.trim()) {
      toast.error("Please enter a valid prompt before executing.", {
        className: "bg-red-100 text-red-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "🚨",
      });
      return;
    }

    // If no files uploaded, execute prompt-only flow
    if (!Array.isArray(uploadedFiles) || uploadedFiles.length === 0) {
      setLoading(true);
      try {
        const traceId = await createPromptOnlyTrace(
          inputValue,
          baseUrl,
          apiKey,
          selectedService
        );

        if (!traceId) {
          throw new Error("Failed to create trace for prompt.");
        }

        const [initialResult] = await makeInitialTraceIdCalls(
          [traceId],
          pLimit(1),
          baseUrl,
          apiKey,
          setFreeFormTraceIdsResponse
        );

        // Re-enable button right away; poll in background if needed
        setLoading(false);
        if (initialResult?.needsPolling) {
          pollAllInProgressTraceIds(
            [traceId],
            pLimit(1),
            baseUrl,
            apiKey,
            setFreeFormTraceIdsResponse
          ).catch(() => {});
        }

        setTraceIds((prevState) => [...prevState, traceId]);
        return;
      } catch (error) {
        console.error("Error:", error.message);
        toast.error(`${error.message}`, {
          className: "bg-red-100 text-red-600",
          position: "top-right",
          autoClose: 3000,
          theme: "colored",
          icon: "🚨",
        });
        setLoading(false);
        return;
      }
    }

    setLoading(true);

    try {
      const BATCH_SIZE = 15; // Process 10 files at a time
      const BATCH_INTERVAL = 3000; // 3 seconds between batches (configurable)
      const fileLimit = pLimit(5); // Concurrent API calls for file uploads
      const traceLimit = pLimit(10); // Concurrent trace ID checks

      // Split files into batches
      const fileBatches = [];
      for (let i = 0; i < uploadedFiles.length; i += BATCH_SIZE) {
        fileBatches.push(uploadedFiles.slice(i, i + BATCH_SIZE));
      }

      console.log(
        `Processing ${uploadedFiles.length} files in ${
          fileBatches.length
        } batches with ${BATCH_INTERVAL / 1000}s intervals`
      );

      // Array to collect all in-progress trace IDs from all batches
      const allInProgressTraceIds = [];

      // Process each batch sequentially with intervals
      for (let batchIndex = 0; batchIndex < fileBatches.length; batchIndex++) {
        const currentBatch = fileBatches[batchIndex];
        console.log(
          `\n=== Processing batch ${batchIndex + 1}/${
            fileBatches.length
          } with ${currentBatch.length} files ===`
        );

        // Step 1: Upload files in current batch and get trace IDs
        const batchTraceIds = await uploadFilesBatch(
          currentBatch,
          fileLimit,
          inputValue,
          baseUrl,
          apiKey
        );

        if (batchTraceIds.length === 0) {
          console.warn(`No trace IDs received for batch ${batchIndex + 1}`);
          continue;
        }

        console.log(
          `Batch ${batchIndex + 1} generated ${batchTraceIds.length} trace IDs`
        );
        traceIdsList.push(...batchTraceIds);

        // Step 2: Make FIRST API call for ALL trace IDs in this batch (no polling yet)
        const initialResults = await makeInitialTraceIdCalls(
          batchTraceIds,
          traceLimit,
          baseUrl,
          apiKey,
          setFreeFormTraceIdsResponse
        );

        // Step 3: Collect trace IDs that need polling for later
        const traceIdsNeedingPolling = initialResults
          .filter((result) => result.needsPolling)
          .map((result) => result.traceId);

        if (traceIdsNeedingPolling.length > 0) {
          allInProgressTraceIds.push(...traceIdsNeedingPolling);
          console.log(
            `Batch ${batchIndex + 1}: ${
              traceIdsNeedingPolling.length
            } trace IDs added to polling queue`
          );
        }

        const completedInBatch = initialResults.filter((r) =>
          ["fulfilled", "failed"].includes(r.status)
        ).length;
        console.log(
          `Batch ${
            batchIndex + 1
          } summary: ${completedInBatch} completed immediately, ${
            traceIdsNeedingPolling.length
          } need polling`
        );

        // Step 4: Wait before next batch (except for the last batch)
        if (batchIndex < fileBatches.length - 1) {
          console.log(`Waiting ${BATCH_INTERVAL / 1000}s before next batch...`);
          await new Promise((resolve) => setTimeout(resolve, BATCH_INTERVAL));
        }
      }

      console.log(`\n=== All batches completed ===`);
      console.log(
        `Total trace IDs needing polling: ${allInProgressTraceIds.length}`
      );

      // Step 5: Now poll ALL remaining in-progress trace IDs from all batches
      if (allInProgressTraceIds.length > 0) {
        console.log(
          `\n=== Starting polling phase for all remaining trace IDs ===`
        );
        // Re-enable the button before starting long polling
        setLoading(false);
        // Fire-and-forget polling so the UI is not blocked
        pollAllInProgressTraceIds(
          allInProgressTraceIds,
          traceLimit,
          baseUrl,
          apiKey,
          setFreeFormTraceIdsResponse
        ).catch(() => {});
      } else {
        console.log(`No trace IDs need polling - all completed immediately!`);
        setLoading(false);
      }
    } catch (error) {
      console.error("Error:", error.message);
      toast.error(`${error.message}`, {
        className: "bg-red-100 text-red-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "🚨",
      });
    } finally {
      setTraceIds((prevState) => [...prevState, ...traceIdsList]);
      // Ensure loading is not stuck in true in any scenario
      setLoading(false);
      console.log("All trace IDs:", traceIdsList);
    }
  };

  // Helper: create a trace for prompt-only (no files)
  const createPromptOnlyTrace = async (
    inputValue,
    baseUrl,
    apiKey,
    selectedService
  ) => {
    const apiUrl =
      baseUrl?.trim() && baseUrl !== ""
        ? `${baseUrl.trim()}/v1/llm/qna/conversations/async`
        : ENDPOINTS.QNA_CONVERSATION_ASYNC;

    const formData = new FormData();
    formData.append("prompt", inputValue);
    formData.append("tags", JSON.stringify(["playground", "free-form"]));
    if (selectedService) {
      formData.append("service_type", selectedService);
    }
    formData.append("enable_focus_area", "False");

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${
          apiKey?.trim()
            ? apiKey.trim()
            : "20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm"
        }`,
      },
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Failed to submit prompt (Status: ${response.status})`);
    }

    const result = await response.json();
    return result?.trace_id || null;
  };

  const uploadFilesBatch = async (
    files,
    fileLimit,
    inputValue,
    baseUrl,
    apiKey
  ) => {
    const apiUrl =
      baseUrl?.trim() && baseUrl !== ""
        ? `${baseUrl.trim()}/v1/llm/qna/conversations/async`
        : ENDPOINTS.QNA_CONVERSATION_ASYNC;

    const traceIds = [];

    const uploadTasks = files.map((file) =>
      fileLimit(async () => {
        try {
          const formData = new FormData();

          if (!(file instanceof File)) {
            console.error("The file object is not a valid File instance");
            throw new Error(`Invalid file instance: ${file.name}`);
          }

          formData.append("files", file);
          formData.append("prompt", inputValue);
          formData.append("tags", JSON.stringify(["playground", "free-form"]));
          formData.append("service_type", selectedService);
          formData.append("enable_focus_area", "False");

          // Debug log (optional)
          for (const [key, value] of formData.entries()) {
            console.log(`${key}:`, value);
          }

          const response = await fetch(apiUrl, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${
                apiKey?.trim()
                  ? apiKey.trim()
                  : "20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm"
              }`,
            },

            body: formData,
          });

          if (!response.ok) {
            throw new Error(
              `Failed to upload file: ${file.name} (Status: ${response.status})`
            );
          }

          const result = await response.json();

          if (result?.trace_id) {
            traceIds.push(result.trace_id);
            console.log(
              `✅ File uploaded: ${file.name} → Trace ID: ${result.trace_id}`
            );
          } else {
            console.warn(`⚠️ No trace ID received for file: ${file.name}`);
          }
        } catch (error) {
          console.error(`❌ Error uploading file ${file.name}:`, error.message);
          // Don't throw here to prevent one file failure from stopping the entire batch
        }
      })
    );

    await Promise.all(uploadTasks);
    return traceIds;
  };

  // Helper function to make initial trace ID calls (FIRST CALL ONLY)
  const makeInitialTraceIdCalls = async (
    traceIds,
    traceLimit,
    baseUrl,
    apiKey,
    setFreeFormTraceIdsResponse
  ) => {
    console.log(
      `Making initial trace ID calls for ${traceIds.length} trace IDs`
    );

    const makeInitialCall = async (traceId) => {
      try {
        const traceUrl = baseUrl
          ? `${baseUrl}/v1/trace_id/${traceId}`
          : ENDPOINTS.TRACE_ID(traceId);

        console.log(`🔍 Making FIRST call for trace ID: ${traceId}`);

        const response = await fetch(traceUrl, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${
              apiKey?.trim()
                ? apiKey.trim()
                : "20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm"
            }`,
          },
        });

        if (!response.ok) {
          if (response.status === 403) {
            console.error(`❌ Access forbidden for Trace ID ${traceId}`);
            return {
              traceId,
              status: "failed",
              error: "Access forbidden",
              needsPolling: false,
            };
          } else if (response.status === 404) {
            console.warn(
              `⏳ Trace ID ${traceId} not found on first call, will need polling`
            );
            return { traceId, status: "not_found", needsPolling: true };
          } else {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
        }

        const data = await response.json();

        const md5Hash = data.request_response
          ? generateMD5Hash(data.request_response)
          : null;

        const updatedData = { ...data, request_response_md5: md5Hash };

        setFreeFormTraceIdsResponse((prevState) => ({
          ...prevState,
          [traceId]: updatedData,
        }));

        console.log(
          `📊 Initial call for Trace ID ${traceId} - Status: ${data.status}`
        );

        // Check if processing is already complete
        if (["fulfilled", "failed"].includes(data.status)) {
          console.log(
            `✅ Trace ID ${traceId} already completed with status: ${data.status}`
          );
          return {
            traceId,
            status: data.status,
            data: updatedData,
            needsPolling: false,
          };
        }

        // Still in progress, will need polling
        return {
          traceId,
          status: "in_progress",
          data: updatedData,
          needsPolling: true,
        };
      } catch (error) {
        console.error(
          `❌ Error in initial call for trace ID ${traceId}:`,
          error.message
        );
        return {
          traceId,
          status: "error",
          error: error.message,
          needsPolling: true,
        };
      }
    };

    // Make initial calls for ALL trace IDs concurrently
    const initialTasks = traceIds.map((traceId) =>
      traceLimit(() => makeInitialCall(traceId))
    );

    const results = await Promise.all(initialTasks);

    // Log summary of initial calls
    const completed = results.filter((r) =>
      ["fulfilled", "failed"].includes(r.status)
    ).length;
    const needPolling = results.filter((r) => r.needsPolling).length;
    const errors = results.filter((r) => r.status === "error").length;

    console.log(
      `📈 Initial calls summary: ${completed} completed, ${needPolling} need polling, ${errors} errors`
    );

    return results;
  };

  // Helper function to poll ALL in-progress trace IDs from all batches
  const pollAllInProgressTraceIds = async (
    allTraceIds,
    traceLimit,
    baseUrl,
    apiKey,
    setFreeFormTraceIdsResponse
  ) => {
    console.log(
      `Starting polling phase for ${allTraceIds.length} trace IDs from all batches`
    );

    const pollTraceId = async (traceId) => {
      let attempts = 0;
      const maxAttempts = 60; // Maximum 30 minutes (60 * 30 seconds)

      console.log(`🔄 Starting polling for trace ID: ${traceId}`);

      while (attempts < maxAttempts) {
        try {
          // Wait before making the next call
          await new Promise((resolve) => setTimeout(resolve, 5000)); // Wait 30 seconds
          attempts++;

          const traceUrl = baseUrl
            ? `${baseUrl}/v1/trace_id/${traceId}`
            : ENDPOINTS.TRACE_ID(traceId);

          console.log(
            `🔄 Polling attempt ${attempts}/${maxAttempts} for trace ID: ${traceId}`
          );

          const response = await fetch(traceUrl, {
            method: "GET",
            headers: {
              Authorization: `Bearer ${
                apiKey?.trim()
                  ? apiKey.trim()
                  : "20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm"
              }`,
            },
          });

          if (!response.ok) {
            if (response.status === 403) {
              console.error(`❌ Access forbidden for Trace ID ${traceId}`);
              return { traceId, status: "failed", error: "Access forbidden" };
            } else if (response.status === 404) {
              console.warn(
                `⏳ Trace ID ${traceId} still not found, continuing polling... (${attempts}/${maxAttempts})`
              );
              continue;
            } else {
              throw new Error(`HTTP error! status: ${response.status}`);
            }
          }

          const data = await response.json();

          const md5Hash = data.request_response
            ? generateMD5Hash(data.request_response)
            : null;

          const updatedData = { ...data, request_response_md5: md5Hash };

          setFreeFormTraceIdsResponse((prevState) => ({
            ...prevState,
            [traceId]: updatedData,
          }));

          console.log(
            `📊 Polling trace ID ${traceId} - Status: ${data.status} (attempt ${attempts})`
          );

          // Check if processing is complete
          if (["fulfilled", "failed"].includes(data.status)) {
            console.log(
              `✅ Trace ID ${traceId} completed with status: ${data.status} after ${attempts} polling attempts`
            );
            return { traceId, status: data.status, data: updatedData };
          }

          // Still in progress, continue polling
          console.log(
            `⏳ Trace ID ${traceId} still in progress (polling attempt ${attempts}/${maxAttempts})`
          );
        } catch (error) {
          console.error(
            `❌ Error polling trace ID ${traceId} (attempt ${attempts}):`,
            error.message
          );

          if (attempts >= maxAttempts) {
            return { traceId, status: "failed", error: error.message };
          }

          // Continue polling on error (after waiting)
        }
      }

      // Max attempts reached
      console.error(
        `⏰ Trace ID ${traceId} exceeded maximum polling attempts (${maxAttempts})`
      );
      return {
        traceId,
        status: "timeout",
        error: "Maximum polling attempts exceeded",
      };
    };

    // Poll all in-progress trace IDs with concurrency limit
    const pollingTasks = allTraceIds.map((traceId) =>
      traceLimit(() => pollTraceId(traceId))
    );

    const results = await Promise.all(pollingTasks);

    // Log final summary
    const fulfilled = results.filter((r) => r.status === "fulfilled").length;
    const failed = results.filter((r) => r.status === "failed").length;
    const timeout = results.filter((r) => r.status === "timeout").length;

    console.log(`\n=== Final Polling Summary ===`);
    console.log(`✅ Fulfilled: ${fulfilled}`);
    console.log(`❌ Failed: ${failed}`);
    console.log(`⏰ Timeout: ${timeout}`);
    console.log(`📊 Total processed: ${results.length}`);

    return results;
  };

  useEffect(() => {
    const checkTraceStatus = async () => {
      const limit = pLimit(15); // Concurrency limit to 12 requests

      const checkSingleTraceId = async (traceId) => {
        let status = "in_progress";

        while (status === "in_progress") {
          try {
            const traceUrl = baseUrl
              ? `${baseUrl}/v1/trace_id/${traceId}`
              : ENDPOINTS.TRACE_ID(traceId);

            const response = await fetch(traceUrl, {
              method: "GET",
              headers: {
                Authorization: `Bearer ${
                  apiKey?.trim()
                    ? apiKey.trim()
                    : "20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm"
                }`,
              },
            });

            if (!response.ok) {
              if (response.status === 403) {
                console.error(`Access forbidden for Trace ID ${traceId}.`);
                status = "failed";
              } else {
                throw new Error(`HTTP error! status: ${response.status}`);
              }
            }

            const data = await response.json();

            const md5Hash = data.request_response
              ? generateMD5Hash(data.request_response)
              : null;

            const updatedData = { ...data, request_response_md5: md5Hash };

            setFreeFormTraceIdsResponse((prevState) => ({
              ...prevState,
              [traceId]: updatedData,
            }));

            if (["fulfilled", "failed"].includes(data.status)) {
              status = data.status;
              setTraceIds((prevState) =>
                prevState.filter((id) => id !== traceId)
              );
              inProgressTraceIds.current.delete(traceId);
            } else {
              console.log(`Trace ID ${traceId} is still in progress.`);
            }
          } catch (error) {
            console.error(`Error checking trace ID ${traceId}:`, error);
            status = "failed";
            inProgressTraceIds.current.delete(traceId);
          }

          if (status === "in_progress") {
            await new Promise((resolve) => setTimeout(resolve, 30000)); // Wait 30 seconds
          }
        }
      };

      // Filter new trace IDs that are not already in progress
      const newTraceIds = traceIdsState.filter(
        (traceId) => !inProgressTraceIds.current.has(traceId)
      );

      // Mark these new trace IDs as in progress
      newTraceIds.forEach((traceId) => inProgressTraceIds.current.add(traceId));

      // Create promises with concurrency limit
      const promises = newTraceIds.map((traceId) =>
        limit(() => checkSingleTraceId(traceId))
      );

      // Wait for all promises to resolve
      await Promise.all(promises);
    };

    if (traceIdsState.length > 0) {
      checkTraceStatus();
    }
  }, [
    traceIdsState,
    setFreeFormTraceIdsResponse,
    apiKey,
    baseUrl,
    setTraceIds,
  ]);

  const downloadExcel = () => {
    // Prepare the data for Excel export
    const data = Object.entries(freeFormtraceIdsResponse).map(
      ([
        traceId,
        { status, step, value, files, request_response, request_response_md5 },
      ]) => ({
        File: files ? files[0] : "Not Available",
        Status: status,
        Step: step,
        Value: value || "Not Available",
        Request_Response: request_response || "Not Available",
        FileName: request_response_md5 || "Not Available",
      })
    );

    // Create a new worksheet
    const ws = XLSX.utils.json_to_sheet(data);

    // Create a new workbook and add the worksheet
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Response Data");

    // Export the workbook as an Excel file
    XLSX.writeFile(wb, "trace_ids_response.xlsx");
  };

  const services = [
    { id: "vision_quest;minicmp2_6", name: "VISION QUEST;MINICMP2_6" },
    { id: "azure;docx-agent", name: "AZURE;DOCX-AGENT" },
    {
      id: "gcp;gemini-2.5-flash-preview-05-20",
      name: "GCP;GEMINI-2.5-FLASH-PREVIEW-05-20",
    },
    {
      id: "gcp;gemini-2.5-pro-preview-03-25",
      name: "GCP;GEMINI-2.5-PRO-PREVIEW-03-25",
    },
    {
      id: "gcp;gemini-2.5-flash-lite",
      name: "GCP_2_5_FLASH_LITE",
    },
    {
      id: "gcp;gemini-2.5-flash-lite-preview-09-2025",
      name: "GCP_2_5_FLASH_LITE_P_9_25",
    },
    { id: "azure;prebuilt-invoice", name: "AZURE;PREBUILT-INVOICE" },
    { id: "azure;prebuilt-document", name: "AZURE;PREBUILT-DOCUMENT" },
  ];

  const [selectedService, setSelectedService] = useState(
    "vision_quest;minicmp2_6"
  );
  console.log("chechSelected", selectedService);

  return (
    <>
      {activeTabName === "Free Form" && selectedSubTab === "Schema" && (
        <div className="flex flex-col justify-center items-center w-full">
          <div className="flex items-center justify-center my-5">
            {/* custom url  */}
          </div>
          {/* Service Dropdown */}
          <div className="flex flex-col gap-2 mb-4 w-full">
            <label className="text-sm font-semibold p-1">Service</label>
            <select
              className="border p-4 w-full rounded border-gray-400"
              value={selectedService}
              onChange={(e) => setSelectedService(e.target.value)}
            >
              <option value="" disabled>
                Select a Service
              </option>
              {services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-grow mb-4 overflow-hidden w-full">
            <textarea
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              defaultValue={defaultText}
              className="w-full placeholder:text-black placeholder:p-1 h-[600px] p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 "
              placeholder="Enter your prompt"
            />
          </div>
          <button
            onClick={handleSubmit}
            className={`${
              loading
                ? "bg-blue-300 cursor-not-allowed"
                : "bg-blue-700 hover:bg-blue-600"
            } text-white font-bold py-2 px-4 w-full rounded-md`}
            disabled={loading}
          >
            {loading ? "Executing..." : "Execute"}
          </button>

          {Object.keys(freeFormtraceIdsResponse).length > 0 && (
            <>
              {Object.values(freeFormtraceIdsResponse).some(
                (response) => response.status === "in_progress"
              ) ? (
                <button
                  onClick={() => downloadExcel(freeFormtraceIdsResponse)}
                  className="mt-4 text-white font-bold py-2 px-4 w-full my-5 rounded-md bg-yellow-600"
                >
                  Requests In Progress... Download Excel Anyway
                </button>
              ) : (
                <button
                  onClick={() => downloadExcel(freeFormtraceIdsResponse)}
                  className="mt-4 text-white font-bold py-2 px-4 w-full my-5 rounded-md bg-green-700 hover:bg-green-600"
                >
                  Download Excel File
                </button>
              )}
            </>
          )}
        </div>
      )}
    </>
  );
};

export default FreeFormPrompt;
