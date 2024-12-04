import axios from "axios";
import pLimit from "p-limit";
import React, { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";

const SplitPdf = () => {
  //for async call against files and images
  const [loading, setLoading] = useState(false);
  console.log(loading);
  const [traceIdsState, setTraceIds] = useState([]);
  const [traceIdResponse, setTraceIdResponse] = useState([]);

  const inProgressTraceIds = useRef(new Set()); // Keep track of trace IDs already being processed
  console.log("traceid in split", traceIdsState);

  const uploadedFiles = useSelector((state) => {
    return state?.file?.files;
  });

  const handleSubmit = async () => {
    const traceIdsList = [];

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
      setLoading(true); // Disable button and show loading state

      // Throttle the number of concurrent uploads
      const limit = pLimit(5); // Limit to 5 concurrent uploads

      const uploadPromises = uploadedFiles.map((file) =>
        limit(async () => {
          if (!(file instanceof File)) {
            console.error("The file object is not a valid File instance");
            return; // Skip invalid files
          }

          // Create FormData
          const formData = new FormData();
          formData.append("file", file);

          formData.append("enable_validation", "False");

          // API Call
          try {
            const response = await axios.post(
              "https://a977-119-73-121-234.ngrok-free.app/v1/llm/invoices/async ",
              formData,
              {
                headers: {
                  Authorization:
                    "Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm",
                },
              }
            );

            const result = response.data;
            if (result && result.trace_id) {
              traceIdsList.push(result.trace_id);
            }
            console.log(`Success for file ${file.name}:`, result);
          } catch (error) {
            console.error(`Error for file ${file.name}:`, error.message);
            toast.error(`Error for ${file.name}: ${error.message}`, {
              className: "bg-red-100 text-red-600",
              position: "top-right",
              autoClose: 3000,
              theme: "colored",
              icon: "🚨",
            });
          }
        })
      );

      // Wait for all uploads to complete
      await Promise.allSettled(uploadPromises);

      setTraceIds((prevState) => [...prevState, ...traceIdsList]);
      console.log("All trace IDs:", traceIdsList);
    } catch (error) {
      console.error("Unexpected error:", error);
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

  //useEffect for sending async api call on initial uploadFile state change everytime storing trace id in state
  useEffect(() => {
    handleSubmit();
  }, [uploadedFiles]);

  //useEffect for sending api call against trace id
  useEffect(() => {
    const checkTraceStatus = async () => {
      const limit = pLimit(10); // Limit concurrency to 10 requests

      const checkSingleTraceId = async (traceId) => {
        let status = "in_progress";

        while (status === "in_progress") {
          try {
            const response = await fetch(
              `https://a977-119-73-121-234.ngrok-free.app/v1/trace_id/${traceId}`,
              {
                method: "GET",
                headers: {
                  Authorization: `Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm`,
                },
              }
            );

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

            // Update status and remove from traceIdsState if resolved
            if (["fulfilled", "failed"].includes(data.status)) {
              status = data.status;
              setTraceIds((prevState) =>
                prevState.filter((id) => id !== traceId)
              );

              if (status === "failed") {
                console.log(`Trace ID ${traceId} has failed.`);
              }

              // Remove from in-progress set
              inProgressTraceIds.current.delete(traceId);
            } else {
              console.log(`Trace ID ${traceId} is still in progress.`);
            }
          } catch (error) {
            console.error(`Error checking trace ID ${traceId}:`, error);
            status = "failed"; // Handle errors gracefully
            inProgressTraceIds.current.delete(traceId);
          }

          if (status === "in_progress") {
            await new Promise((resolve) => setTimeout(resolve, 30000)); // Wait 30 seconds
          }
        }
      };

      // Create promises for new trace IDs not already in progress
      const newTraceIds = traceIdsState.filter(
        (traceId) => !inProgressTraceIds.current.has(traceId)
      );

      newTraceIds.forEach((traceId) => inProgressTraceIds.current.add(traceId));

      const promises = newTraceIds.map((traceId) =>
        limit(() => checkSingleTraceId(traceId))
      );

      // Wait for all promises to resolve
      await Promise.all(promises);
    };

    if (traceIdsState.length > 0) {
      checkTraceStatus();
    }
  }, [traceIdsState, setTraceIdResponse, setTraceIds]);

  return (
    <>
      <div className="text-center font-semibold">Split Pdf Component</div>;
    </>
  );
};

export default SplitPdf;
