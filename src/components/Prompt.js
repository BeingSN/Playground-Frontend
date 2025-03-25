import React, { useContext, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { GlobalStateContext } from "../Context/appContext";
import { ENDPOINTS } from "../apiConfig";
import useEffectAfterInitialRender from "../customHook/useEffectAfterInitialRender";
import pLimit from "p-limit";
import { MD5 } from "crypto-js"; // Correct import
import * as XLSX from "xlsx"; // Import xlsx

const Prompt = () => {
  // eslint-disable-next-line no-useless-escape
  const defaultText = `As an expert in Optical Character Recognition (OCR) and invoice template identification, your task is to analyze the provided invoice image and accurately extract key details exclusively from the first page and the first table. For each of the following queries, deliver a precise and concise answer:

  1. Company Name:

     - Extract the primary company name from the first line of text or from the company logo.
     - Omit any taglines, slogans, or additional descriptive text that may appear in subsequent lines.
     - If the name spans multiple lines, use only the first line.
     - If the company name is not found, return "Not Found" for this field.
  
  2. Company Website:
  
     - Extract the website address, including any prefixes such as "www.", "http://", or "https://".
     - If no website is present, return "Not Found" for this field.
  
  3. First Column Name:
  
     - Identify and return the name of the first column from the first items table on the invoice.
     - If no table is present, return "Not Found" for this field.
  
  Output Format:
  
  Return the results in a single JSON object with the following keys: "company_name", "company_website" and "first_column_name". For example:
  
  {
    "company_name": "Example",
    "company_website": "www.example.com",
    "first_column_name": "Price"
  }
    
If a value is unavailable for any field, the corresponding key should have the value "Not Found". Ensure that all extraction is performed using only the information on the first page and the first table, and maintain consistent extraction methods based on positional and structural cues across similar templates.`;

  const [inputValue, setInputValue] = useState(defaultText);

  const [loading, setLoading] = useState(false);
  console.log("loading", loading);
  const [traceIdsState, setTraceIds] = useState([]);

  const [traceIdStatus, setTraceIdStatus] = useState({});
  console.log(setTraceIdStatus);
  console.log(traceIdStatus);

  const prevTraceIdsStateRef = useRef(null);
  const [hasToastShown, setHasToastShown] = useState(false);
  const [enableDownload, setEnableDownload] = useState(true);

  const uploadedFiles = useSelector((state) => {
    return state?.file?.files;
  });

  const { traceIdsResponse, setTraceIdsResponse } =
    useContext(GlobalStateContext);

  console.log("response", traceIdsResponse);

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
      setHasToastShown(true);
      setEnableDownload(false);
    }

    // Update the previous state after the effect
    prevTraceIdsStateRef.current = traceIdsState;
  }, [traceIdsState, hasToastShown]);

  const generateMD5Hash = (data) => {
    if (!data) return null;
    return MD5(data.toLowerCase()).toString(); // Convert to lowercase before generating MD5 hash
  };

  // useEffect(() => {
  //   const checkTraceStatus = async () => {
  //     // Create a function to check a single trace ID
  //     const checkSingleTraceId = async (traceId) => {
  //       let status = "in_progress"; // Initial status

  //       while (status === "in_progress") {
  //         try {
  //           const response = await fetch(
  //             `${ENDPOINTS.TRACE_ID(traceId)}`,

  //             {
  //               method: "GET",
  //               headers: {
  //                 Authorization: `Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm`,
  //               },
  //             }
  //           );

  //           const data = await response.json();

  //           setTraceIdStatus((prevState) => ({
  //             ...prevState,
  //             [traceId]: data, // Store status of the traceId
  //           }));
  //           setTraceIdsResponse((prevState) => ({
  //             ...prevState,
  //             [traceId]: data,
  //           }));
  //           // If status is fulfilled, remove the trace ID from the list
  //           if (data.status === "fulfilled") {
  //             status = "fulfilled";
  //             setTraceIds((prevState) =>
  //               prevState.filter((id) => id !== traceId)
  //             );
  //           } else if (data.status === "failed") {
  //             // If status is failed, remove the trace ID from the list
  //             status = "failed";
  //             setTraceIds((prevState) =>
  //               prevState.filter((id) => id !== traceId)
  //             );
  //             console.log(`Trace ID ${traceId} has failed.`);
  //           } else {
  //             // If status is in_progress, continue checking
  //             console.log(`Trace ID ${traceId} is still in progress.`);
  //           }
  //         } catch (error) {
  //           console.error(`Error checking trace ID ${traceId}:`, error);
  //         }

  //         // Wait for 15 seconds before checking again
  //         await new Promise((resolve) => setTimeout(resolve, 30000));
  //       }
  //     };

  //     // Create an array of promises to check the trace IDs concurrently
  //     const promises = [];
  //     for (let i = 0; i < traceIdsState.length; i++) {
  //       promises.push(checkSingleTraceId(traceIdsState[i]));
  //     }

  //     // Limit concurrency by only running `maxConcurrentRequests` at once
  //     while (promises.length > 0) {
  //       await Promise.all(promises.splice(0, 5)); // Limit to 5 concurrent requests at a time
  //     }
  //   };

  //   if (traceIdsState.length > 0) {
  //     checkTraceStatus();
  //   }
  // }, [traceIdsState, setTraceIdsResponse]);

  const inProgressTraceIds = useRef(new Set()); // Tracks trace IDs in progress

  useEffect(() => {
    const checkTraceStatus = async () => {
      const limit = pLimit(10); // Concurrency limit to 10 requests

      const checkSingleTraceId = async (traceId) => {
        let status = "in_progress";

        while (status === "in_progress") {
          try {
            const response = await fetch(ENDPOINTS.TRACE_ID(traceId), {
              method: "GET",
              headers: {
                Authorization: `Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm`,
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

            // Check if 'request_response' exists and generate MD5 hash for it
            const md5Hash = data.request_response
              ? generateMD5Hash(data.request_response)
              : null;

            // Add the MD5 hash of request_response to the response data
            const updatedData = { ...data, request_response_md5: md5Hash };

            // Update traceIdResponse state
            setTraceIdsResponse((prevState) => ({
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
            await new Promise((resolve) => setTimeout(resolve, 30000)); // Wait for 30 seconds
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
  }, [traceIdsState, setTraceIdsResponse, setTraceIds]);

  // const handleSubmit = async () => {
  //   const traceIdsList = []; // Temporary array to collect all trace IDs.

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

  //   // Set loading state before starting the loop to disable button
  //   setLoading(true);

  //   try {
  //     // Iterate over each file and make an API call for each one
  //     for (const file of uploadedFiles) {
  //       const formData = new FormData();

  //       if (!(file instanceof File)) {
  //         console.error("The file object is not a valid File instance");
  //         return;
  //       }

  //       formData.append("files", file); // Append the File object itself
  //       formData.append("prompt", inputValue);

  //       // Debugging: Log the FormData contents to ensure correct structure
  //       for (const [key, value] of formData.entries()) {
  //         console.log(`${key}:`, value);
  //       }

  //       // API request
  //       const response = await fetch(`${ENDPOINTS.QNA_CONVERSATION_ASYNC}`, {
  //         method: "POST",
  //         headers: {
  //           Authorization:
  //             "Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm",
  //         },
  //         body: formData, // Send the FormData object in the request body
  //       });

  //       if (!response.ok) {
  //         throw new Error(`Failed to upload file: ${file.name}`);
  //       }

  //       const result = await response.json();

  //       if (result && result.trace_id) {
  //         traceIdsList.push(result.trace_id); // Add to the temporary array
  //       }
  //       console.log(`Success for file ${file.name}:`, result);
  //     }
  //   } catch (error) {
  //     console.error(`Error:`, error.message);
  //     toast.error(`${error.message}`, {
  //       className: "bg-green-100 text-white",
  //       position: "top-right",
  //       autoClose: 3000,
  //       theme: "colored",
  //       icon: "🚀",
  //     });
  //   } finally {
  //     // After all files have been processed, update state and stop loading
  //     setTraceIds((prevState) => [...prevState, ...traceIdsList]);
  //     setLoading(false); // Ensure loading is set to false after the loop ends
  //     console.log("All trace IDs:", traceIdsList);
  //   }
  // };

  const handleSubmit = async () => {
    const traceIdsList = []; // Temporary array to collect all trace IDs.
    const limit = pLimit(5); // Limit to 5 concurrent requests

    // Validate inputs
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

    // Set loading state before starting to disable button
    setLoading(true);

    try {
      setLoading(true);
      // Map files to a promise with `pLimit` to handle concurrency
      const tasks = uploadedFiles.map((file) =>
        limit(async () => {
          const formData = new FormData();

          if (!(file instanceof File)) {
            console.error("The file object is not a valid File instance");
            throw new Error("Invalid file instance");
          }

          formData.append("files", file); // Append the File object
          formData.append("prompt", inputValue);
          formData.append(
            "tags",
            JSON.stringify(["playground", "vendor-identifier"])
          );

          // Debugging: Log the FormData contents to ensure correct structure
          for (const [key, value] of formData.entries()) {
            console.log(`${key}:`, value);
          }

          // API request
          const response = await fetch(`${ENDPOINTS.QNA_CONVERSATION_ASYNC}`, {
            method: "POST",
            headers: {
              Authorization:
                "Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm",
            },
            body: formData, // Send the FormData object
          });

          if (!response.ok) {
            throw new Error(`Failed to upload file: ${file.name}`);
          }

          const result = await response.json();

          if (result && result.trace_id) {
            traceIdsList.push(result.trace_id);
          }

          console.log(`Success for file ${file.name}:`, result);
        })
      );

      // Wait for all promises to complete
      await Promise.all(tasks);
    } catch (error) {
      console.error(`Error:`, error.message);
      toast.error(`${error.message}`, {
        className: "bg-green-100 text-white",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "🚀",
      });
      setLoading(false);
    } finally {
      // After processing all files, update state and stop loading
      setTraceIds((prevState) => [...prevState, ...traceIdsList]);
      setLoading(false); // Ensure loading is set to false after completion
      console.log("All trace IDs:", traceIdsList);
    }
  };

  const downloadExcel = () => {
    // Prepare the data for Excel export
    const data = Object.entries(traceIdsResponse).map(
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

  return (
    <div className="flex flex-col justify-center items-center w-full">
      <div className="flex-grow mb-4 overflow-hidden w-full">
        <textarea
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          defaultValue={defaultText}
          className="w-full placeholder:text-black placeholder:p-1 h-52 p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 "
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
      {Object.keys(traceIdsResponse).length > 0 && (
        <button
          onClick={() => downloadExcel(traceIdsResponse)}
          className={`mt-4 text-white font-bold py-2 px-4 w-full my-5 rounded-md ${
            enableDownload ? "bg-yellow-600" : "bg-green-700 hover:bg-green-600"
          }`}
        >
          {enableDownload
            ? "Requests In Progress... Download Excel Anyway"
            : "Download Excel File"}
        </button>
      )}
    </div>
  );
};

export default Prompt;
