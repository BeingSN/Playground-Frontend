/* eslint-disable react-hooks/exhaustive-deps */
import React, {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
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
import SchemaCurlPopup from "./Modals/SchemaCurlPopup";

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

  const [parserId, setParserId] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [itemState, setItemState] = useState([]);

  const [parserIdModal, setparserIdModal] = useState(false);

  const uploadedFiles = useSelector((state) => {
    return state?.file?.files;
  });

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
    setCompareTabLoading,
    generatedCurlCommand,
    setGeneratedCurlCommand,
    enableConfidenceScore,
    setEnableConfidenceScore,
  } = useContext(GlobalStateContext);

  const { hasInitializedPromptItems, setPromptItemsInitialized } =
    usePromptInitStore();

  console.log("service", selectedService);
  console.log("items", items);

  console.log(authToken);

  const { baseUrl, apiKey } = useContext(GlobalStateContext);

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
    playgroundCompareTraceIdsResponse?.some(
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

  // Add this state at the top of your component
  const [isInitialized, setIsInitialized] = useState(false);

  //Complete Fixed Trace ID System - Clean Syntax

  // Add these ref declarations at the top of your component (with other refs)
  const guaranteedAttemptCompleted = useRef(new Map());
  const activeTracePolling = useRef(new Map());
  const pollingPromises = useRef(new Map());
  const inProgressTraceIds = useRef(new Set());
  const pollingAttempts = useRef(new Map());
  const pollingStartTimes = useRef(new Map());
  const failedTraceIds = useRef(new Set());
  const circuitBreaker = useRef({
    failures: 0,
    isOpen: false,
    lastFailureTime: 0,
  });

  const currentExecutionId = useRef(0);
  const executionTraceIds = useRef(new Map());

  // Polling safeguards configuration
  const POLLING_SAFEGUARDS = {
    POLLING_INTERVAL: 10000,
    MAX_POLLING_TIME: 15 * 60 * 1000,
    MAX_POLLING_ATTEMPTS: 50,
    MAX_RETRY_ATTEMPTS: 3,
    CIRCUIT_BREAKER_THRESHOLD: 5,
  };

  const BATCH_CONFIG = {
    BATCH_SIZE: 12,
    BATCH_DELAY: 3500,
    MIN_BATCH_DELAY: 1000,
  };

  // Helper function to create batches
  const createBatches = (files, batchSize) => {
    const actualBatchSize = Math.max(1, Math.min(batchSize, files.length));
    const batches = [];
    for (let i = 0; i < files.length; i += actualBatchSize) {
      batches.push(files.slice(i, i + actualBatchSize));
    }
    return batches;
  };

  // Helper function to make a single first call for a trace ID
  const makeFirstCall = async (traceId, executionId) => {
    if (executionId !== currentExecutionId.current) {
      console.log(
        `🔄 SKIP: First call for trace ${traceId} from old execution ${executionId}`
      );
      return;
    }

    const traceIdUrl = baseUrl
      ? `${baseUrl.replace(/\/+$/, "")}/v1/trace_id/${traceId}`
      : ENDPOINTS.TRACE_ID(traceId);

    try {
      console.log(
        `🔍 FIRST CALL: Making initial call for trace ${traceId} (execution ${executionId})`
      );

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

      if (response.status === 403) {
        console.error(`🚨 FORBIDDEN: Trace ID ${traceId} access denied`);
        failedTraceIds.current.add(traceId);
        toast.error(`Access denied for trace ${traceId}`, {
          className: "bg-red-100 text-red-600",
          position: "top-right",
          autoClose: 3000,
          theme: "colored",
          icon: "🚨",
        });
        return;
      }

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();

      if (!data || typeof data !== "object") {
        throw new Error("Invalid response data format");
      }

      setTraceIdResponse((prevState) => {
        const index = prevState.findIndex((entry) => entry.traceId === traceId);
        if (index !== -1) {
          const updatedState = [...prevState];
          updatedState[index] = { traceId, data };
          return updatedState;
        }
        return [...prevState, { traceId, data }];
      });

      setplaygroundCompareTraceIdsResponse((prevState) => {
        const index = prevState.findIndex((entry) => entry.traceId === traceId);
        if (index !== -1) {
          const updatedState = [...prevState];
          updatedState[index] = { traceId, data };
          return updatedState;
        }
        return [...prevState, { traceId, data }];
      });

      const currentStatus = data.status ? data.status.toLowerCase() : "";
      console.log(`✅ FIRST CALL: Trace ${traceId} status: ${currentStatus}`);

      const finalStates = ["fulfilled", "failed"];
      if (finalStates.includes(currentStatus)) {
        console.log(
          `🎯 FIRST CALL: Trace ${traceId} already in final state: ${currentStatus}`
        );
        if (currentStatus === "failed") {
          failedTraceIds.current.add(traceId);
        }
        setTraceIds((prev) => prev.filter((id) => id !== traceId));
      }
    } catch (error) {
      console.error(`❌ FIRST CALL ERROR: Trace ${traceId}:`, error);
    }
  };

  // Function to start continuous polling for a single trace ID
  const startContinuousPolling = async (traceId, executionId) => {
    if (executionId !== currentExecutionId.current) {
      console.log(
        `🔄 SKIP: Trace ${traceId} from old execution ${executionId}, current is ${currentExecutionId.current}`
      );
      return;
    }

    if (activeTracePolling.current.has(traceId)) {
      console.log(`🔄 SKIP: Trace ${traceId} already being polled`);
      return;
    }

    console.log(
      `🚀 CONTINUOUS POLLING: Starting for trace ${traceId} (execution ${executionId})`
    );
    activeTracePolling.current.set(traceId, true);
    inProgressTraceIds.current.add(traceId);
    pollingStartTimes.current.set(traceId, Date.now());
    pollingAttempts.current.set(traceId, 0);

    const checkSingleTraceId = async (traceId) => {
      if (circuitBreaker.current.isOpen) {
        const timeSinceLastFailure =
          Date.now() - circuitBreaker.current.lastFailureTime;
        const CIRCUIT_RESET_TIME = 5 * 60 * 1000;

        if (timeSinceLastFailure > CIRCUIT_RESET_TIME) {
          console.log("🔄 Circuit breaker reset - resuming polling");
          circuitBreaker.current.isOpen = false;
          circuitBreaker.current.failures = 0;
        } else {
          console.log("⚡ Circuit breaker is open - skipping polling cycle");
          return;
        }
      }

      const startTime = pollingStartTimes.current.get(traceId) || Date.now();
      const elapsedTime = Date.now() - startTime;

      if (elapsedTime > POLLING_SAFEGUARDS.MAX_POLLING_TIME) {
        console.error(`⏰ TIMEOUT: Trace ${traceId} exceeded max polling time`);
        setTraceIds((prev) => prev.filter((id) => id !== traceId));
        inProgressTraceIds.current.delete(traceId);
        failedTraceIds.current.add(traceId);
        pollingAttempts.current.delete(traceId);
        pollingStartTimes.current.delete(traceId);
        guaranteedAttemptCompleted.current.delete(traceId);
        activeTracePolling.current.delete(traceId);
        pollingPromises.current.delete(traceId);
        toast.error(
          `Trace ${traceId} timed out after ${Math.round(
            elapsedTime / 60000
          )} minutes`
        );
        return;
      }

      const attemptCount = pollingAttempts.current.get(traceId) || 0;
      if (attemptCount >= POLLING_SAFEGUARDS.MAX_POLLING_ATTEMPTS) {
        console.error(
          `🔄 MAX ATTEMPTS: Trace ${traceId} exceeded max polling attempts`
        );
        setTraceIds((prev) => prev.filter((id) => id !== traceId));
        inProgressTraceIds.current.delete(traceId);
        failedTraceIds.current.add(traceId);
        pollingAttempts.current.delete(traceId);
        pollingStartTimes.current.delete(traceId);
        guaranteedAttemptCompleted.current.delete(traceId);
        activeTracePolling.current.delete(traceId);
        pollingPromises.current.delete(traceId);
        toast.error(`Trace ${traceId} exceeded maximum polling attempts`);
        return;
      }

      pollingAttempts.current.set(traceId, attemptCount + 1);

      const pollTraceId = async (retryCount = 0) => {
        if (retryCount >= POLLING_SAFEGUARDS.MAX_RETRY_ATTEMPTS) {
          console.error(
            `❌ MAX RETRIES: Trace ${traceId} exceeded max retry attempts`
          );
          guaranteedAttemptCompleted.current.set(traceId + "_final", true);
          inProgressTraceIds.current.delete(traceId);
          failedTraceIds.current.add(traceId);
          pollingAttempts.current.delete(traceId);
          pollingStartTimes.current.delete(traceId);
          guaranteedAttemptCompleted.current.delete(traceId);
          activeTracePolling.current.delete(traceId);
          pollingPromises.current.delete(traceId);
          circuitBreaker.current.failures++;
          circuitBreaker.current.lastFailureTime = Date.now();
          if (
            circuitBreaker.current.failures >=
            POLLING_SAFEGUARDS.CIRCUIT_BREAKER_THRESHOLD
          ) {
            circuitBreaker.current.isOpen = true;
            console.error("⚡ Circuit breaker opened due to too many failures");
          }
          return;
        }

        const traceIdUrl = baseUrl
          ? `${baseUrl.replace(/\/+$/, "")}/v1/trace_id/${traceId}`
          : ENDPOINTS.TRACE_ID(traceId);

        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 30000);

          console.log(
            `🔍 POLLING API CALL: Trace ${traceId} - attempt ${attemptCount}, retry ${
              retryCount + 1
            } - CALLING API NOW`
          );

          const response = await fetch(traceIdUrl, {
            method: "GET",
            headers: {
              Authorization: `Bearer ${
                apiKey?.trim()
                  ? apiKey.trim()
                  : "20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm"
              }`,
            },
            signal: controller.signal,
          });

          clearTimeout(timeoutId);
          guaranteedAttemptCompleted.current.set(traceId, true);
          console.log(
            `✅ API CALL COMPLETED: Trace ${traceId} - Response received`
          );

          if (response.status === 403) {
            console.error(`🚨 FORBIDDEN: Trace ID ${traceId} access denied`);
            guaranteedAttemptCompleted.current.set(traceId + "_final", true);
            inProgressTraceIds.current.delete(traceId);
            failedTraceIds.current.add(traceId);
            pollingAttempts.current.delete(traceId);
            pollingStartTimes.current.delete(traceId);
            guaranteedAttemptCompleted.current.delete(traceId);
            activeTracePolling.current.delete(traceId);
            pollingPromises.current.delete(traceId);
            toast.error(`Access denied for trace ${traceId}`);
            return;
          }

          if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
          }

          const data = await response.json();

          if (!data || typeof data !== "object") {
            throw new Error("Invalid response data format");
          }

          if (circuitBreaker.current.failures > 0) {
            circuitBreaker.current.failures = Math.max(
              0,
              circuitBreaker.current.failures - 1
            );
          }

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

          const finalStates = ["fulfilled", "failed"];
          const currentStatus = data.status ? data.status.toLowerCase() : "";

          console.log(`📊 TRACE STATUS: ${traceId} = ${currentStatus}`);

          if (finalStates.includes(currentStatus)) {
            console.log(
              `✅ COMPLETED: Trace ${traceId} reached final state: ${currentStatus}`
            );
            guaranteedAttemptCompleted.current.set(traceId + "_final", true);
            inProgressTraceIds.current.delete(traceId);
            pollingAttempts.current.delete(traceId);
            pollingStartTimes.current.delete(traceId);
            guaranteedAttemptCompleted.current.delete(traceId);
            activeTracePolling.current.delete(traceId);
            pollingPromises.current.delete(traceId);

            if (currentStatus === "failed") {
              failedTraceIds.current.add(traceId);
              console.log(
                `❌ Trace ${traceId} failed with status: ${currentStatus}`
              );
            } else {
              console.log(`✅ Trace ${traceId} completed successfully`);
            }

            setTraceIds((prev) => prev.filter((id) => id !== traceId));
            return;
          }

          if (currentStatus === "in_progress" || !currentStatus) {
            console.log(
              `🔄 PROGRESS: Trace ${traceId} status: ${
                currentStatus || "unknown"
              } - WILL CONTINUE POLLING`
            );
            const jitter = Math.random() * 5000;
            const waitTime = POLLING_SAFEGUARDS.POLLING_INTERVAL + jitter;
            await new Promise((resolve) => setTimeout(resolve, waitTime));
            await pollTraceId(0);
          } else {
            console.warn(
              `⚠️ UNKNOWN STATUS: Trace ${traceId} has unknown status: ${currentStatus}`
            );
            if (attemptCount > 5) {
              console.error(
                `❌ UNKNOWN STATUS TIMEOUT: Trace ${traceId} stuck in unknown status`
              );
              guaranteedAttemptCompleted.current.set(traceId + "_final", true);
              inProgressTraceIds.current.delete(traceId);
              failedTraceIds.current.add(traceId);
              pollingAttempts.current.delete(traceId);
              pollingStartTimes.current.delete(traceId);
              guaranteedAttemptCompleted.current.delete(traceId);
              activeTracePolling.current.delete(traceId);
              pollingPromises.current.delete(traceId);
              setTraceIds((prev) => prev.filter((id) => id !== traceId));
              return;
            }
            await new Promise((resolve) =>
              setTimeout(resolve, POLLING_SAFEGUARDS.POLLING_INTERVAL)
            );
            await pollTraceId(0);
          }
        } catch (error) {
          console.error(
            `❌ ERROR: Trace ${traceId} polling error (attempt ${
              retryCount + 1
            }):`,
            error
          );
          if (error.name === "AbortError") {
            console.error(`⏰ TIMEOUT: Request timeout for trace ${traceId}`);
          }
          circuitBreaker.current.failures++;
          circuitBreaker.current.lastFailureTime = Date.now();
          const delay = Math.min(
            POLLING_SAFEGUARDS.POLLING_INTERVAL * Math.pow(2, retryCount) +
              Math.random() * 1000,
            60000
          );
          console.log(
            `⏳ RETRY: Trace ${traceId} retrying in ${Math.round(delay)}ms`
          );
          await new Promise((resolve) => setTimeout(resolve, delay));
          await pollTraceId(retryCount + 1);
        }
      };

      await pollTraceId();
    };

    const pollingPromise = checkSingleTraceId(traceId);
    pollingPromises.current.set(traceId, pollingPromise);

    try {
      await pollingPromise;
    } catch (error) {
      console.error(`❌ CONTINUOUS POLLING FAILED: Trace ${traceId}:`, error);
    } finally {
      activeTracePolling.current.delete(traceId);
      pollingPromises.current.delete(traceId);
    }
  };

  const [showModal, setShowModal] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleSubmit = useCallback(async () => {
    currentExecutionId.current += 1;
    const thisExecutionId = currentExecutionId.current;

    console.log(`🚀 NEW EXECUTION: Starting execution ${thisExecutionId}`);

    executionTraceIds.current.clear();
    executionTraceIds.current.set(thisExecutionId, []);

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

    if (loading) {
      toast.warning("Processing is already in progress. Please wait.", {
        className: "bg-yellow-100 text-yellow-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "⏳",
      });
      return;
    }

    // Validate metadata JSON before continuing
    const metadataItems = items.filter(
      (item) => item.Alias === "metadata" || item.column === "metadata"
    );
    for (const item of metadataItems) {
      if (item.prompt && item.prompt.trim()) {
        try {
          JSON.parse(item.prompt.trim());
        } catch (err) {
          toast.error("Invalid JSON in metadata prompt. Please correct it.", {
            className: "bg-red-100 text-red-600",
            position: "top-right",
            autoClose: 4000,
            theme: "colored",
            icon: "🚨",
          });
          return;
        }
      }
    }

    try {
      setLoading(true);
      setCompareTabLoading(true);

      failedTraceIds.current.clear();
      circuitBreaker.current.failures = 0;
      circuitBreaker.current.isOpen = false;

      const batches = createBatches(uploadedFiles, BATCH_CONFIG.BATCH_SIZE);

      if (uploadedFiles.length === 1) {
        console.log(
          `🔍 SINGLE FILE: Processing single file ${uploadedFiles[0].name} (execution ${thisExecutionId})`
        );
      }

      console.log(
        `🚀 CORRECT FLOW: Starting ${batches.length} batches of up to ${BATCH_CONFIG.BATCH_SIZE} files each (execution ${thisExecutionId})`
      );

      for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
        const batch = batches[batchIndex];
        const batchNumber = batchIndex + 1;

        console.log(
          `📦 BATCH ${batchNumber}/${batches.length}: Processing ${batch.length} files (execution ${thisExecutionId})`
        );

        const limit = pLimit(5);
        const batchTraceIds = [];

        const batchPromises = batch.map((file) =>
          limit(async () => {
            if (thisExecutionId !== currentExecutionId.current) {
              console.log(
                `🔄 SKIP: File ${file.name} from old execution ${thisExecutionId}`
              );
              return;
            }

            if (!(file instanceof File)) {
              console.error("The file object is not a valid File instance");
              return;
            }

            // Separate system prompt metadata
            const systemPromptMetadata = {
              ...(systemPrompt.trim() && {
                system_prompt: systemPrompt.trim(),
              }),
              ...(enableConfidenceScore && { enable_confidence_score: true }),
            };

            // Build queries array maintaining the original order from items
            const queriesArray = [];

            // Add system prompt metadata at the beginning if exists
            if (Object.keys(systemPromptMetadata).length > 0) {
              queriesArray.push({
                Text: JSON.stringify(systemPromptMetadata),
                Alias: "metadata",
              });
            }

            // Process items in their original order
            items.forEach((item) => {
              // If it's a metadata item
              if (item.Alias === "metadata" || item.column === "metadata") {
                queriesArray.push({
                  Text: item.prompt,
                  Alias: item.column,
                });
              }
              // If it's a table prompt
              else if (item.isTablePrompt) {
                queriesArray.push({
                  Table: {
                    query: {
                      Text: item.prompt,
                      Alias: item.column,
                      Key: item.name,
                      IsRequired: item.isMandatory === true,
                      Type: item.dataType || "string",
                      ...(enableConfidenceScore &&
                      item?.confidenceThreshold !== null &&
                      item?.confidenceThreshold !== undefined &&
                      item.confidenceThreshold !== ""
                        ? {
                            Confidence_Threshold:
                              typeof item.confidenceThreshold === "string"
                                ? parseFloat(item.confidenceThreshold)
                                : item.confidenceThreshold,
                          }
                        : {}),
                    },
                    queries: item.children.map((child) => ({
                      Text: child.prompt,
                      Alias: child.column,
                      Key: child.name,
                      IsRequired: child.isMandatory === true,
                      Type: child.dataType || "string",
                      ...(enableConfidenceScore &&
                      child?.confidenceThreshold !== null &&
                      child?.confidenceThreshold !== undefined &&
                      child.confidenceThreshold !== ""
                        ? {
                            Confidence_Threshold:
                              typeof child.confidenceThreshold === "string"
                                ? parseFloat(child.confidenceThreshold)
                                : child.confidenceThreshold,
                          }
                        : {}),
                    })),
                  },
                });
              }
              // Regular query item
              else {
                queriesArray.push({
                  Text: item.prompt,
                  Alias: item.column,
                  Key: item.name,
                  IsRequired: item.isMandatory === true,
                  Type: item.dataType || "string",
                  ...(enableConfidenceScore &&
                  item?.confidenceThreshold !== null &&
                  item?.confidenceThreshold !== undefined &&
                  item.confidenceThreshold !== ""
                    ? {
                        Confidence_Threshold:
                          typeof item.confidenceThreshold === "string"
                            ? parseFloat(item.confidenceThreshold)
                            : item.confidenceThreshold,
                      }
                    : {}),
                });
              }
            });

            const payload = {
              Queries: queriesArray,
            };

            const formData = new FormData();
            formData.append("files", file);
            formData.append("query", JSON.stringify(payload));
            formData.append("tags", JSON.stringify(["playground", "qna"]));
            formData.append("service_type", selectedService);

            // Append enable_confidence_score as top-level form field
            formData.append(
              "enable_confidence_score",
              enableConfidenceScore ? "True" : "False"
            );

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

            // Generate cURL command for the popup
            const generateCurlCommand = (apiUrl, formData, file) => {
              const authToken = apiKey?.trim()
                ? apiKey.trim()
                : "20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm";

              // Convert payload to JSON string and escape quotes for shell
              const queryJson = JSON.stringify(payload).replace(/"/g, '\\"');

              // Convert tags array to JSON string and escape quotes
              const tagsJson = JSON.stringify(["playground", "qna"]).replace(
                /"/g,
                '\\"'
              );

              let curlCommand = `curl -X POST "${apiUrl}" \\
              -H "Authorization: Bearer ${authToken}" \\
              -F "files=@/path/to/${file.name}" \\
              -F "query=${queryJson}" \\
              -F "tags=${tagsJson}" \\
              -F "service_type=${selectedService}" \\
              -F "enable_confidence_score=${
                enableConfidenceScore ? "True" : "False"
              }"`;

              // Add secondary files if any
              if (secondaryFiles && secondaryFiles.length > 0) {
                secondaryFiles.forEach((secondaryFile) => {
                  if (secondaryFile instanceof File) {
                    curlCommand += ` \\\n  -F "example_files=@/path/to/${secondaryFile.name}"`;
                  }
                });
              }

              return curlCommand;
            };

            try {
              console.log(
                `🔄 Batch ${batchNumber}: Processing file: ${file.name} (execution ${thisExecutionId})`
              );

              // Generate and store the cURL command for the first file in the first batch
              if (batchNumber === 1 && batch.indexOf(file) === 0) {
                const generatedCurl = generateCurlCommand(
                  apiUrl,
                  formData,
                  file
                );
                setGeneratedCurlCommand(generatedCurl);
              }

              // const response = await axios.post(apiUrl, formData, {
              //   headers: {
              //     Authorization: `Bearer ${authToken}`,
              //     "Content-Type": "multipart/form-data",
              //     "Access-Control-Allow-Origin": "*",
              //   },
              // });

              const response = await axios.post(apiUrl, formData, {
                headers: {
                  Authorization: `Bearer ${
                    apiKey?.trim()
                      ? apiKey.trim()
                      : "20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm"
                  }`,
                  "Content-Type": "multipart/form-data",
                  "Access-Control-Allow-Origin": "*",
                },
              });

              const result = response.data;
              if (result && result.trace_id) {
                batchTraceIds.push(result.trace_id);

                const currentExecTraceIds =
                  executionTraceIds.current.get(thisExecutionId) || [];
                currentExecTraceIds.push(result.trace_id);
                executionTraceIds.current.set(
                  thisExecutionId,
                  currentExecTraceIds
                );

                console.log(
                  `✅ Batch ${batchNumber}: File ${file.name} processed successfully. Trace ID: ${result.trace_id} (execution ${thisExecutionId})`
                );
              }
            } catch (error) {
              console.log(
                "Batch error",
                error.response?.data?.error || error.message
              );
              toast.error(
                `${error.response?.data?.error || "Request failed."}`,
                {
                  className: "bg-red-100 text-red-600",
                  position: "top-right",
                  autoClose: 3000,
                  theme: "colored",
                  icon: "🚨",
                }
              );
            }
          })
        );

        await Promise.allSettled(batchPromises);

        console.log(
          `✅ BATCH ${batchNumber} FILES PROCESSED: ${batchTraceIds.length} trace IDs generated (execution ${thisExecutionId})`
        );

        if (batchTraceIds.length > 0) {
          setTraceIds((prevTraceIds) => {
            const newTraceIds = batchTraceIds.filter(
              (id) => !prevTraceIds.includes(id)
            );
            if (newTraceIds.length > 0) {
              console.log(
                `📝 BATCH ${batchNumber}: Adding ${newTraceIds.length} trace IDs to state (execution ${thisExecutionId})`
              );
              console.log(`📝 TRACE IDs ADDED: ${newTraceIds.join(", ")}`);
              return [...prevTraceIds, ...newTraceIds];
            }
            return prevTraceIds;
          });

          console.log(
            `🔍 BATCH ${batchNumber}: Making first calls for ${batchTraceIds.length} trace IDs (execution ${thisExecutionId})`
          );
          const firstCallPromises = batchTraceIds.map((traceId) => {
            console.log(`🔍 FIRST CALL STARTING: ${traceId}`);
            return makeFirstCall(traceId, thisExecutionId);
          });
          await Promise.allSettled(firstCallPromises);
          console.log(
            `✅ BATCH ${batchNumber}: First calls completed for ${batchTraceIds.length} trace IDs (execution ${thisExecutionId})`
          );

          console.log(
            `🚀 BATCH ${batchNumber}: Starting continuous polling for ${batchTraceIds.length} trace IDs (execution ${thisExecutionId})`
          );

          const allPollingPromises = batchTraceIds.map((traceId) => {
            console.log(`🚀 POLLING STARTING: ${traceId}`);
            return startContinuousPolling(traceId, thisExecutionId);
          });

          Promise.allSettled(allPollingPromises).then(() => {
            console.log(
              `✅ BATCH ${batchNumber}: All ${batchTraceIds.length} trace IDs polling started`
            );
          });

          console.log(
            `🎉 BATCH ${batchNumber} COMPLETE: All ${batchTraceIds.length} trace IDs processed and polling started (execution ${thisExecutionId})`
          );
        }

        if (batchIndex < batches.length - 1) {
          const delay =
            uploadedFiles.length === 1
              ? BATCH_CONFIG.MIN_BATCH_DELAY
              : BATCH_CONFIG.BATCH_DELAY;
          console.log(
            `⏳ BATCH DELAY: Waiting ${delay}ms before next batch... (execution ${thisExecutionId})`
          );
          await new Promise((resolve) => setTimeout(resolve, delay));
        }
      }

      console.log(
        `🎉 ALL BATCHES COMPLETE: All ${batches.length} batches processed with per-batch polling (execution ${thisExecutionId})`
      );
    } catch (error) {
      console.error("🚨 Unexpected error during batch processing:", error);
      toast.error("An unexpected error occurred. Please try again.", {
        className: "bg-red-100 text-red-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "🚨",
      });
    } finally {
      setLoading(false);
      setCompareTabLoading(false);
    }
  }, [
    items,
    uploadedFiles,
    loading,
    systemPrompt,
    apiKey,
    baseUrl,
    selectedService,
    secondaryFiles,
    setTraceIds,
    enableConfidenceScore,
  ]);

  const handleGenerateQuerySchema = () => {
    if (!generatedCurlCommand) {
      toast.info("Please execute first to generate the cURL command", {
        className: "bg-blue-100 text-blue-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "ℹ️",
      });
      return;
    }
    setShowModal(true);
  };

  //parsing sql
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
          id: generateUUID(),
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
          id: generateUUID(),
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
          id: generateUUID(),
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
          id: generateUUID(),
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
          id: generateUUID(),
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
              id: generateUUID(),
            },
            {
              prompt: formatPrompt("What is 'item_amount'?"),
              column: "item_amount",
              name: "item_amount",
              showIcon: false,
              promptOrder: 8,
              dataType: "string",
              isMandatory: true,
              id: generateUUID(),
            },
            {
              prompt: formatPrompt("What is 'unit_price' of each item?"),
              column: "unit_price",
              name: "unit_price",
              showIcon: false,
              promptOrder: 9,
              dataType: "string",
              isMandatory: true,
              id: generateUUID(),
            },
          ],
          isTablePrompt: true,
          promptOrder: 6,
          dataType: "array",
          isMandatory: true,
          id: generateUUID(),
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

    // Check if it's a JSON object (starts with { and contains quotes)
    if (result.startsWith("{") && result.includes('"')) {
      const cleaned = result.replace(/\\"/g, '"').replace(/^'|'$/g, "");
      try {
        const parsed = JSON.parse(cleaned);
        return JSON.stringify(parsed);
      } catch (e) {
        // If JSON parsing fails, return the cleaned string
        return cleaned;
      }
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

  const parseSQLFile = (fileContent) => {
    try {
      console.log("Starting to parse SQL file...");
      console.log("File content length:", fileContent.length);

      // Improved SQL splitting that handles multiline statements and JSON content
      const queries = [];
      const lines = fileContent.split("\n");
      let currentQuery = "";
      let inString = false;
      let stringChar = null;

      for (const line of lines) {
        const trimmedLine = line.trim();

        // Check for string boundaries
        for (let i = 0; i < line.length; i++) {
          const char = line[i];
          const prevChar = i > 0 ? line[i - 1] : "";

          if ((char === "'" || char === '"') && prevChar !== "\\") {
            if (!inString) {
              inString = true;
              stringChar = char;
            } else if (char === stringChar) {
              inString = false;
              stringChar = null;
            }
          }
        }

        currentQuery += line + "\n";

        // Only split on semicolon if we're not inside a string
        if (trimmedLine.endsWith(";") && !inString) {
          const query = currentQuery.trim();
          if (query.toLowerCase().startsWith("insert")) {
            queries.push(query);
          }
          currentQuery = "";
        }
      }

      // Handle any remaining query without semicolon
      if (
        currentQuery.trim() &&
        currentQuery.toLowerCase().includes("insert")
      ) {
        queries.push(currentQuery.trim());
      }

      console.log("Found queries:", queries.length);

      const parsedItems = [];

      for (const query of queries) {
        console.log("Processing query:", query.substring(0, 100) + "...");

        const valuesMatch = query.match(/VALUES\s*\(\s*(.*?)\s*\)\s*;?\s*$/is);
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
          const parentId = generateUUID();

          // Create children array with proper structure and IDs
          const children = columnParts.slice(1).map((col, idx) => {
            const childIndex = idx + 1;
            return {
              id: generateUUID(),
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
            id: generateUUID(),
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

  // Helper function to format items based on service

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
          id: generateUUID(),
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
          id: generateUUID(),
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
          id: generateUUID(),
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
          id: generateUUID(),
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
          id: generateUUID(),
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
              id: generateUUID(),
            },
            {
              prompt: formatPrompt("What is 'item_amount'?"),
              column: "item_amount",
              name: "item_amount",
              showIcon: false,
              promptOrder: 8,
              dataType: "string",
              isMandatory: true,
              id: generateUUID(),
            },
            {
              prompt: formatPrompt("What is 'unit_price' of each item?"),
              column: "unit_price",
              name: "unit_price",
              showIcon: false,
              promptOrder: 9,
              dataType: "string",
              isMandatory: true,
              id: generateUUID(),
            },
          ],
          isTablePrompt: true,
          promptOrder: 6,
          dataType: "array",
          isMandatory: true,
          id: generateUUID(),
        },
      ];

      setItems(defaultItems);
      setIsInitialized(true);
    }
    // eslint-disable-next-line
  }, []);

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

    // { id: "aws;textract", name: "AWS;TEXTRACT" },
  ];

  const openParserPopup = () => {
    setparserIdModal(true);
  };

  // handleCreateParsers
  // -------------------------------------------------------------

  // const handleCreateParsers = async (itemState) => {
  //   if (!parserId || !parserId.trim()) {
  //     toast.error(
  //       "Parser ID is missing. Please create/select a parser first.",
  //       {
  //         className: "bg-red-100 text-red-600",
  //         position: "top-right",
  //         autoClose: 3000,
  //         theme: "colored",
  //         icon: "🚨",
  //       }
  //     );
  //     return;
  //   }

  //   if (!itemState || itemState.length === 0) {
  //     toast.error("No prompts available. Please add at least one prompt.", {
  //       className: "bg-red-100 text-red-600",
  //       position: "top-right",
  //       autoClose: 3000,
  //       theme: "colored",
  //       icon: "🚨",
  //     });
  //     return;
  //   }

  //   const mergedItems = itemState.map((item) => {
  //     if (
  //       item.column === "metadata" &&
  //       item.prompt &&
  //       item.prompt.trim().startsWith("{") &&
  //       systemPrompt &&
  //       systemPrompt.trim()
  //     ) {
  //       try {
  //         const metadataJson = JSON.parse(item.prompt);
  //         const prompts = systemPrompt
  //           .replace(/\|/g, "\n")
  //           .split("\n")
  //           .map((prompt) => prompt.trim())
  //           .filter((prompt) => prompt);

  //         metadataJson.system_prompt = prompts.join(" | ");

  //         return {
  //           ...item,
  //           prompt: JSON.stringify(metadataJson),
  //         };
  //       } catch (e) {
  //         return item;
  //       }
  //     }
  //     return item;
  //   });

  //   const payload = {
  //     prompts: mergedItems.map((item) => {
  //       if (item.isTablePrompt) {
  //         const combinedPrompt = [
  //           item.prompt,
  //           ...item.children.map((c) => c.prompt),
  //         ].join(" | ");

  //         const combinedDbColumn = [
  //           item.column,
  //           ...item.children.map((c) => c.column),
  //         ].join(", ");

  //         const valueTypeList = [
  //           item.dataType || "text",
  //           ...item.children.map((c) => c.dataType || "text"),
  //         ].join(", ");

  //         const mandatoryList = [
  //           item.isMandatory ? "true" : "false",
  //           ...item.children.map((c) => (c.isMandatory ? "true" : "false")),
  //         ].join(", ");

  //         const nameList = [
  //           item.name,
  //           ...item.children.map((c) => c.name),
  //         ].join(", ");

  //         return {
  //           prompt: combinedPrompt,
  //           db_column: combinedDbColumn,
  //           column_type: "table",
  //           parser_id: parserId,
  //           value_type: valueTypeList,
  //           mandatory_value: mandatoryList,
  //           name: nameList, // ✅ Add combined name for table prompt
  //           prompt_order: item.promptOrder,
  //         };
  //       }

  //       return {
  //         prompt: item.prompt,
  //         db_column: item.column,
  //         column_type: "common",
  //         parser_id: parserId,
  //         value_type: item.dataType || "text",
  //         mandatory_value: item.isMandatory ? "true" : "false",
  //         name: item.name, // ✅ Add name for non-table prompt
  //         prompt_order: item.promptOrder,
  //       };
  //     }),
  //   };

  //   console.log("Item payload:", payload);

  //   try {
  //     setIsSubmitting(true);

  //     const response = await fetch(
  //       `${
  //         window._env_?.REACT_APP_API_PARSER_AUTOMATION_ENDPOINT ||
  //         process.env.REACT_APP_API_PARSER_AUTOMATION_ENDPOINT
  //       }/insert-prompts`,
  //       {
  //         method: "POST",
  //         headers: { "Content-Type": "application/json" },
  //         body: JSON.stringify(payload),
  //       }
  //     );

  //     if (!response.ok) {
  //       throw new Error("Failed to insert prompts");
  //     }

  //     const responseData = await response.json();
  //     console.log("Prompts inserted successfully:", responseData);

  //     toast.success("Prompts inserted successfully!", {
  //       className: "bg-green-100 text-green-600",
  //       position: "top-right",
  //       autoClose: 3000,
  //       theme: "colored",
  //       icon: "✅",
  //     });

  //     setItemState([]);
  //     setparserIdModal(false);
  //   } catch (err) {
  //     console.error("Error inserting prompts:", err);

  //     toast.error(`${err}`, {
  //       className: "bg-red-100 text-red-600",
  //       position: "top-right",
  //       autoClose: 3000,
  //       theme: "colored",
  //       icon: "🚨",
  //     });
  //   } finally {
  //     setIsSubmitting(false);
  //   }
  // };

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
        item.prompt.trim().startsWith("{")
      ) {
        try {
          const metadataJson = JSON.parse(item.prompt);

          if (systemPrompt?.trim()) {
            const prompts = systemPrompt
              .replace(/\|/g, "\n")
              .split("\n")
              .map((p) => p.trim())
              .filter(Boolean);

            metadataJson.system_prompt = prompts.join("\n");
          } else if (
            metadataJson.system_prompt &&
            metadataJson.system_prompt.includes(" | ")
          ) {
            metadataJson.system_prompt = metadataJson.system_prompt.replace(
              / \| /g,
              "\n"
            );
          }

          // ✅ Escape newlines as `\\n` so DB will have correct JSON
          metadataJson.system_prompt = metadataJson.system_prompt.replace(
            /\n/g,
            "\\n"
          );

          const finalJson = JSON.stringify(metadataJson); // JSON.stringify will output as \\n in the string
          return { ...item, prompt: finalJson };
        } catch (err) {
          console.error("Error parsing metadata JSON:", err);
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
            name: nameList,
            prompt_order: item.promptOrder,
            ...(enableConfidenceScore &&
            item?.confidenceThreshold !== null &&
            item?.confidenceThreshold !== undefined
              ? { confidence_score: String(item.confidenceThreshold) }
              : {}),
          };
        }

        return {
          prompt: item.prompt,
          db_column: item.column,
          column_type: "common",
          parser_id: parserId,
          value_type: item.dataType || "text",
          mandatory_value: item.isMandatory ? "true" : "false",
          name: item.name,
          prompt_order: item.promptOrder,
          ...(enableConfidenceScore &&
          item?.confidenceThreshold !== null &&
          item?.confidenceThreshold !== undefined
            ? { confidence_score: String(item.confidenceThreshold) }
            : {}),
        };
      }),
    };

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
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.message || `HTTP error! status: ${response.status}`
        );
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
      toast.error(`Failed to insert prompts: ${err.message}`, {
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
                  placeholder={`Dates should be parsed in MM/DD/YYYY format\nWhen numbers are in parentheses (e.g., (100)), they should be considered negative values`}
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
                  {/* Enable confidence score toggle */}
                  <div className="w-full flex justify-center py-2">
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        className="form-checkbox h-4 w-4 text-blue-600"
                        checked={enableConfidenceScore}
                        onChange={(e) =>
                          setEnableConfidenceScore(e.target.checked)
                        }
                      />
                      <span className="text-sm md:text-base">
                        Enable Confidence Score
                      </span>
                    </label>
                  </div>
                  <table
                    className="w-full border border-collapse table-auto"
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                  >
                    <thead>
                      <tr className="bg-gray-200">
                        <th className="w-10 hidden md:table-cell"></th>
                        <th className="p-2 md:p-4 w-32">Name</th>
                        <th className="p-2 md:p-4 w-96">Prompt</th>
                        <th className="p-2 md:p-4 w-32">DB Column</th>
                        <th className="p-2 md:p-4 w-28">Data Type</th>
                        <th className="p-2 md:p-4 w-20">Mandatory</th>
                        <th className="p-2 md:p-4 w-36">
                          Confidence Threshold
                        </th>
                        <th className="p-2 md:p-4 w-24">Prompt Order</th>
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
                                    className="border border-gray-300 p-2 w-32 rounded text-sm md:text-base"
                                    value={item.name}
                                    onChange={(e) =>
                                      handleInputChange(
                                        index,
                                        "name",
                                        e.target.value
                                      )
                                    }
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
                                      className="border border-gray-300 p-2 w-full min-w-80 rounded text-sm md:text-base flex-1"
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
                                    className="border border-gray-300 p-2 w-32 rounded text-sm md:text-base"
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
                                  <div className="flex items-center justify-center">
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
                                  </div>
                                </td>

                                {!item.isTablePrompt && (
                                  <td className="px-2 md:px-4 py-2 md:py-3 align-top">
                                    <input
                                      type="text"
                                      value={
                                        item.confidenceThreshold === null ||
                                        item.confidenceThreshold === undefined
                                          ? ""
                                          : item.confidenceThreshold
                                      }
                                      onChange={(e) => {
                                        const inputValue = e.target.value;

                                        // Allow empty input
                                        if (inputValue === "") {
                                          handleInputChange(
                                            index,
                                            "confidenceThreshold",
                                            ""
                                          );
                                          return;
                                        }

                                        // Allow partial inputs: digits, optional decimal, more digits
                                        // Matches: 0, 0., 0.1, 0.15, 1, 1., 1.0, .1, .5
                                        if (
                                          /^(\d*\.?\d*|\.\d*)$/.test(
                                            inputValue
                                          ) &&
                                          inputValue !== "."
                                        ) {
                                          handleInputChange(
                                            index,
                                            "confidenceThreshold",
                                            inputValue
                                          );
                                        }
                                      }}
                                      onBlur={(e) => {
                                        const inputValue =
                                          e.target.value.trim();

                                        if (inputValue === "") {
                                          return; // Allow empty
                                        }

                                        const value = parseFloat(inputValue);

                                        // Validate on blur
                                        if (
                                          !isNaN(value) &&
                                          (value < 0.1 || value > 1.0)
                                        ) {
                                          toast.error(
                                            "Confidence Threshold must be between 0.1 and 1.0",
                                            {
                                              className:
                                                "bg-red-100 text-red-600",
                                              position: "top-right",
                                              autoClose: 2000,
                                              theme: "colored",
                                              icon: "⚠️",
                                            }
                                          );
                                          handleInputChange(
                                            index,
                                            "confidenceThreshold",
                                            ""
                                          );
                                        }
                                      }}
                                      className="border border-gray-300 p-2 w-28 rounded text-sm md:text-base"
                                      placeholder="0.1-1.0"
                                    />
                                  </td>
                                )}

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
                                  <td colSpan="8" className="p-0">
                                    <div
                                      ref={provided.innerRef}
                                      {...provided.droppableProps}
                                      className="bg-gray-50 px-2 py-3"
                                    >
                                      <table className="w-full">
                                        <tbody>
                                          {item.children.map(
                                            (child, childIndex) => (
                                              <Draggable
                                                key={child.id}
                                                draggableId={child.id}
                                                index={childIndex}
                                              >
                                                {(provided) => (
                                                  <tr
                                                    ref={provided.innerRef}
                                                    {...provided.draggableProps}
                                                    className="border-b border-gray-200 last:border-b-0"
                                                  >
                                                    {/* Drag Handle Column */}
                                                    <td
                                                      {...provided.dragHandleProps}
                                                      className="w-10 px-2 py-2 cursor-move text-gray-400 text-center hidden md:table-cell"
                                                    >
                                                      <RiDragMove2Line />
                                                    </td>

                                                    {/* Child Name Column */}
                                                    <td className="w-32 p-2">
                                                      <textarea
                                                        type="text"
                                                        value={child.name}
                                                        onChange={(e) =>
                                                          handleInputChange(
                                                            index,
                                                            "name",
                                                            e.target.value,
                                                            true,
                                                            child.id
                                                          )
                                                        }
                                                        className="border border-gray-300 p-2 w-full rounded text-sm"
                                                        placeholder="Child Name"
                                                      />
                                                    </td>

                                                    {/* Child Prompt Column */}
                                                    <td className="w-96 p-2">
                                                      <div className="flex items-start gap-2">
                                                        <button
                                                          onClick={() =>
                                                            handleDeleteItem(
                                                              index,
                                                              true,
                                                              child.id
                                                            )
                                                          }
                                                          className="bg-red-500 text-white rounded-full p-1 flex-shrink-0 mt-1"
                                                        >
                                                          <FaMinusCircle
                                                            size={14}
                                                          />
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
                                                          className="border border-gray-300 p-2 flex-1 rounded text-sm"
                                                          placeholder="Child Prompt"
                                                        />
                                                      </div>
                                                    </td>

                                                    {/* Child Column Column */}
                                                    <td className="w-32 p-2">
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
                                                        className="border border-gray-300 p-2 w-full rounded text-sm"
                                                        placeholder="Child Column"
                                                      />
                                                    </td>

                                                    {/* Child Data Type Column */}
                                                    <td className="w-28 p-2">
                                                      <DataTypeSelect
                                                        value={
                                                          child.dataType ?? ""
                                                        }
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
                                                    </td>

                                                    {/* Child Mandatory Column */}
                                                    <td className="w-20 p-2 text-center">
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
                                                    </td>

                                                    {/* Child Confidence Threshold Column */}
                                                    <td className="w-36 p-2">
                                                      <input
                                                        type="number"
                                                        step="0.1"
                                                        min="0.1"
                                                        max="1"
                                                        value={
                                                          child.confidenceThreshold ===
                                                            null ||
                                                          child.confidenceThreshold ===
                                                            undefined
                                                            ? ""
                                                            : child.confidenceThreshold
                                                        }
                                                        onChange={(e) => {
                                                          const inputValue =
                                                            e.target.value;

                                                          // Allow empty or partial input while typing
                                                          if (
                                                            inputValue === ""
                                                          ) {
                                                            handleInputChange(
                                                              index,
                                                              "confidenceThreshold",
                                                              null,
                                                              true,
                                                              child.id
                                                            );
                                                            return;
                                                          }

                                                          // Allow partial inputs like "0", "0.", "1", "1."
                                                          if (
                                                            /^[0-1]\.?[0-9]*$/.test(
                                                              inputValue
                                                            )
                                                          ) {
                                                            const value =
                                                              parseFloat(
                                                                inputValue
                                                              );
                                                            handleInputChange(
                                                              index,
                                                              "confidenceThreshold",
                                                              isNaN(value)
                                                                ? inputValue
                                                                : value,
                                                              true,
                                                              child.id
                                                            );
                                                          }
                                                        }}
                                                        onBlur={(e) => {
                                                          const value =
                                                            parseFloat(
                                                              e.target.value
                                                            );
                                                          if (
                                                            e.target.value !==
                                                              "" &&
                                                            (isNaN(value) ||
                                                              value < 0.1 ||
                                                              value > 1.0)
                                                          ) {
                                                            toast.error(
                                                              "Confidence Threshold must be between 0.1 and 1.0",
                                                              {
                                                                className:
                                                                  "bg-red-100 text-red-600",
                                                                position:
                                                                  "top-right",
                                                                autoClose: 2000,
                                                                theme:
                                                                  "colored",
                                                                icon: "⚠️",
                                                              }
                                                            );
                                                            handleInputChange(
                                                              index,
                                                              "confidenceThreshold",
                                                              null,
                                                              true,
                                                              child.id
                                                            );
                                                          }
                                                        }}
                                                        className="border border-gray-300 p-2 w-full rounded text-sm"
                                                        placeholder="0.1-1.0"
                                                      />
                                                    </td>

                                                    {/* Child Prompt Order Column */}
                                                    <td className="w-24 p-2">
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
                                                            parseInt(
                                                              e.target.value
                                                            ),
                                                            true,
                                                            child.id
                                                          )
                                                        }
                                                        className="border border-gray-300 p-2 w-full rounded text-sm"
                                                        min={
                                                          item.promptOrder +
                                                          childIndex +
                                                          1
                                                        }
                                                      />
                                                    </td>
                                                  </tr>
                                                )}
                                              </Draggable>
                                            )
                                          )}
                                        </tbody>
                                      </table>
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

            {showModal && (
              <SchemaCurlPopup
                showModal={showModal}
                setShowModal={setShowModal}
                copied={copied}
                setCopied={setCopied}
                curlCommand={generatedCurlCommand}
                curl={generatedCurlCommand}
              />
            )}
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
                  className={`px-4 py-2 font-medium rounded-lg text-sm text-white ${
                    loading || isDownloadExcelDisabled
                      ? "bg-emerald-400 cursor-not-allowed"
                      : "bg-emerald-600 hover:bg-emerald-500"
                  }`}
                >
                  Download Excel
                </button>

                {/*Generate Schema */}
                <button
                  disabled={loading}
                  onClick={handleGenerateQuerySchema}
                  className={`px-4 py-2 font-medium rounded-lg text-sm text-white transition-all duration-200 shadow-sm hover:shadow-md ${
                    loading
                      ? "bg-purple-400 cursor-not-allowed"
                      : "bg-purple-500 hover:bg-purple-700"
                  }`}
                >
                  Generate Schema
                </button>

                {/* Create Prompts */}
                <button
                  onClick={openParserPopup}
                  className="min-w-[130px] px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-all duration-200 shadow-sm hover:shadow-md"
                >
                  Create Prompts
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
                  className={`min-w-[120px] px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 shadow-sm ${
                    loading
                      ? "bg-indigo-400 text-white cursor-not-allowed"
                      : "bg-indigo-600 hover:bg-indigo-700 text-white hover:shadow-md"
                  }`}
                >
                  {loading ? "Executing..." : "Execute"}
                </button>

                {/* Clear */}
                <button
                  onClick={handleClear}
                  className="min-w-[90px] px-4 py-2 bg-black text-white border border-gray-300 hover:bg-gray-700 text-sm font-medium rounded-lg transition-all duration-200 shadow-sm hover:shadow-md"
                >
                  Clear
                </button>
              </div>

              {/* Modal */}
              {isModalOpen && (
                <ParentTableSqlGenerator
                  isOpen={isModalOpen}
                  closeModal={closeModal}
                  item={items}
                  systemPrompt={systemPrompt}
                  enableConfidenceScore={enableConfidenceScore}
                />
              )}
            </div>
          </DragDropContext>
        </div>
      </div>
    </>
  );
};

// eslint-disable-next-line
const DataTypeSelect = ({ value, onChange, isTablePrompt }) => {
  const options = isTablePrompt
    ? [{ value: "array", label: "array" }]
    : dataTypes;
  const defaultValue = isTablePrompt ? "array" : "text";

  return (
    <Listbox value={value || defaultValue} onChange={onChange}>
      <div className="relative w-fit">
        <Listbox.Button className="flex items-center gap-2 focus:outline-none">
          <span
            className="inline-block rounded-md px-3 py-1 text-sm transition"
            style={{
              border: "1px solid #059669",
              backgroundColor: "#D1FAE5",
              color: "#059669",
            }}
          >
            {options.find((dt) => dt.value === (value || defaultValue))
              ?.label || "Select"}
          </span>
          <ChevronDownIcon className="h-5 w-5" style={{ color: "#2563EB" }} />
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
                  active ? "bg-[#D1FAE5] text-[#059669]" : "text-gray-900"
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
