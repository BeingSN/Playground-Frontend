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

  const [parserIdModal, setparserIdModal] = useState(false);

  // const [selectedService, setSelectedService] = useState(
  //   "vision_quest;minicmp2_6"
  // );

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
    // selectedSubTab,
    setCompareTabLoading,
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

  // Add this state at the top of your component
  const [isInitialized, setIsInitialized] = useState(false);

  // files + traceid polling mechanisim starts here
  //Trace id and handleSubmit
  // Add these ref declarations at the top of your component (with other refs)
  const guaranteedAttemptCompleted = useRef(new Map()); // Track completed guaranteed attempts
  const activeTracePolling = useRef(new Map()); // Track active polling for each trace ID
  const pollingPromises = useRef(new Map()); // Track polling promises
  const inProgressTraceIds = useRef(new Set()); // Track in-progress trace IDs
  const pollingAttempts = useRef(new Map()); // Track polling attempts per trace ID
  const pollingStartTimes = useRef(new Map()); // Track start times for each trace ID
  const failedTraceIds = useRef(new Set()); // Track failed trace IDs
  const circuitBreaker = useRef({
    failures: 0,
    isOpen: false,
    lastFailureTime: 0,
  }); // Circuit breaker

  // Polling safeguards configuration
  const POLLING_SAFEGUARDS = {
    POLLING_INTERVAL: 10000, // 10 seconds
    MAX_POLLING_TIME: 15 * 60 * 1000, // 15 minutes
    MAX_POLLING_ATTEMPTS: 50, // Maximum polling attempts per trace ID
    MAX_RETRY_ATTEMPTS: 3, // Maximum retry attempts per API call
    CIRCUIT_BREAKER_THRESHOLD: 5, // Failures before circuit breaker opens
  };

  //implementation of files + traceid mechanisim
  // Add batch processing configuration
  const BATCH_CONFIG = {
    BATCH_SIZE: 12, // Files per batch
    BATCH_DELAY: 3500, // 3.5 seconds between batches
  };

  // Add new refs for controlling the two-phase approach
  const shouldStartContinuousPolling = useRef(false);
  const batchProcessingComplete = useRef(false);
  const firstCallsComplete = useRef(false);

  // Modified useEffect for continuous polling - only start after first calls are complete
  // Modified useEffect for continuous polling - only start after first calls are complete

  useEffect(() => {
    // Only start continuous polling if all phases are complete
    if (
      !batchProcessingComplete.current ||
      !firstCallsComplete.current ||
      !shouldStartContinuousPolling.current
    ) {
      return;
    }

    const startContinuousPolling = async (traceId) => {
      // Prevent duplicate polling for the same trace ID
      if (activeTracePolling.current.has(traceId)) {
        console.log(`🔄 SKIP: Trace ${traceId} already being polled`);
        return;
      }

      console.log(`🚀 CONTINUOUS POLLING: Starting for trace ${traceId}`);
      activeTracePolling.current.set(traceId, true);
      inProgressTraceIds.current.add(traceId);
      pollingStartTimes.current.set(traceId, Date.now());
      pollingAttempts.current.set(traceId, 0);

      const checkSingleTraceId = async (traceId) => {
        // SAFEGUARD 1: Check if circuit breaker is open
        if (circuitBreaker.current.isOpen) {
          const timeSinceLastFailure =
            Date.now() - circuitBreaker.current.lastFailureTime;
          const CIRCUIT_RESET_TIME = 5 * 60 * 1000; // 5 minutes

          if (timeSinceLastFailure > CIRCUIT_RESET_TIME) {
            console.log("🔄 Circuit breaker reset - resuming polling");
            circuitBreaker.current.isOpen = false;
            circuitBreaker.current.failures = 0;
          } else {
            console.log("⚡ Circuit breaker is open - skipping polling cycle");
            return;
          }
        }

        // SAFEGUARD 2: Check if trace ID has been polling too long
        const startTime = pollingStartTimes.current.get(traceId) || Date.now();
        const elapsedTime = Date.now() - startTime;

        if (elapsedTime > POLLING_SAFEGUARDS.MAX_POLLING_TIME) {
          console.error(
            `⏰ TIMEOUT: Trace ${traceId} exceeded max polling time (${elapsedTime}ms)`
          );

          // Force cleanup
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
            )} minutes`,
            {
              className: "bg-yellow-100 text-yellow-600",
              position: "top-right",
              autoClose: 5000,
              theme: "colored",
              icon: "⏰",
            }
          );
          return;
        }

        // SAFEGUARD 3: Check polling attempt count
        const attemptCount = pollingAttempts.current.get(traceId) || 0;
        if (attemptCount >= POLLING_SAFEGUARDS.MAX_POLLING_ATTEMPTS) {
          console.error(
            `🔄 MAX ATTEMPTS: Trace ${traceId} exceeded max polling attempts (${attemptCount})`
          );

          // Force cleanup
          setTraceIds((prev) => prev.filter((id) => id !== traceId));
          inProgressTraceIds.current.delete(traceId);
          failedTraceIds.current.add(traceId);
          pollingAttempts.current.delete(traceId);
          pollingStartTimes.current.delete(traceId);
          guaranteedAttemptCompleted.current.delete(traceId);
          activeTracePolling.current.delete(traceId);
          pollingPromises.current.delete(traceId);

          toast.error(`Trace ${traceId} exceeded maximum polling attempts`, {
            className: "bg-red-100 text-red-600",
            position: "top-right",
            autoClose: 5000,
            theme: "colored",
            icon: "🔄",
          });
          return;
        }

        // Increment attempt counter
        pollingAttempts.current.set(traceId, attemptCount + 1);

        const pollTraceId = async (retryCount = 0) => {
          // SAFEGUARD 4: Prevent infinite retries
          if (retryCount >= POLLING_SAFEGUARDS.MAX_RETRY_ATTEMPTS) {
            console.error(
              `❌ MAX RETRIES: Trace ${traceId} exceeded max retry attempts`
            );

            // Force cleanup
            setTraceIds((prev) => prev.filter((id) => id !== traceId));
            inProgressTraceIds.current.delete(traceId);
            failedTraceIds.current.add(traceId);
            pollingAttempts.current.delete(traceId);
            pollingStartTimes.current.delete(traceId);
            guaranteedAttemptCompleted.current.delete(traceId);
            activeTracePolling.current.delete(traceId);
            pollingPromises.current.delete(traceId);

            // Update circuit breaker
            circuitBreaker.current.failures++;
            circuitBreaker.current.lastFailureTime = Date.now();

            if (
              circuitBreaker.current.failures >=
              POLLING_SAFEGUARDS.CIRCUIT_BREAKER_THRESHOLD
            ) {
              circuitBreaker.current.isOpen = true;
              console.error(
                "⚡ Circuit breaker opened due to too many failures"
              );
            }
            return;
          }

          // Use same endpoint structure as your original code
          const traceIdUrl = baseUrl
            ? `${baseUrl.replace(/\/+$/, "")}/v1/trace_id/${traceId}`
            : ENDPOINTS.TRACE_ID(traceId);

          try {
            // SAFEGUARD 5: Add request timeout
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

            console.log(
              `🔍 CONTINUOUS POLLING: Trace ${traceId} - attempt ${attemptCount}, retry ${
                retryCount + 1
              }`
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

            // Mark guaranteed attempt as completed
            guaranteedAttemptCompleted.current.set(traceId, true);
            console.log(
              `✅ CONTINUOUS POLLING ATTEMPT: Completed for trace ${traceId}`
            );

            // Handle 403 Forbidden - immediately cleanup
            if (response.status === 403) {
              console.error(`🚨 FORBIDDEN: Trace ID ${traceId} access denied`);

              // Force cleanup
              setTraceIds((prev) => prev.filter((id) => id !== traceId));
              inProgressTraceIds.current.delete(traceId);
              failedTraceIds.current.add(traceId);
              pollingAttempts.current.delete(traceId);
              pollingStartTimes.current.delete(traceId);
              guaranteedAttemptCompleted.current.delete(traceId);
              activeTracePolling.current.delete(traceId);
              pollingPromises.current.delete(traceId);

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
              throw new Error(
                `HTTP ${response.status}: ${response.statusText}`
              );
            }

            const data = await response.json();

            // SAFEGUARD 6: Validate response data
            if (!data || typeof data !== "object") {
              throw new Error("Invalid response data format");
            }

            // Reset circuit breaker on successful response
            if (circuitBreaker.current.failures > 0) {
              circuitBreaker.current.failures = Math.max(
                0,
                circuitBreaker.current.failures - 1
              );
            }

            // Update state using same structure as your original code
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

            // SAFEGUARD 7: Check for final states (CRITICAL - prevents infinite loops)
            // Use same final states as your original code
            const finalStates = ["fulfilled", "failed"];
            const currentStatus = data.status ? data.status.toLowerCase() : "";

            if (finalStates.includes(currentStatus)) {
              console.log(
                `✅ COMPLETED: Trace ${traceId} reached final state: ${currentStatus}`
              );

              // Complete cleanup - same as your original code
              setTraceIds((prev) => prev.filter((id) => id !== traceId));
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

              // EXIT - This is crucial to prevent infinite loops
              return;
            }

            // Continue polling for non-final states
            if (currentStatus === "in_progress" || !currentStatus) {
              console.log(
                `🔄 PROGRESS: Trace ${traceId} status: ${
                  currentStatus || "unknown"
                } (${Math.round(
                  elapsedTime / 1000
                )}s elapsed, attempt ${attemptCount}/${
                  POLLING_SAFEGUARDS.MAX_POLLING_ATTEMPTS
                })`
              );

              // Wait with random jitter to prevent thundering herd
              const jitter = Math.random() * 5000; // 0-5 seconds
              const waitTime = POLLING_SAFEGUARDS.POLLING_INTERVAL + jitter;

              await new Promise((resolve) => setTimeout(resolve, waitTime));

              // Continue polling with fresh retry count
              await pollTraceId(0);
            } else {
              // SAFEGUARD 8: Unknown status handling
              console.warn(
                `⚠️ UNKNOWN STATUS: Trace ${traceId} has unknown status: ${currentStatus}`
              );

              // Treat unknown status as in-progress for a few attempts, then fail
              if (attemptCount > 5) {
                console.error(
                  `❌ UNKNOWN STATUS TIMEOUT: Trace ${traceId} stuck in unknown status`
                );

                // Force cleanup
                setTraceIds((prev) => prev.filter((id) => id !== traceId));
                inProgressTraceIds.current.delete(traceId);
                failedTraceIds.current.add(traceId);
                pollingAttempts.current.delete(traceId);
                pollingStartTimes.current.delete(traceId);
                guaranteedAttemptCompleted.current.delete(traceId);
                activeTracePolling.current.delete(traceId);
                pollingPromises.current.delete(traceId);
                return;
              }

              // Continue polling for unknown status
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

            // SAFEGUARD 9: Handle specific error types
            if (error.name === "AbortError") {
              console.error(`⏰ TIMEOUT: Request timeout for trace ${traceId}`);
            }

            // Update circuit breaker
            circuitBreaker.current.failures++;
            circuitBreaker.current.lastFailureTime = Date.now();

            // Exponential backoff with jitter
            const delay = Math.min(
              POLLING_SAFEGUARDS.POLLING_INTERVAL * Math.pow(2, retryCount) +
                Math.random() * 1000,
              60000 // Max 60 seconds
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

      // Create and store the polling promise
      const pollingPromise = checkSingleTraceId(traceId);
      pollingPromises.current.set(traceId, pollingPromise);

      // Handle completion
      try {
        await pollingPromise;
      } catch (error) {
        console.error(`❌ CONTINUOUS POLLING FAILED: Trace ${traceId}:`, error);
      } finally {
        // Cleanup
        activeTracePolling.current.delete(traceId);
        pollingPromises.current.delete(traceId);
      }
    };

    // Start continuous polling for all trace IDs in batches
    const pollInBatches = async () => {
      const POLLING_BATCH_SIZE = 12; // 12 trace IDs per batch
      const POLLING_BATCH_DELAY = 3000; // 3 seconds between batches

      // Filter trace IDs that need polling
      const traceIdsToProcess = traceIdsState.filter(
        (traceId) =>
          !activeTracePolling.current.has(traceId) &&
          !failedTraceIds.current.has(traceId)
      );

      if (traceIdsToProcess.length === 0) {
        console.log("🔍 No trace IDs need polling");
        return;
      }

      // Create batches of trace IDs for polling
      const pollingBatches = [];
      for (let i = 0; i < traceIdsToProcess.length; i += POLLING_BATCH_SIZE) {
        pollingBatches.push(traceIdsToProcess.slice(i, i + POLLING_BATCH_SIZE));
      }

      console.log(
        `🚀 POLLING PHASE: Starting ${pollingBatches.length} polling batches of ${POLLING_BATCH_SIZE} trace IDs each`
      );

      // Process each polling batch with delay
      for (
        let batchIndex = 0;
        batchIndex < pollingBatches.length;
        batchIndex++
      ) {
        const batch = pollingBatches[batchIndex];
        const batchNumber = batchIndex + 1;

        console.log(
          `🔄 POLLING BATCH ${batchNumber}/${pollingBatches.length}: Starting polling for ${batch.length} trace IDs`
        );

        // Start polling for all trace IDs in current batch simultaneously
        const batchPollingPromises = batch.map((traceId) => {
          console.log(
            `🎯 POLLING BATCH ${batchNumber}: Starting trace ${traceId}`
          );
          return startContinuousPolling(traceId);
        });

        // Don't wait for completion, just start them
        Promise.allSettled(batchPollingPromises).then(() => {
          console.log(`✅ POLLING BATCH ${batchNumber}: All polling started`);
        });

        // Wait between polling batches (except for the last batch)
        if (batchIndex < pollingBatches.length - 1) {
          console.log(
            `⏳ POLLING BATCH DELAY: Waiting ${POLLING_BATCH_DELAY}ms before next polling batch...`
          );
          await new Promise((resolve) =>
            setTimeout(resolve, POLLING_BATCH_DELAY)
          );
        }
      }

      console.log(
        `🎉 POLLING PHASE COMPLETE: All ${traceIdsToProcess.length} trace IDs polling started in ${pollingBatches.length} batches`
      );
    };

    // Execute polling in batches
    pollInBatches();
  }, [
    traceIdsState,
    baseUrl,
    apiKey,
    setTraceIdResponse,
    setplaygroundCompareTraceIdsResponse,
    setTraceIds,
    batchProcessingComplete.current,
    firstCallsComplete.current,
    shouldStartContinuousPolling.current,
    //new
    // POLLING_SAFEGUARDS.MAX_POLLING_TIME,
    // POLLING_SAFEGUARDS.CIRCUIT_BREAKER_THRESHOLD,
    // POLLING_SAFEGUARDS.MAX_POLLING_ATTEMPTS,
    // POLLING_SAFEGUARDS.POLLING_INTERVAL,
    // BATCH_CONFIG.BATCH_DELAY,
    // BATCH_CONFIG.BATCH_SIZE,
    // POLLING_SAFEGUARDS.MAX_RETRY_ATTEMPTS,
    // batchProcessingComplete.current,
    // batchProcessingComplete.current,
    // firstCallsComplete.current,
  ]);

  // Helper function to create batches
  const createBatches = (files, batchSize) => {
    const batches = [];
    for (let i = 0; i < files.length; i += batchSize) {
      batches.push(files.slice(i, i + batchSize));
    }
    return batches;
  };

  // Helper function to make a single first call for a trace ID
  const makeFirstCall = async (traceId) => {
    const traceIdUrl = baseUrl
      ? `${baseUrl.replace(/\/+$/, "")}/v1/trace_id/${traceId}`
      : ENDPOINTS.TRACE_ID(traceId);

    try {
      console.log(`🔍 FIRST CALL: Making initial call for trace ${traceId}`);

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

      // Update state with first call data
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

      // Check if already in final state
      const finalStates = ["fulfilled", "failed"];
      if (finalStates.includes(currentStatus)) {
        console.log(
          `🎯 FIRST CALL: Trace ${traceId} already in final state: ${currentStatus}`
        );
        if (currentStatus === "failed") {
          failedTraceIds.current.add(traceId);
        }
        // Remove from trace IDs as it's already complete
        setTraceIds((prev) => prev.filter((id) => id !== traceId));
      }
    } catch (error) {
      console.error(`❌ FIRST CALL ERROR: Trace ${traceId}:`, error);
      // Don't fail completely on first call errors, let continuous polling handle it
    }
  };

  // Modified handleSubmit with two-phase approach
  // const handleSubmit = useCallback(async () => {
  //   const allTraceIds = [];

  //   // Validation for items - same as your original
  //   for (const item of items) {
  //     if (!item.prompt || !item.column) {
  //       toast.error("Please fill the prompt and column before executing.", {
  //         className: "bg-red-100 text-red-600",
  //         position: "top-right",
  //         autoClose: 3000,
  //         theme: "colored",
  //         icon: "🚨",
  //       });
  //       return;
  //     }
  //   }

  //   // Validation for uploaded files - same as your original
  //   if (!uploadedFiles || uploadedFiles.length === 0) {
  //     toast.error("Please upload at least one file before executing.", {
  //       className: "bg-red-100 text-red-600",
  //       position: "top-right",
  //       autoClose: 3000,
  //       theme: "colored",
  //       icon: "🚨",
  //     });
  //     return;
  //   }

  //   if (loading) {
  //     toast.warning("Processing is already in progress. Please wait.", {
  //       className: "bg-yellow-100 text-yellow-600",
  //       position: "top-right",
  //       autoClose: 3000,
  //       theme: "colored",
  //       icon: "⏳",
  //     });
  //     return;
  //   }

  //   try {
  //     setLoading(true);
  //     setCompareTabLoading(true);

  //     // Reset control flags
  //     shouldStartContinuousPolling.current = false;
  //     batchProcessingComplete.current = false;
  //     firstCallsComplete.current = false;

  //     // Clear previous state
  //     failedTraceIds.current.clear();
  //     circuitBreaker.current.failures = 0;
  //     circuitBreaker.current.isOpen = false;

  //     // Create batches
  //     const batches = createBatches(uploadedFiles, BATCH_CONFIG.BATCH_SIZE);

  //     console.log(
  //       `🚀 PHASE 1: Starting ${batches.length} batches of ${BATCH_CONFIG.BATCH_SIZE} files each`
  //     );

  //     // PHASE 1: Process batches and make first calls
  //     for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
  //       const batch = batches[batchIndex];
  //       const batchNumber = batchIndex + 1;

  //       console.log(
  //         `📦 BATCH ${batchNumber}/${batches.length}: Processing ${batch.length} files`
  //       );

  //       // toast.info(
  //       //   `Phase 1: Batch ${batchNumber}/${batches.length} (${batch.length} files)`,
  //       //   {
  //       //     className: "bg-blue-100 text-blue-600",
  //       //     position: "top-right",
  //       //     autoClose: 3000,
  //       //     theme: "colored",
  //       //     icon: "📦",
  //       //   }
  //       // );

  //       // Process all files in current batch simultaneously
  //       const limit = pLimit(5); // Same concurrency limit as original
  //       const batchTraceIds = [];

  //       const batchPromises = batch.map((file) =>
  //         limit(async () => {
  //           if (!(file instanceof File)) {
  //             console.error("The file object is not a valid File instance");
  //             return;
  //           }

  //           // Use EXACT same payload structure as your original code
  //           const metadataItems = items.filter(
  //             (item) => item.Alias === "metadata" || item.column === "metadata"
  //           );
  //           const nonMetadataItems = items.filter(
  //             (item) => item.Alias !== "metadata" && item.column !== "metadata"
  //           );

  //           // Create merged metadata object - same as your original
  //           const mergedMetadata = {};

  //           // Add system prompt if it exists - same as your original
  //           if (systemPrompt.trim()) {
  //             mergedMetadata.system_prompt = systemPrompt.trim();
  //           }

  //           // Add metadata items by parsing their JSON and merging - same as your original
  //           metadataItems.forEach((item) => {
  //             if (item.prompt && item.prompt.trim()) {
  //               try {
  //                 const parsedJson = JSON.parse(item.prompt.trim());
  //                 Object.assign(mergedMetadata, parsedJson);
  //               } catch (error) {
  //                 console.warn("Invalid JSON in metadata item:", item.prompt);
  //               }
  //             }
  //           });

  //           // Use EXACT same payload structure as your original
  //           const payload = {
  //             Queries: [
  //               // Add metadata as first item if we have any metadata
  //               ...(Object.keys(mergedMetadata).length > 0
  //                 ? [
  //                     {
  //                       Text: JSON.stringify(mergedMetadata),
  //                       Alias: "metadata",
  //                     },
  //                   ]
  //                 : []),
  //               // Map non-metadata items
  //               ...nonMetadataItems.map((item) => {
  //                 if (item.isTablePrompt) {
  //                   return {
  //                     Table: {
  //                       query: {
  //                         Text: item.prompt,
  //                         Alias: item.column,
  //                         Key: item.name,
  //                         IsRequired: item.isMandatory === true,
  //                         Type: item.dataType || "string",
  //                       },
  //                       queries: item.children.map((child) => ({
  //                         Text: child.prompt,
  //                         Alias: child.column,
  //                         Key: child.name,
  //                         IsRequired: child.isMandatory === true,
  //                         Type: child.dataType || "string",
  //                       })),
  //                     },
  //                   };
  //                 } else {
  //                   return {
  //                     Text: item.prompt,
  //                     Alias: item.column,
  //                     Key: item.name,
  //                     IsRequired: item.isMandatory === true,
  //                     Type: item.dataType || "string",
  //                   };
  //                 }
  //               }),
  //             ],
  //           };

  //           // Use EXACT same FormData structure as your original
  //           const formData = new FormData();
  //           formData.append("files", file);
  //           formData.append("query", JSON.stringify(payload));
  //           formData.append("tags", JSON.stringify(["playground", "qna"]));
  //           formData.append("service_type", selectedService);

  //           if (secondaryFiles && secondaryFiles.length > 0) {
  //             secondaryFiles.forEach((secondaryFile) => {
  //               if (secondaryFile instanceof File) {
  //                 formData.append("example_files", secondaryFile);
  //               }
  //             });
  //           }

  //           // Use EXACT same API URL as your original
  //           const apiUrl =
  //             baseUrl?.trim() && baseUrl !== ""
  //               ? `${baseUrl.trim()}/v1/llm/qna/async`
  //               : ENDPOINTS.QNA_ASYNC;

  //           try {
  //             console.log(
  //               `🔄 Batch ${batchNumber}: Processing file: ${file.name}`
  //             );

  //             // Use axios same as your original
  //             const response = await axios.post(apiUrl, formData, {
  //               headers: {
  //                 Authorization: `Bearer ${
  //                   apiKey?.trim()
  //                     ? apiKey.trim()
  //                     : "20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm"
  //                 }`,
  //                 "Content-Type": "multipart/form-data",
  //               },
  //             });

  //             const result = response.data;
  //             if (result && result.trace_id) {
  //               batchTraceIds.push(result.trace_id);
  //               allTraceIds.push(result.trace_id);
  //               console.log(
  //                 `✅ Batch ${batchNumber}: File ${file.name} processed successfully. Trace ID: ${result.trace_id}`
  //               );
  //             }
  //           } catch (error) {
  //             console.log(
  //               "Batch error",
  //               error.response?.data?.error || error.message
  //             );
  //             toast.error(
  //               `${error.response?.data?.error || "Request failed."}`,
  //               {
  //                 className: "bg-red-100 text-red-600",
  //                 position: "top-right",
  //                 autoClose: 3000,
  //                 theme: "colored",
  //                 icon: "🚨",
  //               }
  //             );
  //           }
  //         })
  //       );

  //       // Wait for current batch to complete
  //       await Promise.allSettled(batchPromises);

  //       console.log(
  //         `✅ BATCH ${batchNumber} COMPLETE: ${batchTraceIds.length} trace IDs generated`
  //       );

  //       // Add batch trace IDs to state
  //       if (batchTraceIds.length > 0) {
  //         setTraceIds((prevTraceIds) => {
  //           const newTraceIds = batchTraceIds.filter(
  //             (id) => !prevTraceIds.includes(id)
  //           );
  //           if (newTraceIds.length > 0) {
  //             console.log(
  //               `📝 BATCH ${batchNumber}: Adding ${newTraceIds.length} trace IDs to state`
  //             );
  //             return [...prevTraceIds, ...newTraceIds];
  //           }
  //           return prevTraceIds;
  //         });

  //         // Make first calls for all trace IDs in this batch
  //         console.log(
  //           `🔍 BATCH ${batchNumber}: Making first calls for ${batchTraceIds.length} trace IDs`
  //         );
  //         const firstCallPromises = batchTraceIds.map((traceId) =>
  //           makeFirstCall(traceId)
  //         );
  //         await Promise.allSettled(firstCallPromises);
  //         console.log(`✅ BATCH ${batchNumber}: First calls completed`);
  //       }

  //       // Wait between batches (except for the last batch)
  //       if (batchIndex < batches.length - 1) {
  //         console.log(
  //           `⏳ BATCH DELAY: Waiting ${BATCH_CONFIG.BATCH_DELAY}ms before next batch...`
  //         );
  //         await new Promise((resolve) =>
  //           setTimeout(resolve, BATCH_CONFIG.BATCH_DELAY)
  //         );
  //       }
  //     }

  //     // Mark Phase 1 complete
  //     batchProcessingComplete.current = true;
  //     firstCallsComplete.current = true;

  //     console.log(
  //       `🎉 PHASE 1 COMPLETE: ${allTraceIds.length} total trace IDs generated and first calls made`
  //     );

  //     // Show Phase 1 completion
  //     // toast.success(
  //     //   `✅ Phase 1 complete! Starting continuous polling for ${allTraceIds.length} trace IDs`,
  //     //   {
  //     //     className: "bg-green-100 text-green-600",
  //     //     position: "top-right",
  //     //     autoClose: 4000,
  //     //     theme: "colored",
  //     //     icon: "🎉",
  //     //   }
  //     // );

  //     // PHASE 2: Start continuous polling for all accumulated trace IDs
  //     console.log(
  //       `🚀 PHASE 2: Starting continuous polling for all ${allTraceIds.length} trace IDs`
  //     );

  //     // Enable continuous polling
  //     shouldStartContinuousPolling.current = true;

  //     // Trigger the useEffect to start continuous polling
  //     setTraceIds((prev) => [...prev]); // Force re-render to trigger polling useEffect
  //   } catch (error) {
  //     console.error("🚨 Unexpected error during two-phase processing:", error);
  //     toast.error("An unexpected error occurred. Please try again.", {
  //       className: "bg-red-100 text-red-600",
  //       position: "top-right",
  //       autoClose: 3000,
  //       theme: "colored",
  //       icon: "🚨",
  //     });
  //   } finally {
  //     setLoading(false);
  //     setCompareTabLoading(false);
  //   }
  // }, [
  //   items,
  //   uploadedFiles,
  //   loading,
  //   systemPrompt,
  //   apiKey,
  //   baseUrl,
  //   selectedService,
  //   secondaryFiles,
  //   setTraceIds,
  // ]);

  const handleSubmit = useCallback(async () => {
    const allTraceIds = [];

    // Validation for items - basic presence check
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

    // JSON validation for metadata items
    for (const item of items) {
      const isMetadata =
        item.Alias === "metadata" || item.column === "metadata";
      if (isMetadata && item.prompt?.trim()) {
        try {
          JSON.parse(item.prompt.trim());
        } catch (error) {
          toast.error("Invalid JSON in metadata prompt. Please correct it.", {
            className: "bg-red-100 text-red-600",
            position: "top-right",
            autoClose: 3000,
            theme: "colored",
            icon: "🚨",
          });
          return;
        }
      }
    }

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

    try {
      setLoading(true);
      setCompareTabLoading(true);

      shouldStartContinuousPolling.current = false;
      batchProcessingComplete.current = false;
      firstCallsComplete.current = false;
      failedTraceIds.current.clear();
      circuitBreaker.current.failures = 0;
      circuitBreaker.current.isOpen = false;

      const batches = createBatches(uploadedFiles, BATCH_CONFIG.BATCH_SIZE);

      console.log(
        `🚀 PHASE 1: Starting ${batches.length} batches of ${BATCH_CONFIG.BATCH_SIZE} files each`
      );

      for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
        const batch = batches[batchIndex];
        const batchNumber = batchIndex + 1;

        console.log(
          `📦 BATCH ${batchNumber}/${batches.length}: Processing ${batch.length} files`
        );

        const limit = pLimit(5);
        const batchTraceIds = [];

        const batchPromises = batch.map((file) =>
          limit(async () => {
            if (!(file instanceof File)) {
              console.error("The file object is not a valid File instance");
              return;
            }

            const metadataItems = items.filter(
              (item) => item.Alias === "metadata" || item.column === "metadata"
            );
            const nonMetadataItems = items.filter(
              (item) => item.Alias !== "metadata" && item.column !== "metadata"
            );

            const mergedMetadata = {};
            if (systemPrompt.trim()) {
              mergedMetadata.system_prompt = systemPrompt.trim();
            }

            metadataItems.forEach((item) => {
              if (item.prompt && item.prompt.trim()) {
                try {
                  const parsedJson = JSON.parse(item.prompt.trim());
                  Object.assign(mergedMetadata, parsedJson);
                } catch (error) {
                  console.warn("Invalid JSON in metadata item:", item.prompt);
                }
              }
            });

            const payload = {
              Queries: [
                ...(Object.keys(mergedMetadata).length > 0
                  ? [
                      {
                        Text: JSON.stringify(mergedMetadata),
                        Alias: "metadata",
                      },
                    ]
                  : []),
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
              console.log(
                `🔄 Batch ${batchNumber}: Processing file: ${file.name}`
              );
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
              if (result && result.trace_id) {
                batchTraceIds.push(result.trace_id);
                allTraceIds.push(result.trace_id);
                console.log(
                  `✅ Batch ${batchNumber}: File ${file.name} processed successfully. Trace ID: ${result.trace_id}`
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
          `✅ BATCH ${batchNumber} COMPLETE: ${batchTraceIds.length} trace IDs generated`
        );

        if (batchTraceIds.length > 0) {
          setTraceIds((prevTraceIds) => {
            const newTraceIds = batchTraceIds.filter(
              (id) => !prevTraceIds.includes(id)
            );
            if (newTraceIds.length > 0) {
              console.log(
                `📝 BATCH ${batchNumber}: Adding ${newTraceIds.length} trace IDs to state`
              );
              return [...prevTraceIds, ...newTraceIds];
            }
            return prevTraceIds;
          });

          const firstCallPromises = batchTraceIds.map((traceId) =>
            makeFirstCall(traceId)
          );
          await Promise.allSettled(firstCallPromises);
          console.log(`✅ BATCH ${batchNumber}: First calls completed`);
        }

        if (batchIndex < batches.length - 1) {
          console.log(
            `⏳ BATCH DELAY: Waiting ${BATCH_CONFIG.BATCH_DELAY}ms before next batch...`
          );
          await new Promise((resolve) =>
            setTimeout(resolve, BATCH_CONFIG.BATCH_DELAY)
          );
        }
      }

      batchProcessingComplete.current = true;
      firstCallsComplete.current = true;

      console.log(
        `🎉 PHASE 1 COMPLETE: ${allTraceIds.length} total trace IDs generated and first calls made`
      );

      console.log(
        `🚀 PHASE 2: Starting continuous polling for all ${allTraceIds.length} trace IDs`
      );

      shouldStartContinuousPolling.current = true;
      setTraceIds((prev) => [...prev]);
    } catch (error) {
      console.error("🚨 Unexpected error during two-phase processing:", error);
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
  ]);

  // Cleanup on unmount - same as original
  // useEffect(() => {
  //   return () =>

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

  // useEffect(() => {
  //   // Only initialize once when component first loads AND no SQL has been parsed
  //   if (isInitialized && !hasParsedSQL) return;

  //   // If we have parsed items from SQL, use them instead of defaults
  //   if (parsedItems && parsedItems.length > 0 && !isInitialized) {
  //     console.log("Using parsed items from SQL");
  //     const formattedItems = formatItemsForService(
  //       parsedItems,
  //       selectedService
  //     );
  //     setItems(formattedItems);
  //     setIsInitialized(true);
  //     setHasParsedSQL(true);
  //     return;
  //   }

  //   // Only set defaults if no SQL has been parsed
  //   if (!hasParsedSQL) {
  //     console.log("Setting default items");
  //     const needsSingleQuotes = selectedService === "vision_quest;minicmp2_6";

  //     const formatPrompt = (text) => {
  //       if (needsSingleQuotes) {
  //         return text; // Keep single quotes as they are for vision_quest;minicmp2_6
  //       } else {
  //         return text.replace(/'/g, ""); // Remove all single quotes for other services
  //       }
  //     };

  //     const defaultItems = [
  //       {
  //         prompt: formatPrompt(
  //           "Extract the vendor name from the invoice. It is typically located at the top of the document, near the logo."
  //         ),
  //         column: "vendor_name",
  //         name: "vendor_name",
  //         showIcon: false,
  //         children: [],
  //         isTablePrompt: false,
  //         promptOrder: 1,
  //         dataType: "string",
  //         isMandatory: true,
  //         id: generateUUID(),
  //       },
  //       {
  //         prompt: formatPrompt(
  //           "Extract the invoice number from the invoice. Look for the number immediately following or near labels such as 'Invoice #,' or 'Invoice'."
  //         ),
  //         column: "invoice_number",
  //         name: "invoice_number",
  //         showIcon: false,
  //         children: [],
  //         isTablePrompt: false,
  //         promptOrder: 2,
  //         dataType: "string",
  //         isMandatory: true,
  //         id: generateUUID(),
  //       },
  //       {
  //         prompt: formatPrompt("Extract the 'invoice date'."),
  //         column: "invoice_date",
  //         name: "invoice_date",
  //         showIcon: false,
  //         children: [],
  //         isTablePrompt: false,
  //         promptOrder: 3,
  //         dataType: "string",
  //         isMandatory: true,
  //         id: generateUUID(),
  //       },
  //       {
  //         prompt: formatPrompt("What is 'Bill To address'?"),
  //         column: "bill_to_address",
  //         name: "bill_to_address",
  //         showIcon: false,
  //         children: [],
  //         isTablePrompt: false,
  //         promptOrder: 4,
  //         dataType: "string",
  //         isMandatory: true,
  //         id: generateUUID(),
  //       },
  //       {
  //         prompt: formatPrompt("What is 'Total'?"),
  //         column: "amount",
  //         name: "amount",
  //         showIcon: false,
  //         children: [],
  //         isTablePrompt: false,
  //         promptOrder: 5,
  //         dataType: "string",
  //         isMandatory: true,
  //         id: generateUUID(),
  //       },
  //       {
  //         prompt: formatPrompt("Extract 'items' from items table."),
  //         column: "items_table",
  //         name: "items_table",
  //         showIcon: false,
  //         children: [
  //           {
  //             prompt: formatPrompt("What is 'description'?"),
  //             column: "description",
  //             name: "description",
  //             showIcon: false,
  //             promptOrder: 7,
  //             dataType: "string",
  //             isMandatory: true,
  //             id: generateUUID(),
  //           },
  //           {
  //             prompt: formatPrompt("What is 'item_amount'?"),
  //             column: "item_amount",
  //             name: "item_amount",
  //             showIcon: false,
  //             promptOrder: 8,
  //             dataType: "string",
  //             isMandatory: true,
  //             id: generateUUID(),
  //           },
  //           {
  //             prompt: formatPrompt("What is 'unit_price' of each item?"),
  //             column: "unit_price",
  //             name: "unit_price",
  //             showIcon: false,
  //             promptOrder: 9,
  //             dataType: "string",
  //             isMandatory: true,
  //             id: generateUUID(),
  //           },
  //         ],
  //         isTablePrompt: true,
  //         promptOrder: 6,
  //         dataType: "array",
  //         isMandatory: true,
  //         id: generateUUID(),
  //       },
  //     ];

  //     setItems(defaultItems);
  //   }

  //   setIsInitialized(true);
  // }, [
  //   isInitialized,
  //   selectedService,
  //   // selectedSubTab,
  //   parsedItems,
  //   hasParsedSQL,
  //   setItems,
  // ]);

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

  // with //r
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

  //   // Prepare items with formatted system_prompt if necessary
  //   const mergedItems = itemState.map((item) => {
  //     if (
  //       item.column === "metadata" &&
  //       item.prompt &&
  //       item.prompt.trim().startsWith("{")
  //     ) {
  //       try {
  //         const metadataJson = JSON.parse(item.prompt);

  //         if (systemPrompt?.trim()) {
  //           const prompts = systemPrompt
  //             .replace(/\|/g, "\n")
  //             .split("\n")
  //             .map((p) => p.trim())
  //             .filter(Boolean);

  //           metadataJson.system_prompt = prompts.join("\n");
  //         } else if (
  //           metadataJson.system_prompt &&
  //           metadataJson.system_prompt.includes(" | ")
  //         ) {
  //           metadataJson.system_prompt = metadataJson.system_prompt.replace(
  //             / \| /g,
  //             "\n"
  //           );
  //         }

  //         // ✅ Pretty-print JSON with newlines
  //         const prettyJson = JSON.stringify(metadataJson, null, 2);

  //         // ✅ Convert newlines to \r\n and store as escaped JSON string
  //         const normalized = prettyJson.replace(/\n/g, "\\r\\n");
  //         const escapedJson = JSON.stringify(normalized);

  //         return { ...item, prompt: escapedJson };
  //       } catch (err) {
  //         console.error("Error parsing metadata JSON:", err);
  //         return item;
  //       }
  //     }
  //     return item;
  //   });

  //   // Construct the payload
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
  //           name: nameList,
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
  //         name: item.name,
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
  //       const errorData = await response.json().catch(() => ({}));
  //       throw new Error(
  //         errorData.message || `HTTP error! status: ${response.status}`
  //       );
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
  //     toast.error(`Failed to insert prompts: ${err.message}`, {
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

  // -------------------------------------------------------------

  // without //r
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

    // Prepare items with formatted system_prompt if necessary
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

          // ✅ Store as clean, valid JSON string (no \r\n sequences)
          const cleanJson = JSON.stringify(metadataJson, null, 2);
          const escapedJson = JSON.stringify(cleanJson);

          return { ...item, prompt: escapedJson };
        } catch (err) {
          console.error("Error parsing metadata JSON:", err);
          return item;
        }
      }
      return item;
    });

    // Construct the payload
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
                        {/* <th className="p-2 md:p-4">Data Type</th>
                        <th className="p-2 md:p-4">Mandatory</th>
                        <th className="p-2 md:p-4">Prompt Order</th> */}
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
                                    className="border border-gray-300 p-2 w-32 rounded text-sm md:text-base"
                                    placeholder={
                                      item.isTablePrompt
                                        ? "Enter Table Column"
                                        : "Enter Column"
                                    }
                                  />
                                </td>
                                {/* 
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
                                </td> */}
                                {/* <td className="px-2 md:px-4 py-2 md:py-3 align-top">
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
                                </td> */}

                                {/* <td className="px-2 md:px-4 py-2 md:py-3 align-top">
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
                                </td> */}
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
                                            draggableId={child.id}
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
                                                  className="border border-gray-300 p-2 w-32 rounded text-sm md:text-base"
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
                                                  className="border border-gray-300 p-2 w-32 rounded text-sm md:text-base"
                                                  placeholder="Enter Child Column"
                                                />

                                                {/* Child Data Type Dropdown */}
                                                {/* <div className="flex-shrink-0">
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
                                                </div> */}

                                                {/* Child Mandatory/Optional Checkbox */}
                                                {/* <div className="flex items-start mt-2 flex-shrink-0">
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
                                                </div> */}

                                                {/* Child Prompt Order Input */}
                                                {/* <input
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
                                                /> */}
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
                  className={`min-w-[120px] px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 shadow-sm ${
                    loading
                      ? "bg-indigo-400 text-white cursor-not-allowed"
                      : "bg-indigo-600 hover:bg-indigo-700 text-white hover:shadow-md"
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
