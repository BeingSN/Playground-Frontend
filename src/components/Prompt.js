import React, { useContext, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { GlobalStateContext } from "../Context/appContext";
import { ENDPOINTS } from "../apiConfig";
import useEffectAfterInitialRender from "../customHook/useEffectAfterInitialRender";
import pLimit from "p-limit";
import { MD5 } from "crypto-js"; // Correct import
import * as XLSX from "xlsx"; // Import xlsx
import axios from "axios";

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
  const [showModal, setShowModal] = useState(false); // State to control modal visibility
  const [parserId, setParserId] = useState("");

  console.log("REACT_APP_API_ENDPOINT:", process.env.REACT_APP_API_ENDPOINT);
  console.log(
    "REACT_APP_API_PARSER_AUTOMATION_ENDPOINT:",
    process.env.REACT_APP_API_PARSER_AUTOMATION_ENDPOINT
  );
  console.log("BACKEND_HOST:", process.env.BACKEND_HOST);
  console.log("BACKEND_PORT:", process.env.BACKEND_PORT);

  const [templateName, setTemplateName] = useState("");
  const [textToMatchInTemplate, setTextToMatchInTemplate] = useState("");
  // const [preCustomRules, setPreCustomRules] = React.useState("");
  // const [postCustomRules, setPostCustomRules] = React.useState("");

  const [isModalOpen, setIsModalOpen] = useState(false); // Track modal state
  const [dbTableFileNameColumn, setDbTableFileNameColumn] = useState("");
  const [orgId, setOrgId] = useState("");
  console.log(orgId, setOrgId);
  console.log("dbtable", dbTableFileNameColumn);

  const [parserName, setParserName] = useState("");
  const [databaseTableName, setDatabaseTableName] = useState("");

  const [loading, setLoading] = useState(false);
  console.log("loading", loading);
  const { apiKey, activeTabName, selectedSubTab } =
    useContext(GlobalStateContext);

  const [traceIdsState, setTraceIds] = useState([]);

  const [traceIdStatus, setTraceIdStatus] = useState({});
  console.log(setTraceIdStatus);
  console.log(traceIdStatus);

  const prevTraceIdsStateRef = useRef(null);
  const [hasToastShown, setHasToastShown] = useState(false);
  const [enableDownload, setEnableDownload] = useState(true);
  console.log(enableDownload);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const uploadedFiles = useSelector((state) => {
    return state?.file?.files;
  });

  const { traceIdsResponse, setTraceIdsResponse, baseUrl } =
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

  const inProgressTraceIds = useRef(new Set()); // Tracks trace IDs in progress

  useEffect(() => {
    const checkTraceStatus = async () => {
      const limit = pLimit(10); // Concurrency limit to 10 requests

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
  }, [traceIdsState, setTraceIdsResponse, apiKey, baseUrl, setTraceIds]);

  // const handleSubmit = async () => {
  //   const traceIdsList = [];
  //   const limit = pLimit(5); // Limit concurrency to 5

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

  //   setLoading(true);

  //   try {
  //     const apiUrl =
  //       baseUrl?.trim() && baseUrl !== ""
  //         ? `${baseUrl.trim()}/v1/llm/qna/conversations/async`
  //         : ENDPOINTS.QNA_CONVERSATION_ASYNC;

  //     const tasks = uploadedFiles.map((file) =>
  //       limit(async () => {
  //         const formData = new FormData();

  //         if (!(file instanceof File)) {
  //           console.error("The file object is not a valid File instance");
  //           throw new Error("Invalid file instance");
  //         }

  //         formData.append("files", file);
  //         formData.append("prompt", inputValue);
  //         formData.append(
  //           "tags",
  //           JSON.stringify(["playground", "vendor-identifier"])
  //         );

  //         // Debug log (optional)
  //         for (const [key, value] of formData.entries()) {
  //           console.log(`${key}:`, value);
  //         }

  //         const response = await fetch(apiUrl, {
  //           method: "POST",
  //           headers: {
  //             Authorization: `Bearer ${
  //               apiKey?.trim()
  //                 ? apiKey.trim()
  //                 : "20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm"
  //             }`,
  //           },
  //           body: formData,
  //         });

  //         if (!response.ok) {
  //           throw new Error(`Failed to upload file: ${file.name}`);
  //         }

  //         const result = await response.json();

  //         if (result?.trace_id) {
  //           traceIdsList.push(result.trace_id);
  //         }

  //         console.log(`Success for file ${file.name}:`, result);
  //       })
  //     );

  //     await Promise.all(tasks);
  //   } catch (error) {
  //     console.error("Error:", error.message);
  //     toast.error(`${error.message}`, {
  //       className: "bg-green-100 text-white",
  //       position: "top-right",
  //       autoClose: 3000,
  //       theme: "colored",
  //       icon: "🚀",
  //     });
  //   } finally {
  //     setTraceIds((prevState) => [...prevState, ...traceIdsList]);
  //     setLoading(false);
  //     console.log("All trace IDs:", traceIdsList);
  //   }
  // };

  const handleSubmit = async () => {
    const BATCH_SIZE = 5; // Process 5 files at a time
    const limit = pLimit(5); // Limit concurrency to 5
    const BATCH_DELAY = 12000; // 12 seconds delay between batches (10-15 seconds range)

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

      // Helper function to upload a single file
      const uploadFile = async (file) => {
        const formData = new FormData();

        if (!(file instanceof File)) {
          console.error("The file object is not a valid File instance");
          throw new Error("Invalid file instance");
        }

        formData.append("files", file);
        formData.append("prompt", inputValue);
        formData.append(
          "tags",
          JSON.stringify(["playground", "vendor-identifier"])
        );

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
        console.log(`Success for file ${file.name}:`, result);

        return result?.trace_id || null;
      };

      // Split files into batches
      const batches = [];
      for (let i = 0; i < uploadedFiles.length; i += BATCH_SIZE) {
        batches.push(uploadedFiles.slice(i, i + BATCH_SIZE));
      }

      console.log(
        `Processing ${uploadedFiles.length} files in ${
          batches.length
        } batches with ${BATCH_DELAY / 1000}s delay between batches`
      );

      // Process batches sequentially, but with concurrent polling
      for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
        const batch = batches[batchIndex];
        console.log(
          `Processing batch ${batchIndex + 1}/${batches.length} with ${
            batch.length
          } files`
        );

        // Process current batch with concurrency limit
        const batchTasks = batch.map((file) => limit(() => uploadFile(file)));

        try {
          const batchResults = await Promise.all(batchTasks);

          // Filter out null trace IDs and add to state immediately
          const validTraceIds = batchResults.filter(
            (traceId) => traceId !== null
          );

          if (validTraceIds.length > 0) {
            console.log(
              `Batch ${batchIndex + 1} completed. Adding ${
                validTraceIds.length
              } trace IDs to polling:`,
              validTraceIds
            );

            // Add trace IDs to state immediately - this will trigger polling via useEffect
            setTraceIds((prevState) => [...prevState, ...validTraceIds]);
          }
        } catch (error) {
          console.error(`Error in batch ${batchIndex + 1}:`, error);
          toast.error(`Error processing: ${error.message}`, {
            className: "bg-red-100 text-red-600",
            position: "top-right",
            autoClose: 3000,
            theme: "colored",
            icon: "🚨",
          });
        }

        // Increased delay between batches (10-15 seconds)
        if (batchIndex < batches.length - 1) {
          console.log(
            `Waiting ${BATCH_DELAY / 1000} seconds before next batch...`
          );
          await new Promise((resolve) => setTimeout(resolve, BATCH_DELAY));
        }
      }

      toast.success(
        `All ${uploadedFiles.length} files processed successfully!`,
        {
          className: "bg-green-100 text-green-600",
          position: "top-right",
          autoClose: 3000,
          theme: "colored",
          icon: "🚀",
        }
      );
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
      setLoading(false);
      console.log(
        "File processing completed. Polling will continue until all trace IDs are fulfilled."
      );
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

  const handleModalClose = () => {
    setShowModal(false); // Close the modal when 'Close' is clicked
  };

  const handleModalOpen = () => {
    const storedParserId = localStorage.getItem("parserId") || "";
    console.log("Setting parserId in input field:", storedParserId);
    setParserId(storedParserId); // Ensure input gets updated
    setShowModal(true); // Open modal
  };

  useEffect(() => {
    if (showModal) {
      const storedParserId = localStorage.getItem("parserId") || "";
      setParserId(storedParserId);
    }
  }, [showModal]); // Runs every time modal opens

  const handleInsertParser = async () => {
    if (!parserId || !parserId.trim()) {
      toast.error("Please enter a valid Parser ID.", {
        className: "bg-red-100 text-red-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "🚨",
      });
      return;
    }

    if (!templateName || !templateName.trim()) {
      toast.error("Please enter a valid Template Name.", {
        className: "bg-red-100 text-red-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "🚨",
      });
      return;
    }

    if (!textToMatchInTemplate || !textToMatchInTemplate.trim()) {
      toast.error("Please enter valid matching text for the template.", {
        className: "bg-red-100 text-red-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "🚨",
      });
      return;
    }

    if (!inputValue || !inputValue.trim()) {
      toast.error("Please enter a valid Template Prompt.", {
        className: "bg-red-100 text-red-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "🚨",
      });
      return;
    }

    const payload = {
      parserId,
      templateName,
      textToMatchInTemplate,
      template_prompt: inputValue,
      // preCustomRules, // Added new field
      // postCustomRules, // Added new field
    };

    try {
      setIsSubmitting(true);

      const response = await axios.post(
        `${
          window._env_?.REACT_APP_API_PARSER_AUTOMATION_ENDPOINT ||
          process.env.REACT_APP_API_PARSER_AUTOMATION_ENDPOINT
        }/onboard-template`,
        payload
      );

      console.log("Template added successfully:", response.data);

      toast.success("Template added successfully!", {
        className: "bg-green-100 text-green-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "✅",
      });

      // Reset input fields after success
      setParserId("");
      setTemplateName("");
      setTextToMatchInTemplate("");
      // setPreCustomRules(""); // Reset new state
      // setPostCustomRules(""); // Reset new state

      setShowModal(false);
    } catch (err) {
      console.error("Error adding template:", err);
      toast.error(
        `${err?.response?.data?.message || "Failed to add template."}`,
        {
          className: "bg-red-100 text-red-600",
          position: "top-right",
          autoClose: 3000,
          theme: "colored",
          icon: "🚨",
        }
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const [selectedService, setSelectedService] = useState(
    "vision_quest;minicmp2_6"
  );
  console.log("chechSelected", selectedService);

  const handleCreateParser = async () => {
    console.log(
      "API Endpoint:",
      window._env_?.REACT_APP_API_PARSER_AUTOMATION_ENDPOINT
    );

    if (!parserName || !parserName.trim()) {
      toast.error("Please enter a valid Parser Name.", {
        className: "bg-red-100 text-red-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "🚨",
      });
      return;
    }

    if (!databaseTableName || !databaseTableName.trim()) {
      toast.error("Please enter a valid Database Table Name.", {
        className: "bg-red-100 text-red-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "🚨",
      });
      return;
    }

    if (!dbTableFileNameColumn || !dbTableFileNameColumn.trim()) {
      toast.error("Please enter a valid Table Column Name.", {
        className: "bg-red-100 text-red-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "🚨",
      });
      return;
    }

    try {
      setIsSubmitting(true); // Disable button

      const response = await axios.post(
        `${
          window._env_?.REACT_APP_API_PARSER_AUTOMATION_ENDPOINT ||
          process.env.REACT_APP_API_PARSER_AUTOMATION_ENDPOINT
        }/create-parser`,
        {
          parserName,
          databaseTableName,
          dbTableFileNameColumn,
          selectedService,
        }
      );

      const { message, parserId } = response.data;

      toast.success(`${message} (Parser ID: ${parserId})`, {
        className: "bg-green-100 text-green-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "✅",
      });

      localStorage.setItem("parserId", parserId);
      console.log("Parser created with ID:", parserId);

      // Reset input fields
      setParserName("");
      setDatabaseTableName("");
      setDbTableFileNameColumn("");

      // Close modal after success
      setIsModalOpen(false);
    } catch (err) {
      console.error("Error creating parser:", err);
      toast.error(`${err?.response?.data?.message}`, {
        className: "bg-red-100 text-red-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "🚨",
      });
    } finally {
      setIsSubmitting(false); // Re-enable button
    }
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

  return (
    <>
      {activeTabName === "Vendor Identifier" && selectedSubTab === "Schema" && (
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
          {Object.keys(traceIdsResponse).length > 0 && (
            <>
              <div></div>
              {Object.values(traceIdsResponse).some(
                (response) => response.status === "in_progress"
              ) && (
                <button
                  onClick={() => downloadExcel(traceIdsResponse)}
                  className="mt-4 text-white font-bold py-2 px-4 w-full my-5 rounded-md bg-yellow-600"
                >
                  Requests In Progress... Download Excel Anyway
                </button>
              )}
              {!Object.values(traceIdsResponse).some(
                (response) => response.status === "in_progress"
              ) && (
                <button
                  onClick={() => downloadExcel(traceIdsResponse)}
                  className="mt-4 text-white font-bold py-2 px-4 w-full my-5 rounded-md bg-green-700 hover:bg-green-600"
                >
                  Download Excel File
                </button>
              )}
              <button
                disabled={Object.values(traceIdsResponse).some(
                  (response) => response.status === "in_progress"
                )}
                onClick={() => setIsModalOpen(true)}
                className={`mt-4 text-white font-bold py-2 px-4 w-full my-5 rounded-md ${
                  Object.values(traceIdsResponse).some(
                    (response) => response.status === "in_progress"
                  )
                    ? "bg-blue-500 cursor-not-allowed"
                    : "bg-blue-700 hover:bg-blue-600"
                }`}
              >
                Create Parser
              </button>
              <button
                disabled={Object.values(traceIdsResponse).some(
                  (response) => response.status === "in_progress"
                )}
                onClick={handleModalOpen}
                className={`mt-4 text-white font-bold py-2 px-4 w-full my-5 rounded-md ${
                  Object.values(traceIdsResponse).some(
                    (response) => response.status === "in_progress"
                  )
                    ? "bg-yellow-500 cursor-not-allowed"
                    : "bg-yellow-700 hover:bg-yellow-600"
                }`}
              >
                Onboard Templates
              </button>
            </>
          )}

          {isModalOpen && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 backdrop-blur-sm px-4">
              <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md relative z-50">
                <h2 className="text-2xl font-semibold mb-6 text-center text-gray-800">
                  Enter Parser Details
                </h2>

                {/* Parser Name Input */}
                <div className="mb-5">
                  <label
                    htmlFor="parserName"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Parser Name
                  </label>
                  <input
                    id="parserName"
                    type="text"
                    value={parserName}
                    onChange={(e) => setParserName(e.target.value)}
                    className="border border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none p-3 rounded-md w-full text-sm"
                    placeholder="Enter parser name"
                  />
                </div>

                {/* Database Table Name Input */}
                <div className="mb-5">
                  <label
                    htmlFor="databaseTableName"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Database Table Name
                  </label>
                  <input
                    id="databaseTableName"
                    type="text"
                    value={databaseTableName}
                    onChange={(e) => setDatabaseTableName(e.target.value)}
                    className="border border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none p-3 rounded-md w-full text-sm"
                    placeholder="Enter database table name"
                  />
                </div>

                {/* DB Table File Name Column Input */}
                <div className="mb-6">
                  <label
                    htmlFor="dbTableFileNameColumn"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    File Name Column
                  </label>
                  <input
                    id="dbTableFileNameColumn"
                    type="text"
                    value={dbTableFileNameColumn}
                    onChange={(e) => setDbTableFileNameColumn(e.target.value)}
                    className="border border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none p-3 rounded-md w-full text-sm"
                    placeholder="Enter file name column"
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex justify-between items-center gap-4">
                  <button
                    onClick={() => setIsModalOpen(false)}
                    className="bg-gray-500 hover:bg-gray-600 transition text-white py-2 px-4 rounded-md w-full"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCreateParser}
                    className={`bg-blue-700 hover:bg-blue-800 transition text-white py-2 px-4 rounded-md w-full ${
                      isSubmitting ? "opacity-50 cursor-not-allowed" : ""
                    }`}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Processing..." : "Create Parser"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {showModal && (
            <div className="fixed inset-0 flex items-center justify-center z-50 bg-gray-800 bg-opacity-50 px-4 backdrop-blur-sm">
              <div className="bg-white p-6 rounded-xl shadow-lg w-full max-w-lg relative z-50">
                <h3 className="text-xl font-semibold mb-6 text-gray-800 text-center">
                  Enter Template Details
                </h3>

                {/* Parser ID */}
                <div className="mb-4">
                  <label
                    htmlFor="parserId"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Parser ID
                  </label>
                  <input
                    id="parserId"
                    type="text"
                    value={parserId}
                    onChange={(e) => setParserId(e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter Parser ID"
                  />
                </div>

                {/* Template Name */}
                <div className="mb-4">
                  <label
                    htmlFor="templateName"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Template Name
                  </label>
                  <input
                    id="templateName"
                    type="text"
                    value={templateName}
                    onChange={(e) => setTemplateName(e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter Template Name"
                  />
                </div>

                {/* Text to Match in Template */}
                <div className="mb-4">
                  <label
                    htmlFor="textToMatchInTemplate"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Text to Match in Template
                  </label>
                  <input
                    id="textToMatchInTemplate"
                    type="text"
                    value={textToMatchInTemplate}
                    onChange={(e) => setTextToMatchInTemplate(e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter Text to Match in Template"
                  />
                </div>

                {/* Optional Fields (Uncomment if needed) */}
                {/* 
      <div className="mb-4">
        <label htmlFor="preCustomRules" className="block text-sm font-medium text-gray-700 mb-1">
          Pre Custom Rules (optional)
        </label>
        <textarea
          id="preCustomRules"
          value={preCustomRules}
          onChange={(e) => setPreCustomRules(e.target.value)}
          className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Enter Pre Custom Rules"
          rows={3}
        />
      </div>

      <div className="mb-4">
        <label htmlFor="postCustomRules" className="block text-sm font-medium text-gray-700 mb-1">
          Post Custom Rules (optional)
        </label>
        <textarea
          id="postCustomRules"
          value={postCustomRules}
          onChange={(e) => setPostCustomRules(e.target.value)}
          className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Enter Post Custom Rules"
          rows={3}
        />
      </div>
      */}

                <div className="flex justify-between gap-4 mt-6">
                  <button
                    onClick={handleModalClose}
                    className="bg-gray-500 text-white py-2 px-4 rounded-md w-full hover:bg-gray-600 transition"
                  >
                    Close
                  </button>
                  <button
                    onClick={handleInsertParser}
                    className={`bg-blue-700 text-white py-2 px-4 rounded-md w-full hover:bg-blue-800 transition ${
                      isSubmitting ? "opacity-50 cursor-not-allowed" : ""
                    }`}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Processing..." : "Onboard Template"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
};

export default Prompt;
