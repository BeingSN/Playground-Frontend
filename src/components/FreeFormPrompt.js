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

  useEffect(() => {
    const checkTraceStatus = async () => {
      const limit = pLimit(10); // Concurrency limit to 10 requests

      const checkSingleTraceId = async (traceId) => {
        let status = "in_progress";

        // Construct the trace URL upfront just like we did earlier
        const normalizedBaseUrl = baseUrl?.trim().replace(/\/+$/, "");
        const traceUrl = normalizedBaseUrl
          ? `${normalizedBaseUrl}/v1/trace_id/${traceId}`
          : ENDPOINTS.TRACE_ID(traceId);

        while (status === "in_progress") {
          try {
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
            await new Promise((resolve) => setTimeout(resolve, 30000));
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
    baseUrl,
    apiKey,
    setTraceIds,
  ]);

  // const handleSubmit = async () => {
  //   const traceIdsList = []; // Temporary array to collect all trace IDs.
  //   const limit = pLimit(5); // Limit to 5 concurrent requests

  //   // Validate inputs
  //   if (!inputValue.trim()) {
  //     toast.error("Please enter a valid prompt before executing.", {
  //       className: "bg-red-100 text-red-600",
  //       position: "top-right",
  //       autoClose: 3000,
  //       theme: "colored",
  //       icon: "🚨",
  //     });
  //     return;
  //   }

  //   if (!Array.isArray(uploadedFiles) || uploadedFiles.length === 0) {
  //     toast.error("Please upload at least one valid file before executing.", {
  //       className: "bg-red-100 text-red-600",
  //       position: "top-right",
  //       autoClose: 3000,
  //       theme: "colored",
  //       icon: "🚨",
  //     });
  //     return;
  //   }

  //   // Set loading state before starting to disable button
  //   setLoading(true);

  //   try {
  //     setLoading(true);
  //     // Map files to a promise with `pLimit` to handle concurrency
  //     const tasks = uploadedFiles.map((file) =>
  //       limit(async () => {
  //         const formData = new FormData();

  //         if (!(file instanceof File)) {
  //           console.error("The file object is not a valid File instance");
  //           throw new Error("Invalid file instance");
  //         }

  //         formData.append("files", file);
  //         formData.append("prompt", inputValue);
  //         formData.append("enable_focus_area", "false");
  //         formData.append("tags", JSON.stringify(["playground", "freeform"]));

  //         // Debugging: Log the FormData contents to ensure correct structure
  //         for (const [key, value] of formData.entries()) {
  //           console.log(`${key}:`, value);
  //         }

  //         // API request
  //         const response = await fetch(`${ENDPOINTS.QNA_CONVERSATION_ASYNC}`, {
  //           method: "POST",
  //           headers: {
  //             Authorization:
  //               "Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm",
  //           },
  //           body: formData, // Send the FormData object
  //         });

  //         if (!response.ok) {
  //           throw new Error(`Failed to upload file: ${file.name}`);
  //         }

  //         const result = await response.json();

  //         if (result && result.trace_id) {
  //           traceIdsList.push(result.trace_id); // Add trace ID
  //         }

  //         console.log(`Success for file ${file.name}:`, result);
  //       })
  //     );

  //     // Wait for all promises to complete
  //     await Promise.all(tasks);
  //   } catch (error) {
  //     console.error(`Error:`, error.message);
  //     toast.error(`${error.message}`, {
  //       className: "bg-green-100 text-white",
  //       position: "top-right",
  //       autoClose: 3000,
  //       theme: "colored",
  //       icon: "🚀",
  //     });
  //     setLoading(false);
  //   } finally {
  //     // After processing all files, update state and stop loading
  //     setTraceIds((prevState) => [...prevState, ...traceIdsList]);
  //     setLoading(false); // Ensure loading is set to false after completion
  //     console.log("All trace IDs:", traceIdsList);
  //   }
  // };

  const handleSubmit = async () => {
    const traceIdsList = [];
    const limit = pLimit(5); // Limit concurrency to 5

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

    if (!Array.isArray(uploadedFiles) || uploadedFiles.length === 0) {
      toast.error("Please upload at least one valid file before executing.", {
        className: "bg-red-100 text-red-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "🚨",
      });
      return;
    }

    setLoading(true);

    try {
      const apiUrl =
        baseUrl?.trim() && baseUrl !== ""
          ? `${baseUrl.trim()}/v1/llm/qna/conversations/async`
          : ENDPOINTS.QNA_CONVERSATION_ASYNC;

      const tasks = uploadedFiles.map((file) =>
        limit(async () => {
          const formData = new FormData();

          if (!(file instanceof File)) {
            console.error("The file object is not a valid File instance");
            throw new Error("Invalid file instance");
          }

          formData.append("files", file);
          formData.append("enable_focus_area", "false");
          formData.append("prompt", inputValue);
          formData.append(
            "tags",
            JSON.stringify(["playground", "vendor-identifier"])
          );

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
            throw new Error(`Failed to upload file: ${file.name}`);
          }

          const result = await response.json();

          if (result?.trace_id) {
            traceIdsList.push(result.trace_id);
          }

          console.log(`Success for file ${file.name}:`, result);
        })
      );

      await Promise.all(tasks);
    } catch (error) {
      console.error("Error:", error.message);
      toast.error(`${error.message}`, {
        className: "bg-green-100 text-white",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "🚀",
      });
    } finally {
      setTraceIds((prevState) => [...prevState, ...traceIdsList]);
      setLoading(false);
      console.log("All trace IDs:", traceIdsList);
    }
  };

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
