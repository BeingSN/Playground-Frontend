import React, { useContext, useEffect, useRef, useState } from "react";
import { FaMinusCircle, FaUpload } from "react-icons/fa";
import { RiDragMove2Line } from "react-icons/ri";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
// import TraceIdTable from "./TraceIdTable";
import { ENDPOINTS } from "../apiConfig";
import axios from "axios";
import pLimit from "p-limit";
import ParentTableSqlGenerator from "./Modals/ParentTableSqlGenerator";
import useEffectAfterInitialRender from "../customHook/useEffectAfterInitialRender";
import { DragDropContext, Droppable, Draggable } from "react-beautiful-dnd";
import { GlobalStateContext } from "../Context/appContext";
import * as XLSX from "xlsx";
import { Listbox } from "@headlessui/react";
import { ChevronDownIcon } from "@heroicons/react/20/solid";
import ParserPopUp from "../components/Modals/ParserPopUp";
import { generateUUID } from "../helpers";
import { usePromptInitStore } from "../store/usePromptInitStore";

const dataTypes = [
  { value: "string", label: "string" },
  { value: "number", label: "number" },
  { value: "boolean", label: "boolean" },
  { value: "integer", label: "integer" },
  { value: "date-time", label: "date-time" },
  { value: "array", label: "array" },
];

const PromptResultTable = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Function to handle closing the modal

  const [authToken, setAuthToken] = useState("");

  // Add new states
  // const [systemPrompt, setSystemPrompt] = useState("");

  // const [selectedService, setSelectedService] = useState("");

  // const { selectedService, setSelectedService } =
  //   useContext(GlobalStateContext);

  const [parserId, setParserId] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [itemState, setItemState] = useState([]);
  // const [selectedService, setSelectedService] = useState(
  //   "vision_quest;minicmp2_6"
  // );

  const {
    secondaryFiles,
    playgroundCompareTraceIdsResponse,
    setplaygroundCompareTraceIdsResponse,
    selectedService,
    setSelectedService,
    systemPrompt,
    setSystemPrompt,
    files,
    setFiles,
    parsedItems,
    setParsedItems,
    items,
    setItems,
    selectedSubTab,
  } = useContext(GlobalStateContext);

  const { hasInitializedPromptItems, setPromptItemsInitialized } =
    usePromptInitStore();

  console.log("service", selectedService);

  console.log(authToken);

  const { baseUrl, apiKey } = useContext(GlobalStateContext);

  const failedTraceIds = useRef(new Set());

  useEffect(() => {
    const userToken = localStorage.getItem("authToken");
    if (userToken) {
      setAuthToken(userToken);
    }
  }, []);

  //Persistace on frontend

  // Restore traceIdsState from localStorage or initialize as empty array
  const [traceIdsState, setTraceIds] = useState([]);

  const [traceIdResponse, setTraceIdResponse] = useState([]);
  console.log(traceIdResponse);

  const isDownloadExcelDisabled =
    playgroundCompareTraceIdsResponse.length === 0 ||
    playgroundCompareTraceIdsResponse.some(
      (item) => item.data?.status === "in_progress"
    );

  const [loading, setLoading] = useState(false);

  const prevTraceIdsStateRef = useRef(null);
  const [hasToastShown, setHasToastShown] = useState(false);

  //for persistence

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
    }

    // Update the previous state after the effect
    prevTraceIdsStateRef.current = traceIdsState;
  }, [traceIdsState, hasToastShown]);

  //update state for default prompt and columns values

  //trace id api call with pLimit

  const inProgressTraceIds = useRef(new Set()); // Keep track of trace IDs already being processed

  // Enhanced useEffect for trace ID checking with better concurrency
  // Add this ref declaration at the top of your component
  // const failedTraceIds = useRef(new Set());

  useEffect(() => {
    const checkTraceStatus = async () => {
      const limit = pLimit(10); // Limit concurrency to 10 requests

      const checkSingleTraceId = async (traceId) => {
        const MAX_RETRIES = 3;
        const BASE_DELAY = 1000; // Base delay for exponential backoff
        const POLLING_INTERVAL = 30000; // 30 seconds between polls

        const pollTraceId = async (retryCount = 0) => {
          const traceIdUrl = baseUrl
            ? `${baseUrl.replace(/\/+$/, "")}/v1/trace_id/${traceId}`
            : ENDPOINTS.TRACE_ID(traceId);

          try {
            const response = await fetch(traceIdUrl, {
              method: "GET",
              headers: {
                Authorization: `Bearer ${
                  apiKey?.trim()
                    ? apiKey.trim()
                    : "20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm"
                }`,
              },
            });

            // Handle 403 Forbidden - immediately remove trace ID
            if (response.status === 403) {
              console.error(`Trace ID ${traceId}: Access forbidden (403)`);
              toast.error(
                `Access denied for trace ${traceId}. Removing from queue.`,
                {
                  className: "bg-red-100 text-red-600",
                  position: "top-right",
                  autoClose: 3000,
                  theme: "colored",
                  icon: "🚨",
                }
              );

              setTraceIds((prevState) =>
                prevState.filter((id) => id !== traceId)
              );
              inProgressTraceIds.current.delete(traceId);
              failedTraceIds.current.add(traceId);
              return;
            }

            if (!response.ok) {
              throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();

            // Update traceIdResponse state
            setTraceIdResponse((prevState) => {
              const index = prevState.findIndex(
                (entry) => entry.traceId === traceId
              );
              if (index !== -1) {
                const updatedState = [...prevState];
                updatedState[index] = { traceId, data };
                return updatedState;
              }
              return [...prevState, { traceId, data }];
            });

            setplaygroundCompareTraceIdsResponse((prevState) => {
              const index = prevState.findIndex(
                (entry) => entry.traceId === traceId
              );

              if (index !== -1) {
                const updatedState = [...prevState];
                updatedState[index] = { traceId, data };
                return updatedState;
              }
              return [...prevState, { traceId, data }];
            });

            // Check if trace is complete (fulfilled or failed)
            if (["fulfilled", "failed"].includes(data.status)) {
              console.log(
                `✅ Trace ID ${traceId} completed with status: ${data.status}`
              );

              // Remove from active trace IDs
              setTraceIds((prevState) =>
                prevState.filter((id) => id !== traceId)
              );
              inProgressTraceIds.current.delete(traceId);

              if (data.status === "failed") {
                console.log(`❌ Trace ID ${traceId} has failed.`);
                failedTraceIds.current.add(traceId);
              } else {
                console.log(`✅ Trace ID ${traceId} completed successfully.`);
              }

              // Exit polling for this trace ID
              return;
            } else {
              // Trace is still in progress - continue polling
              console.log(
                `🔄 Trace ID ${traceId} is still in progress (status: ${
                  data.status || "unknown"
                }). Continuing to poll...`
              );

              // Wait before next poll
              await new Promise((resolve) =>
                setTimeout(resolve, POLLING_INTERVAL)
              );

              // Continue polling (reset retry count for successful API call)
              await pollTraceId(0);
            }
          } catch (error) {
            const errorMessage = error.message || "Unknown error";
            console.error(
              `❌ Error checking trace ID ${traceId} (attempt ${
                retryCount + 1
              }):`,
              error
            );

            // Handle specific error types
            if (
              errorMessage.includes("Failed to fetch") ||
              errorMessage.includes("CORS")
            ) {
              console.error(`🌐 Network/CORS error for trace ${traceId}`);
              toast.error(
                `Network error for trace ${traceId}. Check your connection.`,
                {
                  className: "bg-red-100 text-red-600",
                  position: "top-right",
                  autoClose: 3000,
                  theme: "colored",
                  icon: "🌐",
                }
              );
            }

            // Retry logic with exponential backoff
            if (retryCount < MAX_RETRIES) {
              const delay = BASE_DELAY * Math.pow(2, retryCount);
              console.log(
                `🔄 Retrying trace ${traceId} in ${delay}ms (attempt ${
                  retryCount + 1
                }/${MAX_RETRIES})`
              );

              await new Promise((resolve) => setTimeout(resolve, delay));
              await pollTraceId(retryCount + 1);
            } else {
              // Max retries reached - permanently remove trace ID
              console.error(
                `❌ Max retries reached for trace ${traceId}. Removing from queue.`
              );
              toast.error(
                `Failed to process trace ${traceId} after ${MAX_RETRIES} attempts. Removing from queue.`,
                {
                  className: "bg-red-100 text-red-600",
                  position: "top-right",
                  autoClose: 5000,
                  theme: "colored",
                  icon: "❌",
                }
              );

              setTraceIds((prevState) =>
                prevState.filter((id) => id !== traceId)
              );
              inProgressTraceIds.current.delete(traceId);
              failedTraceIds.current.add(traceId);
            }
          }
        };

        await pollTraceId();
      };

      // IMPROVED: More robust filtering to prevent missing trace IDs
      const allActiveTraceIds = [...traceIdsState]; // Create a copy
      const newTraceIds = allActiveTraceIds.filter(
        (traceId) =>
          !inProgressTraceIds.current.has(traceId) &&
          !failedTraceIds.current.has(traceId)
      );

      // DEBUGGING: Log trace ID status for visibility
      console.log(`📊 Trace ID Status Check:`);
      console.log(`   - Total Active: ${allActiveTraceIds.length}`);
      console.log(
        `   - Already In Progress: ${inProgressTraceIds.current.size}`
      );
      console.log(`   - Failed: ${failedTraceIds.current.size}`);
      console.log(`   - New to Start: ${newTraceIds.length}`);

      if (newTraceIds.length > 0) {
        console.log(`🚀 Starting polling for new trace IDs:`, newTraceIds);
      }

      if (newTraceIds.length > 0) {
        // Mark these trace IDs as in progress BEFORE starting polling
        newTraceIds.forEach((traceId) => {
          inProgressTraceIds.current.add(traceId);
          console.log(`📝 Marked trace ID ${traceId} as in progress`);
        });

        // Start polling for each new trace ID
        const promises = newTraceIds.map((traceId) =>
          limit(() => {
            console.log(`🔄 Starting poll for trace ID: ${traceId}`);
            return checkSingleTraceId(traceId);
          })
        );

        // Don't await here - let polling continue in background
        Promise.all(promises)
          .then(() => {
            console.log(`✅ All polling promises initiated for batch`);
          })
          .catch((error) => {
            console.error("❌ Error in trace polling promises:", error);
          });
      }

      // Enhanced status logging
      const totalActive = traceIdsState.length;
      const totalInProgress = inProgressTraceIds.current.size;
      const totalFailed = failedTraceIds.current.size;

      if (totalActive > 0) {
        console.log(
          `📈 Current Polling Status - Active: ${totalActive}, In Progress: ${totalInProgress}, Failed: ${totalFailed}`
        );

        // Log individual trace IDs for debugging
        console.log(`Active Trace IDs:`, traceIdsState);
        console.log(`In Progress:`, Array.from(inProgressTraceIds.current));
        console.log(`Failed:`, Array.from(failedTraceIds.current));
      }
    };

    // IMPROVED: Add a small delay to ensure state is properly updated
    if (traceIdsState.length > 0) {
      // Use setTimeout to ensure this runs after state updates are complete
      const timeoutId = setTimeout(() => {
        checkTraceStatus();
      }, 100); // Small delay to ensure state consistency

      return () => clearTimeout(timeoutId);
    }
  }, [
    traceIdsState,
    baseUrl,
    apiKey,
    setTraceIdResponse,
    setplaygroundCompareTraceIdsResponse,
    setTraceIds,
  ]);

  // IMPROVED handleSubmit with better error handling and logging
  const handleSubmit = async () => {
    // Validation for items
    for (const item of items) {
      if (!item.prompt || !item.column) {
        toast.error("Please fill the prompt and column before executing.", {
          className: "bg-red-100 text-red-600",
          position: "top-right",
          autoClose: 3000,
          theme: "colored",
          icon: "🚨",
        });
        return;
      }
    }

    // Validation for uploaded files
    if (!uploadedFiles || uploadedFiles.length === 0) {
      toast.error("Please upload at least one file before executing.", {
        className: "bg-red-100 text-red-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "🚨",
      });
      return;
    }

    try {
      setLoading(true);

      // Configuration
      const BATCH_SIZE = 5; // Process 5 files at a time
      const CONCURRENT_UPLOADS = 5; // Limit concurrent uploads per batch
      const BATCH_DELAY = 12000; // 12 seconds delay between batches

      // Clear previous failed trace IDs when starting new batch
      failedTraceIds.current.clear();

      console.log(`🚀 Starting handleSubmit for ${uploadedFiles.length} files`);
      console.log(
        `📋 Configuration: Batch size: ${BATCH_SIZE}, Concurrent uploads: ${CONCURRENT_UPLOADS}, Batch delay: ${BATCH_DELAY}ms`
      );

      // Split files into batches
      const fileBatches = [];
      for (let i = 0; i < uploadedFiles.length; i += BATCH_SIZE) {
        fileBatches.push(uploadedFiles.slice(i, i + BATCH_SIZE));
      }

      console.log(
        `📦 Created ${fileBatches.length} batches from ${uploadedFiles.length} files`
      );

      // Function to process a single file with retry logic
      const processFile = async (file, retryCount = 0) => {
        const MAX_FILE_RETRIES = 3;
        const FILE_RETRY_DELAY = 2000;

        console.log(
          `📄 Processing file: ${file.name} (attempt ${retryCount + 1})`
        );

        if (!(file instanceof File)) {
          console.error("❌ The file object is not a valid File instance");
          return null;
        }

        // Filter out metadata items and other items
        const metadataItems = items.filter(
          (item) => item.Alias === "metadata" || item.column === "metadata"
        );
        const nonMetadataItems = items.filter(
          (item) => item.Alias !== "metadata" && item.column !== "metadata"
        );

        // Create merged metadata object
        const mergedMetadata = {};

        // Add system prompt if it exists
        if (systemPrompt.trim()) {
          mergedMetadata.system_prompt = systemPrompt.trim();
        }

        // Add metadata items by parsing their JSON and merging
        metadataItems.forEach((item) => {
          if (item.prompt && item.prompt.trim()) {
            try {
              const parsedJson = JSON.parse(item.prompt.trim());
              Object.assign(mergedMetadata, parsedJson);
            } catch (error) {
              console.warn("⚠️ Invalid JSON in metadata item:", item.prompt);
            }
          }
        });

        const payload = {
          Queries: [
            // Add metadata as first item if we have any metadata
            ...(Object.keys(mergedMetadata).length > 0
              ? [
                  {
                    Text: JSON.stringify(mergedMetadata),
                    Alias: "metadata",
                  },
                ]
              : []),
            // Map non-metadata items
            ...nonMetadataItems.map((item) => {
              if (item.isTablePrompt) {
                return {
                  Table: {
                    query: {
                      Text: item.prompt,
                      Alias: item.column,
                      Key: item.name,
                      IsRequired: item.isMandatory === true,
                      Type: item.dataType || "string",
                    },
                    queries: item.children.map((child) => ({
                      Text: child.prompt,
                      Alias: child.column,
                      Key: child.name,
                      IsRequired: child.isMandatory === true,
                      Type: child.dataType || "string",
                    })),
                  },
                };
              } else {
                return {
                  Text: item.prompt,
                  Alias: item.column,
                  Key: item.name,
                  IsRequired: item.isMandatory === true,
                  Type: item.dataType || "string",
                };
              }
            }),
          ],
        };

        const formData = new FormData();
        formData.append("files", file);
        formData.append("query", JSON.stringify(payload));
        formData.append("tags", JSON.stringify(["playground", "qna"]));
        formData.append("service_type", selectedService);

        if (secondaryFiles && secondaryFiles.length > 0) {
          secondaryFiles.forEach((secondaryFile) => {
            if (secondaryFile instanceof File) {
              formData.append("example_files", secondaryFile);
            }
          });
        }

        const apiUrl =
          baseUrl?.trim() && baseUrl !== ""
            ? `${baseUrl.trim()}/v1/llm/qna/async`
            : ENDPOINTS.QNA_ASYNC;

        try {
          const response = await axios.post(apiUrl, formData, {
            headers: {
              Authorization: `Bearer ${
                apiKey?.trim()
                  ? apiKey.trim()
                  : "20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm"
              }`,
              "Content-Type": "multipart/form-data",
            },
          });

          const result = response.data;
          const traceId = result?.trace_id;

          if (traceId) {
            console.log(
              `✅ File ${file.name} submitted successfully. Trace ID: ${traceId}`
            );
            return traceId;
          } else {
            console.error(
              `⚠️ File ${file.name} submitted but no trace ID returned`
            );
            return null;
          }
        } catch (error) {
          const errorMessage =
            error.response?.data?.error || error.message || "Unknown error";
          console.log(
            `❌ Error processing file ${file.name} (attempt ${
              retryCount + 1
            }):`,
            errorMessage
          );

          // Handle specific error cases
          if (error.response?.status === 403) {
            toast.error(
              `Access denied for file ${file.name}. Check your API key.`,
              {
                className: "bg-red-100 text-red-600",
                position: "top-right",
                autoClose: 3000,
                theme: "colored",
                icon: "🚨",
              }
            );
            return null;
          }

          // Retry logic for file processing
          if (retryCount < MAX_FILE_RETRIES) {
            console.log(
              `🔄 Retrying file ${
                file.name
              } in ${FILE_RETRY_DELAY}ms (attempt ${
                retryCount + 1
              }/${MAX_FILE_RETRIES})`
            );
            await new Promise((resolve) =>
              setTimeout(resolve, FILE_RETRY_DELAY)
            );
            return processFile(file, retryCount + 1);
          } else {
            // Max retries reached for this file
            toast.error(
              `Failed to process ${file.name} after ${MAX_FILE_RETRIES} attempts.`,
              {
                className: "bg-red-100 text-red-600",
                position: "top-right",
                autoClose: 5000,
                theme: "colored",
                icon: "❌",
              }
            );
            return null;
          }
        }
      };

      // Track all trace IDs from all batches
      const allTraceIds = [];
      const uploadLimit = pLimit(CONCURRENT_UPLOADS);

      // Process batches sequentially but files within batch concurrently
      for (let batchIndex = 0; batchIndex < fileBatches.length; batchIndex++) {
        const batch = fileBatches[batchIndex];
        console.log(
          `📦 Processing batch ${batchIndex + 1}/${fileBatches.length} with ${
            batch.length
          } files`
        );

        // Process current batch with concurrency limit
        const batchPromises = batch.map((file, fileIndex) =>
          uploadLimit(() => {
            console.log(
              `🔄 Starting file ${fileIndex + 1}/${batch.length} in batch ${
                batchIndex + 1
              }: ${file.name}`
            );
            return processFile(file);
          })
        );

        // Wait for current batch to complete
        const batchResults = await Promise.allSettled(batchPromises);

        // Extract successful trace IDs from batch
        const batchTraceIds = batchResults
          .filter((result) => result.status === "fulfilled" && result.value)
          .map((result) => result.value);

        // Log batch results
        const successCount = batchTraceIds.length;
        const failCount = batch.length - successCount;
        console.log(
          `📊 Batch ${
            batchIndex + 1
          } results: ${successCount} success, ${failCount} failed`
        );

        if (batchTraceIds.length > 0) {
          console.log(`📝 Batch ${batchIndex + 1} trace IDs:`, batchTraceIds);
        }

        // Add to total trace IDs
        allTraceIds.push(...batchTraceIds);

        // Add trace IDs to state immediately after batch completion
        if (batchTraceIds.length > 0) {
          console.log(
            `✅ Adding ${batchTraceIds.length} trace IDs from batch ${
              batchIndex + 1
            } to polling queue`
          );

          // Use functional update to ensure we don't lose any trace IDs
          setTraceIds((prevState) => {
            const newState = [...prevState, ...batchTraceIds];
            console.log(
              `📈 Total trace IDs in state after batch ${batchIndex + 1}: ${
                newState.length
              }`
            );
            return newState;
          });
        }

        // Add enhanced delay between batches (except for the last batch)
        if (batchIndex < fileBatches.length - 1) {
          console.log(
            `⏳ Waiting ${
              BATCH_DELAY / 1000
            } seconds before processing next batch...`
          );
          await new Promise((resolve) => setTimeout(resolve, BATCH_DELAY));
        }
      }

      console.log(`🎉 All ${fileBatches.length} batches processed!`);
      console.log(`📊 Final results:`);
      console.log(`   - Total files processed: ${uploadedFiles.length}`);
      console.log(`   - Total trace IDs generated: ${allTraceIds.length}`);
      console.log(
        `   - Success rate: ${(
          (allTraceIds.length / uploadedFiles.length) *
          100
        ).toFixed(1)}%`
      );

      if (allTraceIds.length > 0) {
        toast.success(
          `${allTraceIds.length}/${uploadedFiles.length} files submitted successfully. Tasks are now processing.`,
          {
            className: "bg-green-100 text-green-600",
            position: "top-right",
            autoClose: 5000,
            theme: "colored",
            icon: "✅",
          }
        );

        // Show info toast about polling
        toast.info(
          `Polling started for ${allTraceIds.length} trace IDs. Results will appear automatically when ready.`,
          {
            className: "bg-blue-100 text-blue-600",
            position: "top-right",
            autoClose: 4000,
            theme: "colored",
            icon: "📡",
          }
        );
      } else {
        toast.error(
          "No files were processed successfully. Please check your configuration and try again.",
          {
            className: "bg-red-100 text-red-600",
            position: "top-right",
            autoClose: 5000,
            theme: "colored",
            icon: "❌",
          }
        );
      }
    } catch (error) {
      console.error("❌ Unexpected error during batch processing:", error);
      toast.error("An unexpected error occurred. Please try again.", {
        className: "bg-red-100 text-red-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "🚨",
      });
    } finally {
      setLoading(false);
    }
  };

  // Add this state at the top of your component
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    if (hasInitializedPromptItems) return; // ✅ Prevent rerun

    // ✅ Only mark after doing initialization
    setPromptItemsInitialized();

    if (isInitialized && !hasParsedSQL) return;

    // ✅ Use parsed SQL items if available
    if (parsedItems?.length > 0 && !isInitialized) {
      console.log("Using parsed items from SQL");
      const formattedItems = formatItemsForService(
        parsedItems,
        selectedService
      );
      setItems(formattedItems);
      setIsInitialized(true);
      setHasParsedSQL(true);
      return;
    }

    // ✅ Fallback to default items
    if (!hasParsedSQL) {
      console.log("Setting default items");

      const needsSingleQuotes = selectedService === "vision_quest;minicmp2_6";
      const formatPrompt = (text) =>
        needsSingleQuotes ? text : text.replace(/'/g, "");

      const defaultItems = [
        {
          prompt: formatPrompt("Extract the vendor name from the invoice."),
          column: "vendor_name",
          name: "vendor_name",
          showIcon: false,
          children: [],
          isTablePrompt: false,
          promptOrder: 1,
          dataType: "string",
          isMandatory: true,
          id: crypto.randomUUID(),
        },
        {
          prompt: formatPrompt("Extract the invoice number from the invoice."),
          column: "invoice_number",
          name: "invoice_number",
          showIcon: false,
          children: [],
          isTablePrompt: false,
          promptOrder: 2,
          dataType: "string",
          isMandatory: true,
          id: crypto.randomUUID(),
        },
        {
          prompt: formatPrompt("Extract the 'invoice date'."),
          column: "invoice_date",
          name: "invoice_date",
          showIcon: false,
          children: [],
          isTablePrompt: false,
          promptOrder: 3,
          dataType: "string",
          isMandatory: true,
          id: crypto.randomUUID(),
        },
        {
          prompt: formatPrompt("What is 'Bill To address'?"),
          column: "bill_to_address",
          name: "bill_to_address",
          showIcon: false,
          children: [],
          isTablePrompt: false,
          promptOrder: 4,
          dataType: "string",
          isMandatory: true,
          id: crypto.randomUUID(),
        },
        {
          prompt: formatPrompt("What is 'Total'?"),
          column: "amount",
          name: "amount",
          showIcon: false,
          children: [],
          isTablePrompt: false,
          promptOrder: 5,
          dataType: "string",
          isMandatory: true,
          id: crypto.randomUUID(),
        },
        {
          prompt: formatPrompt("Extract 'items' from items table."),
          column: "items_table",
          name: "items_table",
          showIcon: false,
          children: [
            {
              prompt: formatPrompt("What is 'description'?"),
              column: "description",
              name: "description",
              showIcon: false,
              promptOrder: 7,
              dataType: "string",
              isMandatory: true,
              id: crypto.randomUUID(),
            },
            {
              prompt: formatPrompt("What is 'item_amount'?"),
              column: "item_amount",
              name: "item_amount",
              showIcon: false,
              promptOrder: 8,
              dataType: "string",
              isMandatory: true,
              id: crypto.randomUUID(),
            },
            {
              prompt: formatPrompt("What is 'unit_price' of each item?"),
              column: "unit_price",
              name: "unit_price",
              showIcon: false,
              promptOrder: 9,
              dataType: "string",
              isMandatory: true,
              id: crypto.randomUUID(),
            },
          ],
          isTablePrompt: true,
          promptOrder: 6,
          dataType: "array",
          isMandatory: true,
          id: crypto.randomUUID(),
        },
      ];

      setItems(defaultItems);
      setIsInitialized(true);
    }
    // eslint-disable-next-line
  }, []);

  // Handle quote formatting when service changes

  useEffect(() => {
    if (!isInitialized) return;

    const needsSingleQuotes = selectedService === "vision_quest;minicmp2_6";

    const formatPromptForService = (text, originalText = null) => {
      if (needsSingleQuotes) {
        // When switching back to vision_quest, we need to restore quotes
        // First, extract all terms that were originally quoted (before any service switches)
        let termsToQuote = new Set();

        // If we have access to original text (before any formatting), extract quoted terms from it
        const sourceText = originalText || text;
        const quotedTermsRegex = /'([^']+)'/g;
        let match;
        while ((match = quotedTermsRegex.exec(sourceText)) !== null) {
          termsToQuote.add(match[1].toLowerCase());
        }

        // Start with clean text (no quotes)
        let cleanText = text.replace(/'/g, "");

        // Apply quotes to all terms that should be quoted
        // 1. Custom terms that user originally added
        termsToQuote.forEach((term) => {
          const termRegex = new RegExp(
            `\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`,
            "gi"
          );
          cleanText = cleanText.replace(termRegex, `'${term}'`);
        });

        // 2. Common invoice terms (only if not already quoted)
        const commonInvoiceTerms = [
          "invoice date",
          "Bill To address",
          "Total",
          "items",
          "description",
          "item_amount",
          "unit_price",
          "invoice number",
          "vendor name",
          "due date",
          "subtotal",
          "tax",
          "discount",
          "quantity",
          "rate",
          "amount",
          "tax rate",
          "tax amount",
        ];

        commonInvoiceTerms.forEach((term) => {
          // Only apply if this term isn't already quoted and isn't a custom term
          if (!termsToQuote.has(term.toLowerCase())) {
            const termRegex = new RegExp(
              `\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`,
              "gi"
            );
            cleanText = cleanText.replace(termRegex, `'${term}'`);
          }
        });

        return cleanText;
      } else {
        // For other services, remove all quotes but preserve the structure
        return text.replace(/'/g, "");
      }
    };

    setItems((prevItems) => {
      const updatePromptFormatting = (itemsArray) => {
        return itemsArray.map((item) => {
          // Store original prompt if not already stored (for preserving custom quotes)
          const originalPrompt = item.originalPrompt || item.prompt;

          return {
            ...item, // Preserve ALL existing properties
            originalPrompt: originalPrompt, // Store original for reference
            prompt: formatPromptForService(item.prompt, originalPrompt),
            children:
              item.children && item.children.length > 0
                ? updatePromptFormatting(item.children)
                : item.children,
          };
        });
      };

      return updatePromptFormatting(prevItems);
    });
  }, [selectedService, setItems, isInitialized]);

  // Alternative solution: Store custom quoted terms in a ref to persist across renders
  // Add this above your useEffect:

  const customQuotedTermsRef = useRef(new Set());

  // Then modify the useEffect to use the ref:

  useEffect(() => {
    if (!isInitialized) return;

    const needsSingleQuotes = selectedService === "vision_quest;minicmp2_6";

    const extractAndStoreCustomQuotes = (text) => {
      // Extract currently quoted terms and store them
      const quotedTermsRegex = /'([^']+)'/g;
      let match;
      while ((match = quotedTermsRegex.exec(text)) !== null) {
        const term = match[1].toLowerCase();
        // Only store if it's not a common invoice term (meaning it's custom)
        const commonTerms = [
          "invoice date",
          "bill to address",
          "total",
          "items",
          "description",
          "item_amount",
          "unit_price",
        ];
        if (!commonTerms.some((common) => common.toLowerCase() === term)) {
          customQuotedTermsRef.current.add(term);
        }
      }
    };

    const formatPromptForService = (text) => {
      // First, extract and store any custom quoted terms
      if (text.includes("'")) {
        extractAndStoreCustomQuotes(text);
      }

      if (needsSingleQuotes) {
        // Remove all quotes first
        let cleanText = text.replace(/'/g, "");

        // Apply quotes to custom terms stored in ref
        customQuotedTermsRef.current.forEach((term) => {
          const termRegex = new RegExp(
            `\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`,
            "gi"
          );
          cleanText = cleanText.replace(termRegex, `'${term}'`);
        });

        // Apply quotes to common invoice terms
        const commonInvoiceTerms = [
          "invoice date",
          "Bill To address",
          "Total",
          "items",
          "description",
          "item_amount",
          "unit_price",
        ];

        commonInvoiceTerms.forEach((term) => {
          const termRegex = new RegExp(
            `\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`,
            "gi"
          );
          cleanText = cleanText.replace(termRegex, `'${term}'`);
        });

        return cleanText;
      } else {
        // For other services, remove quotes but still track custom ones
        return text.replace(/'/g, "");
      }
    };

    setItems((prevItems) => {
      const updatePromptFormatting = (itemsArray) => {
        return itemsArray.map((item) => ({
          ...item,
          prompt: formatPromptForService(item.prompt),
          children:
            item.children && item.children.length > 0
              ? updatePromptFormatting(item.children)
              : item.children,
        }));
      };

      return updatePromptFormatting(prevItems);
    });
  }, [selectedService, setItems, isInitialized]);

  const uploadedFiles = useSelector((state) => {
    return state?.file?.files;
  });

  console.log("primary", uploadedFiles);

  // Function to handle adding a new item (row) to the table

  const handleAddItem = (index) => {
    const newItems = [...items];

    const promptOrders = newItems.flatMap((item) => {
      const orders = [];

      if (typeof item.promptOrder === "number") {
        orders.push(item.promptOrder);
      }

      if (Array.isArray(item.children)) {
        item.children.forEach((child) => {
          if (typeof child.promptOrder === "number") {
            orders.push(child.promptOrder);
          }
        });
      }

      return orders;
    });

    const maxPromptOrder =
      promptOrders.length > 0 ? Math.max(...promptOrders) : 0;
    const nextPromptOrder = maxPromptOrder + 1;

    newItems.push({
      prompt: "",
      column: "",
      name: "",
      result: "",
      showIcon: false,
      isTablePrompt: false,
      children: [],
      dataType: "string",
      isRequired: true,
      isMandatory: true,
      id: generateUUID(),
      promptOrder: nextPromptOrder,
    });

    setItems(newItems);
  };

  // Function to handle adding a sub-prompt to a table prompt
  const handleAddSubPrompt = (index) => {
    const updatedItems = [...items];

    // Get the parent item's prompt order
    const parentPromptOrder = updatedItems[index].promptOrder;

    // Count existing children for this parent
    const existingChildrenCount = updatedItems[index].children.length;

    // The new sub-prompt should be: parent order + children count + 1
    const newSubPromptOrder = parentPromptOrder + existingChildrenCount + 1;

    // Now we need to shift all items that come after this position
    // First, collect all items (main + children) that need to be renumbered
    const allItemsToRenumber = [];

    updatedItems.forEach((item, itemIndex) => {
      if (item.promptOrder >= newSubPromptOrder && itemIndex !== index) {
        allItemsToRenumber.push({ type: "main", index: itemIndex });
      }

      item.children.forEach((child, childIndex) => {
        if (child.promptOrder >= newSubPromptOrder) {
          allItemsToRenumber.push({
            type: "child",
            parentIndex: itemIndex,
            childIndex: childIndex,
          });
        }
      });
    });

    // Shift all subsequent items by +1
    allItemsToRenumber.forEach((item) => {
      if (item.type === "main") {
        updatedItems[item.index].promptOrder += 1;
      } else {
        updatedItems[item.parentIndex].children[
          item.childIndex
        ].promptOrder += 1;
      }
    });

    // Add the new sub-prompt
    updatedItems[index].children.push({
      prompt: "",
      column: "",
      dataType: "string",
      isMandatory: true,
      showIcon: false,
      promptOrder: newSubPromptOrder,
      id: generateUUID(),
    });

    setItems(updatedItems);
  };

  // Function to handle the deletion of a prompt (row)
  const handleDeleteItem = (index, isChild = false, childId = null) => {
    console.log("removing items", items);

    if (isChild && childId !== null) {
      const updatedItems = items.map((item, idx) => {
        if (idx === index) {
          return {
            ...item,
            children: item.children.filter((child) => child.id !== childId), // Use ID instead of index
          };
        }
        return item;
      });
      setItems(updatedItems);
    } else {
      const updatedItems = items.filter((_, idx) => idx !== index);
      setItems(updatedItems);
    }
  };

  // Function to handle changes to item input fields
  const handleInputChange = (
    index,
    field,
    value,
    isChild = false,
    childId = null
  ) => {
    const updatedItems = [...items];

    if (isChild && childId !== null) {
      // Find the child by ID instead of using index
      const childIndex = updatedItems[index].children.findIndex(
        (child) => child.id === childId
      );
      if (childIndex !== -1) {
        updatedItems[index].children[childIndex][field] = value;
      }
    } else {
      updatedItems[index][field] = value;
    }

    setItems(updatedItems);
  };

  const generatePromptSqlQuery = (state) => {
    // Check if any object in the state array has isTablePrompt === true
    let isTablePrompt = false;

    for (let i = 0; i < state.length; i++) {
      if (state[i].isTablePrompt) {
        // eslint-disable-next-line no-unused-vars
        isTablePrompt = true;
        break; // Exit the loop as soon as we find a match
      }
    }

    // Set columnType based on the result of the check

    setIsModalOpen(true); // Show the modal
  };

  const closeModal = () => {
    setIsModalOpen(false);
  };

  const handleClear = () => {
    setItems([
      {
        prompt: "",
        column: "",
        name: "",
        result: "",
        showIcon: false,
        isTablePrompt: false,
        children: [],
        id: "",
      },
    ]);
  };

  const handleAddTablePrompt = () => {
    const newItems = [...items];
    newItems.push({
      prompt: "",
      column: "",
      name: "",
      dataType: "array",
      isMandatory: true,
      showIcon: false,
      children: [],
      isTablePrompt: true,
      promptOrder: items.length + 1,
      id: generateUUID(),
    });
    setItems(newItems);
  };

  const handleDragEnd = (result) => {
    if (!result.destination) {
      return;
    }

    const { source, destination, type } = result;

    // Handle main list items
    if (type === "list") {
      const reorderedItems = Array.from(items);
      const [removed] = reorderedItems.splice(source.index, 1);
      reorderedItems.splice(destination.index, 0, removed);
      setItems(reorderedItems);
    }
    // Handle child items
    else if (type === "child") {
      const parentIndex = parseInt(result.source.droppableId.split("-")[1]);
      const reorderedChildren = Array.from(items[parentIndex].children);
      const [removed] = reorderedChildren.splice(source.index, 1);
      reorderedChildren.splice(destination.index, 0, removed);

      const updatedItems = Array.from(items);
      updatedItems[parentIndex] = {
        ...updatedItems[parentIndex],
        children: reorderedChildren,
      };
      setItems(updatedItems);
    }
  };

  const handleFileChange = (event) => {
    // Reset the file input value after handling the file
    const selectedFile = event.target.files[0];

    if (selectedFile) {
      const fileExtension = selectedFile.name.split(".").pop().toLowerCase();
      if (fileExtension !== "sql") {
        toast.error("Only .sql files are allowed!");
        event.target.value = ""; // Reset the input
        return;
      }

      if (files.length >= 1) {
        toast.error("Only one SQL file can be uploaded at a time!");
        event.target.value = ""; // Reset the input
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const fileContent = reader.result;
        console.log("File loaded, content length:", fileContent?.length);

        // FIXED: Pass both parameters to parseSQLFile
        parseSQLFile(fileContent, setHasParsedSQL);

        setFiles([...files, selectedFile]);
        event.target.value = ""; // Reset the input after successful upload
      };
      reader.readAsText(selectedFile);
    }
  };

  const extractSQLValues = (valuesString) => {
    const values = [];
    let currentValue = "";
    let inQuote = false;
    let quoteChar = null;
    let depth = 0; // Track nested quotes

    for (let i = 0; i < valuesString.length; i++) {
      const char = valuesString[i];
      const nextChar = valuesString[i + 1];

      if (char === "'") {
        if (!inQuote) {
          inQuote = true;
          quoteChar = "'";
        } else if (quoteChar === "'") {
          if (nextChar === "'") {
            // Handle escaped quote
            currentValue += " ' ";
            i++; // Skip the next quote
          } else {
            // Only end quote if we're not inside a nested quote
            if (depth === 0) {
              inQuote = false;
              quoteChar = null;
            } else {
              currentValue += " ' ";
            }
          }
        } else {
          if (inQuote) depth++;
          currentValue += char;
        }
      } else if (char === "\\" && nextChar === "'") {
        currentValue += " ' ";
        i++; // Skip the escaped quote
      } else if (char === "," && !inQuote) {
        values.push(currentValue.trim());
        currentValue = "";
        depth = 0;
      } else {
        currentValue += char;
      }
    }

    if (currentValue.trim()) {
      values.push(currentValue.trim());
    }

    return values;
  };

  const handleQuotes = (str) => {
    if (!str) return "";
    let result = str.trim();

    if (result.startsWith("{") || result.includes('"start_page"')) {
      const cleaned = result.replace(/\\"/g, '"').replace(/^'|'$/g, "");
      try {
        const parsed = JSON.parse(cleaned);
        return JSON.stringify(parsed);
      } catch (e) {}
    }

    if (result.startsWith("'") && result.endsWith("'")) {
      result = result.slice(1, -1);
    }

    // Remove all backslashes
    result = result.replace(/\\/g, "");

    // Normalize spaces around single quotes and trim spaces inside quotes
    result = result.replace(
      /\s*'([^']*?)'\s*/g,
      (match, p1) => ` '${p1.trim()}' `
    );

    // Normalize spaces before punctuation like commas and periods
    result = result.replace(/\s+([,.:;!?])/g, "$1");

    // Trim extra spaces at the ends if needed
    return result.trim();
  };

  // const parseSQLFile = (fileContent) => {
  //   try {
  //     // Split into individual queries and clean them
  //     const queries = fileContent
  //       .split(";")
  //       .map((query) => query.trim())
  //       .filter((query) => query.length > 0);

  //     const parsedItems = [];
  //     let order = 1;

  //     for (const query of queries) {
  //       // Extract the values part
  //       const valuesMatch = query.match(/VALUES\s*\((.*)\)/is);
  //       if (!valuesMatch) continue;

  //       const valuesContent = valuesMatch[1];
  //       const values = extractSQLValues(valuesContent);

  //       // Values order: id, prompt, db_column, column_type, parser_id, date_created, date_updated
  //       const prompt = handleQuotes(values[1]);
  //       const dbColumn = handleQuotes(values[2]);
  //       const columnType = handleQuotes(values[3]);

  //       // Since SQL doesn't have a separate name field, always use db_column as name
  //       // const defaultName = dbColumn;

  //       if (columnType.toLowerCase() === "table") {
  //         // Handle table type entries
  //         const columnParts = dbColumn.split(",").map((col) => col.trim());
  //         debugger;
  //         const promptParts = prompt.split("|").map((p) => p.trim());

  //         const mainPrompt = promptParts[0];
  //         const mainColumn = columnParts[0];

  //         // Assign promptOrder to parent and increment for each child
  //         let parentOrder = order++;
  //         // eslint-disable-next-line
  //         const children = columnParts.slice(1).map((col, idx) => ({
  //           prompt: handleQuotes(promptParts[idx + 1] || ""),
  //           column: col,
  //           name: col, // Default to column name for children
  //           showIcon: false,
  //           promptOrder: order++,
  //           dataType: "string",
  //           isMandatory: true,

  //           // Note: children don't have 'children', 'isTablePrompt' properties
  //         }));

  //         parsedItems.push({
  //           prompt: mainPrompt,
  //           column: mainColumn,
  //           name: mainColumn, // Always use column as name for consistency
  //           showIcon: false,
  //           children,
  //           isTablePrompt: true,
  //           promptOrder: parentOrder,
  //           dataType: "array",
  //           isMandatory: true,
  //           id: generateUUID(),
  //         });
  //       } else {
  //         // Handle regular entries
  //         parsedItems.push({
  //           prompt,
  //           column: dbColumn,
  //           name: dbColumn, // Always use column as name for consistency
  //           showIcon: false,
  //           children: [],
  //           isTablePrompt: false,
  //           promptOrder: order++,
  //           dataType: "string",
  //           isMandatory: true,
  //           id: generateUUID(),
  //         });
  //       }
  //     }

  //     setItems(parsedItems);
  //     toast.success("SQL file parsed successfully!");
  //   } catch (error) {
  //     console.error("Error parsing SQL file:", error);
  //     toast.error(`Error parsing SQL file: ${error.message}`);
  //   }
  // };

  // const parseSQLFile = (fileContent) => {
  //   try {
  //     const queries = fileContent
  //       .split(";")
  //       .map((query) => query.trim())
  //       .filter((query) => query.toLowerCase().startsWith("insert"));

  //     const parsedItems = [];

  //     for (const query of queries) {
  //       const valuesMatch = query.match(/VALUES\s*\((.*)\)/is);
  //       if (!valuesMatch) continue;

  //       const valuesContent = valuesMatch[1];
  //       const values = extractSQLValues(valuesContent);

  //       // Order: id, prompt, db_column, column_type, parser_id, date_created, date_updated, value_type, mandatory_value, prompt_order, name
  //       const prompt = handleQuotes(values[1]);
  //       const dbColumn = handleQuotes(values[2]);
  //       const columnType = handleQuotes(values[3]);
  //       const valueType = handleQuotes(values[7]);
  //       const mandatoryValue = handleQuotes(values[8]);
  //       const promptOrder = parseInt(handleQuotes(values[9])) || 1;
  //       const name = handleQuotes(values[10]);

  //       if (columnType.toLowerCase() === "table") {
  //         // Split all fields for children
  //         const columnParts = dbColumn.split(",").map((v) => v.trim());
  //         const promptParts = prompt.split("|").map((v) => v.trim());
  //         const valueTypeParts = valueType.split(",").map((v) => v.trim());
  //         const mandatoryParts = mandatoryValue.split(",").map((v) => v.trim());
  //         const nameParts = name.split(",").map((v) => v.trim());

  //         // Ensure all arrays have consistent length
  //         const maxLength = Math.max(
  //           columnParts.length,
  //           promptParts.length,
  //           valueTypeParts.length,
  //           mandatoryParts.length,
  //           nameParts.length
  //         );

  //         // Pad arrays to same length with safe defaults
  //         while (promptParts.length < maxLength) promptParts.push("");
  //         while (valueTypeParts.length < maxLength)
  //           valueTypeParts.push("string");
  //         while (mandatoryParts.length < maxLength)
  //           mandatoryParts.push("false");
  //         while (nameParts.length < maxLength) nameParts.push("");
  //         while (columnParts.length < maxLength)
  //           columnParts.push(`col_${columnParts.length}`);

  //         // Extract main (parent) properties
  //         const mainPrompt = promptParts[0] || "";
  //         const mainColumn = columnParts[0] || "";
  //         const mainName = nameParts[0] || "";
  //         const mainValueType = valueTypeParts[0] || "object";
  //         const mainMandatory = (mandatoryParts[0] || "false") === "true";

  //         // Generate unique parent ID
  //         const parentId = Date.now() + Math.random();

  //         // Create children array with proper structure and IDs
  //         const children = columnParts.slice(1).map((col, idx) => {
  //           const childIndex = idx + 1;
  //           return {
  //             id: Date.now() + Math.random() + childIndex, // ✅ Generate unique ID for each child
  //             prompt: promptParts[childIndex] || "",
  //             column: col || `child_col_${idx}`,
  //             name: nameParts[childIndex] || col || `child_${idx}`,
  //             isMandatory: (mandatoryParts[childIndex] || "false") === "true",
  //             showIcon: false,
  //             result: "",
  //             isTablePrompt: false,
  //             children: [],
  //             promptOrder: promptOrder + childIndex,
  //             dataType: valueTypeParts[childIndex] || "string",
  //           };
  //         });

  //         // Create parent table item with ID
  //         const tableItem = {
  //           id: parentId, // ✅ Generate unique ID for parent
  //           prompt: mainPrompt,
  //           column: mainColumn,
  //           name: mainName,
  //           isMandatory: mainMandatory,
  //           result: "",
  //           showIcon: false,
  //           isTablePrompt: true,
  //           children,
  //           promptOrder: promptOrder,
  //           dataType: mainValueType,
  //         };

  //         parsedItems.push(tableItem);
  //       } else {
  //         // Regular non-table item with ID
  //         const regularItem = {
  //           id: Date.now() + Math.random(), // ✅ Generate unique ID
  //           prompt: prompt,
  //           column: dbColumn,
  //           name: name,
  //           isMandatory: (mandatoryValue || "false") === "true",
  //           result: "",
  //           showIcon: false,
  //           isTablePrompt: false,
  //           children: [],
  //           promptOrder: promptOrder,
  //           dataType: valueType || "string",
  //         };

  //         parsedItems.push(regularItem);
  //       }
  //     }

  //     console.log("Final parsed items:", parsedItems);
  //     setItems(parsedItems);
  //     toast.success("SQL file parsed successfully!");
  //   } catch (error) {
  //     console.error("Error parsing SQL file:", error);
  //     toast.error(`Error parsing SQL file: ${error.message}`);
  //   }
  // };

  // Add state for SQL parsing
  // const [hasParsedSQL, setHasParsedSQL] = useState(false);

  // Define formatItemsForService function ONCE, outside of useEffect
  // const formatItemsForService = (items, selectedService) => {
  //   const needsSingleQuotes = selectedService === "vision_quest;minicmp2_6";

  //   const formatPrompt = (text) => {
  //     if (needsSingleQuotes) {
  //       return text; // Keep single quotes as they are for vision_quest;minicmp2_6
  //     } else {
  //       return text.replace(/'/g, ""); // Remove all single quotes for other services
  //     }
  //   };

  //   return items.map((item) => ({
  //     ...item,
  //     prompt: formatPrompt(item.prompt),
  //     children:
  //       item.children?.map((child) => ({
  //         ...child,
  //         prompt: formatPrompt(child.prompt),
  //       })) || [],
  //   }));
  // };

  const parseSQLFile = (fileContent) => {
    try {
      console.log("Starting to parse SQL file...");
      console.log("File content length:", fileContent.length);

      const queries = fileContent
        .split(";")
        .map((query) => query.trim())
        .filter((query) => query.toLowerCase().startsWith("insert"));

      console.log("Found queries:", queries.length);

      const parsedItems = [];

      for (const query of queries) {
        console.log("Processing query:", query.substring(0, 100) + "...");

        const valuesMatch = query.match(/VALUES\s*\((.*)\)/is);
        if (!valuesMatch) {
          console.log("No VALUES match found for query");
          continue;
        }

        const valuesContent = valuesMatch[1];
        console.log("Values content:", valuesContent);

        const values = extractSQLValues(valuesContent);
        console.log("Extracted values:", values);

        // Order: id, prompt, db_column, column_type, parser_id, date_created, date_updated, value_type, mandatory_value, prompt_order, name
        const prompt = handleQuotes(values[1]);
        const dbColumn = handleQuotes(values[2]);
        const columnType = handleQuotes(values[3]);
        const valueType = handleQuotes(values[7]);
        const mandatoryValue = handleQuotes(values[8]);
        const promptOrder = parseInt(handleQuotes(values[9])) || 1;
        const name = handleQuotes(values[10]);

        console.log("Parsed values:", {
          prompt,
          dbColumn,
          columnType,
          valueType,
          mandatoryValue,
          promptOrder,
          name,
        });

        if (columnType.toLowerCase() === "table") {
          console.log("Processing table type");

          // Split all fields for children
          const columnParts = dbColumn.split(",").map((v) => v.trim());
          const promptParts = prompt.split("|").map((v) => v.trim());
          const valueTypeParts = valueType.split(",").map((v) => v.trim());
          const mandatoryParts = mandatoryValue.split(",").map((v) => v.trim());
          const nameParts = name.split(",").map((v) => v.trim());

          // Ensure all arrays have consistent length
          const maxLength = Math.max(
            columnParts.length,
            promptParts.length,
            valueTypeParts.length,
            mandatoryParts.length,
            nameParts.length
          );

          // Pad arrays to same length with safe defaults
          while (promptParts.length < maxLength) promptParts.push("");
          while (valueTypeParts.length < maxLength)
            valueTypeParts.push("string");
          while (mandatoryParts.length < maxLength)
            mandatoryParts.push("false");
          while (nameParts.length < maxLength) nameParts.push("");
          while (columnParts.length < maxLength)
            columnParts.push(`col_${columnParts.length}`);

          // Extract main (parent) properties
          const mainPrompt = promptParts[0] || "";
          const mainColumn = columnParts[0] || "";
          const mainName = nameParts[0] || "";
          const mainValueType = valueTypeParts[0] || "object";
          const mainMandatory = (mandatoryParts[0] || "false") === "true";

          // Generate unique parent ID
          const parentId = crypto.randomUUID();

          // Create children array with proper structure and IDs
          const children = columnParts.slice(1).map((col, idx) => {
            const childIndex = idx + 1;
            return {
              id: crypto.randomUUID(),
              prompt: promptParts[childIndex] || "",
              column: col || `child_col_${idx}`,
              name: nameParts[childIndex] || "",
              isMandatory: (mandatoryParts[childIndex] || "false") === "true",
              showIcon: false,
              result: "",
              isTablePrompt: false,
              children: [],
              promptOrder: promptOrder + childIndex,
              dataType: valueTypeParts[childIndex] || "string",
            };
          });

          // Create parent table item with ID
          const tableItem = {
            id: parentId,
            prompt: mainPrompt,
            column: mainColumn,
            name: mainName,
            isMandatory: mainMandatory,
            result: "",
            showIcon: false,
            isTablePrompt: true,
            children,
            promptOrder: promptOrder,
            dataType: mainValueType,
          };

          parsedItems.push(tableItem);
        } else {
          console.log("Processing regular type");
          // Regular non-table item with ID
          const regularItem = {
            id: crypto.randomUUID(),
            prompt: prompt,
            column: dbColumn,
            name: name || "",
            isMandatory: (mandatoryValue || "false") === "true",
            result: "",
            showIcon: false,
            isTablePrompt: false,
            children: [],
            promptOrder: promptOrder,
            dataType: valueType || "string",
          };

          parsedItems.push(regularItem);
        }
      }

      console.log("Final parsed items:", parsedItems);

      // Sort by promptOrder
      parsedItems.sort((a, b) => a.promptOrder - b.promptOrder);

      // Set both parsedItems and items
      if (
        typeof setParsedItems === "function" &&
        typeof setItems === "function"
      ) {
        setParsedItems(parsedItems);
        setItems(parsedItems); // Set items directly for immediate display
        console.log("Items set in global state");
      } else {
        console.error("setParsedItems or setItems is not a function");
      }

      toast.success("SQL file parsed successfully!");
      return parsedItems; // Return for potential use
    } catch (error) {
      console.error("Error parsing SQL file:", error);
      toast.error(`Error parsing SQL file: ${error.message}`);
      return null;
    }
  };

  const [hasParsedSQL, setHasParsedSQL] = useState(false);

  useEffect(() => {
    // Only initialize once when component first loads AND no SQL has been parsed
    if (isInitialized && !hasParsedSQL) return;

    // If we have parsed items from SQL, use them instead of defaults
    if (parsedItems && parsedItems.length > 0 && !isInitialized) {
      console.log("Using parsed items from SQL");
      const formattedItems = formatItemsForService(
        parsedItems,
        selectedService
      );
      setItems(formattedItems);
      setIsInitialized(true);
      setHasParsedSQL(true);
      return;
    }

    // Only set defaults if no SQL has been parsed
    if (!hasParsedSQL) {
      console.log("Setting default items");
      const needsSingleQuotes = selectedService === "vision_quest;minicmp2_6";

      const formatPrompt = (text) => {
        if (needsSingleQuotes) {
          return text; // Keep single quotes as they are for vision_quest;minicmp2_6
        } else {
          return text.replace(/'/g, ""); // Remove all single quotes for other services
        }
      };

      const defaultItems = [
        {
          prompt: formatPrompt(
            "Extract the vendor name from the invoice. It is typically located at the top of the document, near the logo."
          ),
          column: "vendor_name",
          name: "vendor_name",
          showIcon: false,
          children: [],
          isTablePrompt: false,
          promptOrder: 1,
          dataType: "string",
          isMandatory: true,
          id: crypto.randomUUID(),
        },
        {
          prompt: formatPrompt(
            "Extract the invoice number from the invoice. Look for the number immediately following or near labels such as 'Invoice #,' or 'Invoice'."
          ),
          column: "invoice_number",
          name: "invoice_number",
          showIcon: false,
          children: [],
          isTablePrompt: false,
          promptOrder: 2,
          dataType: "string",
          isMandatory: true,
          id: crypto.randomUUID(),
        },
        {
          prompt: formatPrompt("Extract the 'invoice date'."),
          column: "invoice_date",
          name: "invoice_date",
          showIcon: false,
          children: [],
          isTablePrompt: false,
          promptOrder: 3,
          dataType: "string",
          isMandatory: true,
          id: crypto.randomUUID(),
        },
        {
          prompt: formatPrompt("What is 'Bill To address'?"),
          column: "bill_to_address",
          name: "bill_to_address",
          showIcon: false,
          children: [],
          isTablePrompt: false,
          promptOrder: 4,
          dataType: "string",
          isMandatory: true,
          id: crypto.randomUUID(),
        },
        {
          prompt: formatPrompt("What is 'Total'?"),
          column: "amount",
          name: "amount",
          showIcon: false,
          children: [],
          isTablePrompt: false,
          promptOrder: 5,
          dataType: "string",
          isMandatory: true,
          id: crypto.randomUUID(),
        },
        {
          prompt: formatPrompt("Extract 'items' from items table."),
          column: "items_table",
          name: "items_table",
          showIcon: false,
          children: [
            {
              prompt: formatPrompt("What is 'description'?"),
              column: "description",
              name: "description",
              showIcon: false,
              promptOrder: 7,
              dataType: "string",
              isMandatory: true,
              id: crypto.randomUUID(),
            },
            {
              prompt: formatPrompt("What is 'item_amount'?"),
              column: "item_amount",
              name: "item_amount",
              showIcon: false,
              promptOrder: 8,
              dataType: "string",
              isMandatory: true,
              id: crypto.randomUUID(),
            },
            {
              prompt: formatPrompt("What is 'unit_price' of each item?"),
              column: "unit_price",
              name: "unit_price",
              showIcon: false,
              promptOrder: 9,
              dataType: "string",
              isMandatory: true,
              id: crypto.randomUUID(),
            },
          ],
          isTablePrompt: true,
          promptOrder: 6,
          dataType: "array",
          isMandatory: true,
          id: crypto.randomUUID(),
        },
      ];

      setItems(defaultItems);
    }

    setIsInitialized(true);
  }, [
    isInitialized,
    selectedService,
    selectedSubTab,
    parsedItems,
    hasParsedSQL,
    setItems,
  ]);

  // Helper function to format items based on service
  const formatItemsForService = (items, selectedService) => {
    const needsSingleQuotes = selectedService === "vision_quest;minicmp2_6";

    const formatPrompt = (text) => {
      if (needsSingleQuotes) {
        return text; // Keep single quotes as they are for vision_quest;minicmp2_6
      } else {
        return text.replace(/'/g, ""); // Remove all single quotes for other services
      }
    };

    return items.map((item) => ({
      ...item,
      prompt: formatPrompt(item.prompt),
      children:
        item.children?.map((child) => ({
          ...child,
          prompt: formatPrompt(child.prompt),
        })) || [],
    }));
  };

  // Updated SQL parsing trigger function
  // const handleSQLParse = (fileContent) => {
  //   const result = parseSQLFile(fileContent);
  //   if (result && result.length > 0) {
  //     setHasParsedSQL(true);
  //   }
  // };

  const handleDelete = (fileName) => {
    // Using functional update for setFiles to ensure the state is updated correctly
    setFiles((prevFiles) => prevFiles.filter((file) => file.name !== fileName)); // Remove the file from the

    // Show success toast with filename
    toast.success(`File "${fileName}" has been deleted!`, {
      autoClose: 3000, // Toast auto-closes after 3 seconds
    });
  };

  const handleDownload = () => {
    if (playgroundCompareTraceIdsResponse.length === 0) return;

    const allRows = [];

    playgroundCompareTraceIdsResponse.forEach((item, index) => {
      const traceId = item.traceId;
      const filename = item.data?.files?.[0] || "N/A";
      const requestResponse =
        item.data?.request_response?.result?.response ?? [];
      const query = item.data?.query ?? [];

      // Add horizontal space (empty row) between different traceIds (files)
      if (index > 0) {
        allRows.push({
          Filename: "",
          TraceID: "",
          Prompt: "",
          Column: "",
          Result: "",
          Alias: "",
        });
      }

      // Process all query items, including metadata
      query.forEach((queryItem) => {
        const matchingResponse = requestResponse.find(
          (resp) => resp.alias === queryItem.Alias
        );

        // Check if the Text is JSON-like (indicating metadata prompt)
        const isJsonPrompt = isJSONLike(queryItem.Text);

        // Always include JSON-like prompts in the Excel
        if (isJsonPrompt) {
          allRows.push({
            Filename: filename,
            TraceID: traceId,
            Prompt: queryItem.Text,
            Column: queryItem.Alias,
            Result: matchingResponse?.text ?? "", // Use empty if no response
            Alias: queryItem.Alias,
          });
        }

        // Handle regular text queries (not JSON or tables)
        else if (queryItem.Text && !queryItem.Table) {
          if (matchingResponse && matchingResponse.text !== undefined) {
            allRows.push({
              Filename: filename,
              TraceID: traceId,
              Prompt: queryItem.Text,
              Column: queryItem.Alias,
              Result: matchingResponse.text,
              Alias: queryItem.Alias,
            });
          }
        }
      });

      // Process table data (keep existing table handling logic)
      requestResponse.forEach((entry) => {
        if (entry.table) {
          // Find the table query definition
          const tableQueryObj = query.find(
            (q) =>
              (q.Table && q.Table.query.Alias === entry.alias) ||
              (q.Table && q.Table.query.Alias === "items_table")
          );

          // Add table section header row if we have a matching query
          if (tableQueryObj) {
            allRows.push({
              Filename: filename,
              TraceID: traceId,
              Prompt: tableQueryObj.Table.query.Text,
              Column: tableQueryObj.Table.query.Alias,
              Result: "",
              Alias: entry.alias,
            });
          }

          // Process table rows
          if (Array.isArray(entry.table)) {
            entry.table.forEach((row) => {
              if (Array.isArray(row)) {
                row.forEach((cell) => {
                  // Find the matching column query from the table definition
                  const matchingColumnQuery =
                    tableQueryObj?.Table?.queries?.find(
                      (q) => q.Alias === cell.alias
                    );

                  allRows.push({
                    Filename: filename,
                    TraceID: traceId,
                    Prompt: matchingColumnQuery?.Text || "",
                    Column: cell.alias || "",
                    Result: cell.text || "",
                    Alias: cell.alias || "",
                  });
                });
              }
            });
          }
        }
      });
    });

    // Convert to Excel and download
    const worksheet = XLSX.utils.json_to_sheet(allRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Data");
    XLSX.writeFile(workbook, "trace_responses.xlsx");

    console.log("allRows:", allRows);
  };

  // Helper function to check if text is JSON-like
  const isJSONLike = (text) => {
    try {
      const parsed = JSON.parse(text);
      return parsed && typeof parsed === "object";
    } catch (e) {
      return false;
    }
  };

  // Dummy services data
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

    // { id: "aws;textract", name: "AWS;TEXTRACT" },
  ];

  const openParserPopup = () => {
    setparserIdModal(true);
  };

  // handleCreateParsers
  // -------------------------------------------------------------

  const handleCreateParsers = async (itemState) => {
    if (!parserId || !parserId.trim()) {
      toast.error(
        "Parser ID is missing. Please create/select a parser first.",
        {
          className: "bg-red-100 text-red-600",
          position: "top-right",
          autoClose: 3000,
          theme: "colored",
          icon: "🚨",
        }
      );
      return;
    }

    if (!itemState || itemState.length === 0) {
      toast.error("No prompts available. Please add at least one prompt.", {
        className: "bg-red-100 text-red-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "🚨",
      });
      return;
    }

    const mergedItems = itemState.map((item) => {
      if (
        item.column === "metadata" &&
        item.prompt &&
        item.prompt.trim().startsWith("{") &&
        systemPrompt &&
        systemPrompt.trim()
      ) {
        try {
          const metadataJson = JSON.parse(item.prompt);
          const prompts = systemPrompt
            .replace(/\|/g, "\n")
            .split("\n")
            .map((prompt) => prompt.trim())
            .filter((prompt) => prompt);

          metadataJson.system_prompt = prompts.join(" | ");

          return {
            ...item,
            prompt: JSON.stringify(metadataJson),
          };
        } catch (e) {
          return item;
        }
      }
      return item;
    });

    const payload = {
      prompts: mergedItems.map((item) => {
        if (item.isTablePrompt) {
          const combinedPrompt = [
            item.prompt,
            ...item.children.map((c) => c.prompt),
          ].join(" | ");

          const combinedDbColumn = [
            item.column,
            ...item.children.map((c) => c.column),
          ].join(", ");

          const valueTypeList = [
            item.dataType || "text",
            ...item.children.map((c) => c.dataType || "text"),
          ].join(", ");

          const mandatoryList = [
            item.isMandatory ? "true" : "false",
            ...item.children.map((c) => (c.isMandatory ? "true" : "false")),
          ].join(", ");

          const nameList = [
            item.name,
            ...item.children.map((c) => c.name),
          ].join(", ");

          return {
            prompt: combinedPrompt,
            db_column: combinedDbColumn,
            column_type: "table",
            parser_id: parserId,
            value_type: valueTypeList,
            mandatory_value: mandatoryList,
            name: nameList, // ✅ Add combined name for table prompt
            prompt_order: item.promptOrder,
          };
        }

        return {
          prompt: item.prompt,
          db_column: item.column,
          column_type: "common",
          parser_id: parserId,
          value_type: item.dataType || "text",
          mandatory_value: item.isMandatory ? "true" : "false",
          name: item.name, // ✅ Add name for non-table prompt
          prompt_order: item.promptOrder,
        };
      }),
    };

    console.log("Item payload:", payload);

    try {
      setIsSubmitting(true);

      const response = await fetch(
        `${
          window._env_?.REACT_APP_API_PARSER_AUTOMATION_ENDPOINT ||
          process.env.REACT_APP_API_PARSER_AUTOMATION_ENDPOINT
        }/insert-prompts`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to insert prompts");
      }

      const responseData = await response.json();
      console.log("Prompts inserted successfully:", responseData);

      toast.success("Prompts inserted successfully!", {
        className: "bg-green-100 text-green-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "✅",
      });

      setItemState([]);
      setparserIdModal(false);
    } catch (err) {
      console.error("Error inserting prompts:", err);
      toast.error("Error inserting prompts. Please try again.", {
        className: "bg-red-100 text-red-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "🚨",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // -------------------------------------------------------------
  const [parserIdModal, setparserIdModal] = useState(false);

  return (
    <>
      <div className="">
        <div className="mx-auto p-4 rounded-md">
          <div className="flex flex-col">
            {/* Upload Section */}
            <label htmlFor="sql-upload" className="cursor-pointer">
              <div className="flex items-center justify-center p-4 border-2 border-dashed border-gray-300 rounded-md hover:border-gray-500">
                <FaUpload className="text-2xl mr-2 text-blue-500" />
                <span className="text-sm font-bold">Click to upload SQL</span>
              </div>
            </label>
            <input
              id="sql-upload"
              type="file"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="flex flex-col gap-2 p-4 border-gray-300 rounded-md w-full">
              <div className="flex-col">
                <label className="text-sm font-semibold p-1">
                  Build System Prompt
                </label>
              </div>
              <div>
                <textarea
                  className="border w-full h-32 border-gray-400 rounded p-4 resize-none"
                  placeholder={`- Dates should be parsed in MM/DD/YYYY format\n- When numbers are in parentheses (e.g., (100)), they should be considered negative values`}
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                />
              </div>
            </div>
            <div className="flex flex-col gap-2 p-4 border-gray-300 rounded-md w-full">
              <div>
                <label className="text-sm font-semibold p-1">Service</label>
              </div>
              <div>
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
            </div>
          </div>
          <div className="flex items-center justify-center mt-5">
            {/* custom url  */}
          </div>
          {files?.length > 0 ? (
            <div className="pl-4">
              {" "}
              <h1 className="text-lg font-bold my-10">Uploaded Scripts</h1>
            </div>
          ) : null}

          {files.length > 0 && (
            <table className="min-w-full table-auto mt-6 border-collapse border border-gray-300">
              <thead>
                <tr className="bg-gray-100">
                  <th className="px-4 py-2 text-left border-b">File Name</th>
                  <th className="px-4 py-2 text-right border-b p-2 mr-11">
                    {" "}
                    {/* Added mr-4 */}
                  </th>
                </tr>
              </thead>
              <tbody>
                {files.map((file) => (
                  <tr key={file.name} className="border-b">
                    <td className="px-4 py-2">{file.name}</td>
                    <td className="px-4 py-2 text-right">
                      {" "}
                      {/* Added text-right */}
                      <button
                        onClick={() => handleDelete(file.name)}
                        className="bg-red-500 text-white px-4 py-1 rounded-md hover:bg-red-700"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <DragDropContext onDragEnd={handleDragEnd}>
            <Droppable droppableId="prompts" type="list">
              {(provided) => (
                <div className="overflow-x-auto">
                  <table
                    className="w-full border border-collapse table-auto"
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                  >
                    <thead>
                      <tr className="bg-gray-200">
                        <th className="w-10 hidden md:table-cell"></th>
                        <th className="p-2 md:p-4">Name</th>
                        <th className="p-2 md:p-4">Prompt</th>
                        <th className="p-2 md:p-4">DB Column</th>
                        <th className="p-2 md:p-4">Data Type</th>
                        <th className="p-2 md:p-4">Mandatory</th>
                        <th className="p-2 md:p-4">Prompt Order</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, index) => (
                        <React.Fragment key={item.id}>
                          {item.isTablePrompt &&
                            (index === 0 ||
                              !items[index - 1]?.isTablePrompt) && (
                              <tr>
                                <td colSpan="5">
                                  <hr className="border-t-4 border-gray-500 w-1/2 mx-auto my-6 rounded" />
                                </td>
                              </tr>
                            )}

                          <Draggable
                            key={`item-${index}`}
                            draggableId={`item-${index}`}
                            index={index}
                          >
                            {(provided) => (
                              <tr
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                className="hover:bg-gray-50"
                              >
                                <td
                                  {...provided.dragHandleProps}
                                  className="px-2 cursor-move text-gray-400 w-10 hidden md:table-cell"
                                >
                                  <div className="relative inline-block group">
                                    <RiDragMove2Line />
                                    <span className="absolute bottom-full left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-black text-white text-xs rounded px-2 py-1">
                                      Drag
                                    </span>
                                  </div>
                                </td>

                                <td className="px-2 md:px-4 py-2 md:py-3 align-top">
                                  <textarea
                                    type="text"
                                    value={item.name}
                                    onChange={(e) =>
                                      handleInputChange(
                                        index,
                                        "name",
                                        e.target.value
                                      )
                                    }
                                    className="border border-gray-300 p-2 w-full rounded text-sm md:text-base"
                                    placeholder={
                                      item.isTablePrompt
                                        ? "Enter Table Name"
                                        : "Enter Name"
                                    }
                                  />
                                </td>

                                <td className="px-2 md:px-4 py-2 md:py-3 text-gray-800 align-top">
                                  <div className="flex items-start gap-2">
                                    <button
                                      onClick={() => handleDeleteItem(index)}
                                      className="bg-red-500 text-white rounded-full p-1 flex-shrink-0 mt-2"
                                    >
                                      <FaMinusCircle size={14} />
                                    </button>
                                    <textarea
                                      type="text"
                                      value={item.prompt}
                                      onChange={(e) =>
                                        handleInputChange(
                                          index,
                                          "prompt",
                                          e.target.value
                                        )
                                      }
                                      className="border border-gray-300 p-2 w-full rounded text-sm md:text-base flex-1"
                                      placeholder={
                                        item.isTablePrompt
                                          ? "Enter Table Prompt"
                                          : "Enter Prompt"
                                      }
                                    />
                                  </div>
                                </td>

                                <td className="px-2 md:px-4 py-2 md:py-3 align-top">
                                  <textarea
                                    type="text"
                                    value={item.column}
                                    onChange={(e) =>
                                      handleInputChange(
                                        index,
                                        "column",
                                        e.target.value
                                      )
                                    }
                                    className="border border-gray-300 p-2 w-full rounded text-sm md:text-base"
                                    placeholder={
                                      item.isTablePrompt
                                        ? "Enter Table Column"
                                        : "Enter Column"
                                    }
                                  />
                                </td>

                                <td className="px-2 md:px-4 py-2 md:py-3 align-top">
                                  <DataTypeSelect
                                    value={item.dataType ?? ""}
                                    onChange={(val) =>
                                      handleInputChange(
                                        index,
                                        "dataType",
                                        val,
                                        false
                                      )
                                    }
                                    isTablePrompt={item.isTablePrompt}
                                  />
                                </td>
                                <td className="px-2 md:px-4 py-2 md:py-3 align-top">
                                  <div className="flex items-center">
                                    <label className="inline-flex items-center">
                                      <input
                                        type="checkbox"
                                        checked={item.isMandatory === true}
                                        onChange={(e) =>
                                          handleInputChange(
                                            index,
                                            "isMandatory",
                                            e.target.checked
                                          )
                                        }
                                        className="form-checkbox h-4 w-4 text-blue-600"
                                      />
                                      <span className="ml-2 text-sm text-gray-700">
                                        Mandatory
                                      </span>
                                    </label>
                                  </div>
                                </td>

                                <td className="px-2 md:px-4 py-2 md:py-3 align-top">
                                  <input
                                    type="number"
                                    value={item.promptOrder}
                                    onChange={(e) =>
                                      handleInputChange(
                                        index,
                                        "promptOrder",
                                        parseInt(e.target.value)
                                      )
                                    }
                                    className="border border-gray-300 p-2 w-20 rounded text-sm md:text-base"
                                    min="1"
                                  />
                                </td>
                              </tr>
                            )}
                          </Draggable>

                          {/* Add Sub Prompt Button for Table Prompts */}
                          {item.isTablePrompt && (
                            <tr>
                              <td colSpan="5" className="text-center">
                                <button
                                  onClick={() => handleAddSubPrompt(index)}
                                  className="text-blue-500 hover:underline"
                                >
                                  + Add Sub Prompt
                                </button>
                              </td>
                            </tr>
                          )}

                          {/* Child Prompts */}
                          {item.children?.length > 0 && (
                            <Droppable
                              droppableId={`children-${index}`}
                              type="child"
                            >
                              {(provided) => (
                                <tr>
                                  <td colSpan="6">
                                    <div
                                      ref={provided.innerRef}
                                      {...provided.droppableProps}
                                      className="ml-10 p-4 bg-gray-100 rounded-md"
                                    >
                                      {item.children.map(
                                        (child, childIndex) => (
                                          <Draggable
                                            key={child.id}
                                            draggableId={`child-${index}-${childIndex}`}
                                            index={childIndex}
                                          >
                                            {(provided) => (
                                              <div
                                                ref={provided.innerRef}
                                                {...provided.draggableProps}
                                                className="flex items-start my-3 gap-2"
                                              >
                                                {/* Drag Handle */}
                                                <div
                                                  {...provided.dragHandleProps}
                                                  className="cursor-move text-gray-400 mt-2 flex-shrink-0"
                                                >
                                                  <RiDragMove2Line />
                                                </div>

                                                {/* Child Name Input */}
                                                <textarea
                                                  type="text"
                                                  value={child.name}
                                                  onChange={(e) =>
                                                    handleInputChange(
                                                      index,
                                                      "name",
                                                      e.target.value,
                                                      true,
                                                      child.id // ✅ Use child.id instead
                                                    )
                                                  }
                                                  className="border border-gray-300 p-2 flex-1 rounded"
                                                  placeholder="Enter Child Name"
                                                />

                                                {/* Child Prompt Input with Delete Button */}
                                                <div className="flex items-start gap-2 flex-1">
                                                  <button
                                                    onClick={() =>
                                                      handleDeleteItem(
                                                        index,
                                                        true,
                                                        child.id // ✅ Use child.id instead
                                                      )
                                                    }
                                                    className="bg-red-500 text-white rounded-full p-1 flex-shrink-0 mt-2"
                                                  >
                                                    <FaMinusCircle size={14} />
                                                  </button>
                                                  <textarea
                                                    type="text"
                                                    value={child.prompt}
                                                    onChange={(e) =>
                                                      handleInputChange(
                                                        index,
                                                        "prompt",
                                                        e.target.value,
                                                        true,
                                                        child.id
                                                      )
                                                    }
                                                    className="border border-gray-300 p-2 flex-1 rounded"
                                                    placeholder="Enter Child Prompt"
                                                  />
                                                </div>

                                                {/* Child Column Input */}
                                                <textarea
                                                  type="text"
                                                  value={child.column}
                                                  onChange={(e) =>
                                                    handleInputChange(
                                                      index,
                                                      "column",
                                                      e.target.value,
                                                      true,
                                                      child.id
                                                    )
                                                  }
                                                  className="border border-gray-300 p-2 flex-1 rounded"
                                                  placeholder="Enter Child Column"
                                                />

                                                {/* Child Data Type Dropdown */}
                                                <div className="flex-shrink-0">
                                                  <DataTypeSelect
                                                    value={child.dataType ?? ""}
                                                    onChange={(val) =>
                                                      handleInputChange(
                                                        index,
                                                        "dataType",
                                                        val,
                                                        true,
                                                        child.id
                                                      )
                                                    }
                                                    isTablePrompt={false}
                                                  />
                                                </div>

                                                {/* Child Mandatory/Optional Checkbox */}
                                                <div className="flex items-start mt-2 flex-shrink-0">
                                                  <label className="inline-flex items-center">
                                                    <input
                                                      type="checkbox"
                                                      checked={
                                                        child.isMandatory ===
                                                        true
                                                      }
                                                      onChange={(e) =>
                                                        handleInputChange(
                                                          index,
                                                          "isMandatory",
                                                          e.target.checked,
                                                          true,
                                                          child.id
                                                        )
                                                      }
                                                      className="form-checkbox h-4 w-4 text-blue-600"
                                                    />
                                                    <span className="ml-2 text-sm text-gray-700">
                                                      Mandatory
                                                    </span>
                                                  </label>
                                                </div>

                                                {/* Child Prompt Order Input */}
                                                <input
                                                  type="number"
                                                  value={
                                                    child.promptOrder ||
                                                    item.promptOrder +
                                                      childIndex +
                                                      1
                                                  }
                                                  onChange={(e) =>
                                                    handleInputChange(
                                                      index,
                                                      "promptOrder",
                                                      parseInt(e.target.value),
                                                      true,
                                                      child.id
                                                    )
                                                  }
                                                  className="border border-gray-300 p-2 w-20 rounded text-sm md:text-base flex-shrink-0"
                                                  min={
                                                    item.promptOrder +
                                                    childIndex +
                                                    1
                                                  }
                                                />
                                              </div>
                                            )}
                                          </Draggable>
                                        )
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </Droppable>
                          )}

                          {/* Ending line for each table */}
                          {item.isTablePrompt && (
                            <tr>
                              <td colSpan="5">
                                <hr className="border-t-4 border-gray-500 w-1/2 mx-auto my-6 rounded" />
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      ))}
                      {provided.placeholder}
                    </tbody>
                  </table>
                </div>
              )}
            </Droppable>

            <ParserPopUp
              parserIdModal={parserIdModal}
              parserId={parserId}
              setParserId={setParserId}
              handleCreateParsers={handleCreateParsers}
              items={items}
              setItemState={setItemState}
              setParserIdModal={setparserIdModal}
              isSubmitting={isSubmitting}
              setIsSubmitting={setIsSubmitting}
              itemState={itemState}
            />
            <div className="flex flex-col items-center mt-6 gap-4">
              {/* First Row: Add Row / Add Table */}
              <div className="flex gap-4">
                <button
                  onClick={() => handleAddItem(-1)}
                  className="text-blue-500 hover:underline text-sm font-medium"
                >
                  + Add Row
                </button>
                <button
                  onClick={handleAddTablePrompt}
                  className="text-blue-500 hover:underline text-sm font-medium"
                >
                  + Add Table
                </button>
              </div>

              {/* Second Row: Action Buttons */}
              <div className="flex flex-wrap justify-center items-center gap-4">
                {/* Download Excel */}
                <button
                  onClick={handleDownload}
                  disabled={isDownloadExcelDisabled || loading}
                  className={`px-4 py-2 rounded-md text-white ${
                    loading || isDownloadExcelDisabled
                      ? "bg-emerald-400 cursor-not-allowed"
                      : "bg-emerald-600 hover:bg-emerald-500"
                  }`}
                >
                  Download Excel
                </button>

                {/* Create Prompts */}
                <button
                  onClick={openParserPopup}
                  className="min-w-[130px] px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-all duration-200 shadow-sm hover:shadow-md"
                >
                  Create Prompts
                </button>

                {/* Clear */}
                <button
                  onClick={handleClear}
                  className="min-w-[90px] px-4 py-2 bg-black text-white border border-gray-300 hover:bg-gray-700 text-sm font-medium rounded-lg transition-all duration-200 shadow-sm hover:shadow-md"
                >
                  Clear
                </button>

                {/* Generate Query */}
                <button
                  onClick={() => generatePromptSqlQuery(items)}
                  className="min-w-[140px] px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium rounded-lg transition-all duration-200 shadow-sm hover:shadow-md"
                >
                  Generate Query
                </button>

                {/* Execute */}
                <button
                  disabled={loading}
                  onClick={handleSubmit}
                  className={`px-4 py-2 font-small rounded-lg transition-all duration-200 shadow-sm hover:shadow-md text-white ${
                    loading
                      ? "bg-blue-400 cursor-not-allowed"
                      : "bg-blue-600 hover:bg-blue-500"
                  }`}
                >
                  {loading ? "Executing..." : "Execute"}
                </button>
              </div>

              {/* Modal */}
              {isModalOpen && (
                <ParentTableSqlGenerator
                  isOpen={isModalOpen}
                  closeModal={closeModal}
                  item={items}
                  systemPrompt={systemPrompt}
                />
              )}
            </div>
          </DragDropContext>
        </div>
      </div>
    </>
  );
};

const DataTypeSelect = ({ value, onChange, isTablePrompt }) => {
  const options = isTablePrompt
    ? [{ value: "array", label: "array" }]
    : dataTypes;
  const defaultValue = isTablePrompt ? "array" : "text";

  return (
    <Listbox value={value || defaultValue} onChange={onChange}>
      <div className="relative w-fit">
        <Listbox.Button className="flex items-center gap-2 focus:outline-none">
          <span className="inline-block border border-purple-400 bg-purple-50 text-purple-700 rounded-md px-3 py-1 text-sm transition">
            {options.find((dt) => dt.value === (value || defaultValue))
              ?.label || "Select"}
          </span>
          <ChevronDownIcon className="h-5 w-5 text-gray-400" />
        </Listbox.Button>
        <Listbox.Options
          className="absolute z-10 w-28 bg-white border border-gray-200 rounded-md shadow-lg"
          style={{
            top: "100%",
            left: 0,
            transform: "translateY(4px)",
            marginTop: 0,
            maxHeight: "200px",
            overflowY: "auto",
          }}
        >
          {options.map((dt) => (
            <Listbox.Option
              key={dt.value}
              value={dt.value}
              className={({ active }) =>
                `cursor-pointer select-none py-2 px-4 ${
                  active ? "bg-purple-100 text-purple-700" : "text-gray-900"
                }`
              }
            >
              {dt.label}
            </Listbox.Option>
          ))}
        </Listbox.Options>
      </div>
    </Listbox>
  );
};

export default PromptResultTable;
