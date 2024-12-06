import axios from "axios";
import pLimit from "p-limit";
import React, { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { FaDownload } from "react-icons/fa";

const SplitPdf = () => {
  const [loading, setLoading] = useState(false);
  const [traceIdsState, setTraceIds] = useState([]);
  const [traceIdResponse, setTraceIdResponse] = useState([]);

  const [completedTraceIds, setCompletedTraceIds] = useState(new Set()); // Track completed trace IDs
  const inProgressTraceIds = useRef(new Set());

  const uploadedFiles = useSelector((state) => state?.file?.files);

  const handleExecute = async () => {
    if (!uploadedFiles || uploadedFiles.length === 0) {
      toast.error("Please upload at least one file before executing.", {
        className: "bg-red-100 text-red-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "\uD83D\uDEA8",
      });
      return;
    }

    const traceIdsList = [];
    try {
      setLoading(true);
      toast.info("Files are executing, please wait...", {
        className: "bg-yellow-100 text-yellow-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "\uD83D\uDD79",
      });

      const limit = pLimit(5);

      const uploadPromises = uploadedFiles.map((file) =>
        limit(async () => {
          if (!(file instanceof File)) {
            console.error("The file object is not a valid File instance");
            return;
          }

          const formData = new FormData();
          formData.append("file", file);
          formData.append("enable_validation", "False");

          try {
            const response = await axios.post(
              "https://a977-119-73-121-234.ngrok-free.app/v1/llm/invoices/async",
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
          } catch (error) {
            console.error(`Error for file ${file.name}:`, error.message);
            toast.error(`Error for ${file.name}: ${error.message}`, {
              className: "bg-red-100 text-red-600",
              position: "top-right",
              autoClose: 3000,
              theme: "colored",
              icon: "\uD83D\uDEA8",
            });
          }
        })
      );

      await Promise.allSettled(uploadPromises);

      setTraceIds((prevState) => [...prevState, ...traceIdsList]);
    } catch (error) {
      console.error("Unexpected error:", error);
      toast.error("An unexpected error occurred. Please try again.", {
        className: "bg-red-100 text-red-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "\uD83D\uDEA8",
      });
    } finally {
      setLoading(false);
    }
  };

  const checkTraceStatus = async (traceId) => {
    let status = "in_progress";

    while (status === "in_progress") {
      try {
        const response = await axios.get(
          `https://a977-119-73-121-234.ngrok-free.app/v1/trace_id/${traceId}`,
          {
            headers: {
              Authorization: `Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm`,
              "ngrok-skip-browser-warning": true,
            },
          }
        );

        const data = response.data;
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

        if (["fulfilled", "failed"].includes(data.status)) {
          status = data.status;
          setTraceIds((prevState) => prevState.filter((id) => id !== traceId));
          setCompletedTraceIds((prevState) => {
            const updated = new Set(prevState);
            updated.add(traceId); // Add completed traceId
            return updated;
          });

          if (status === "failed") {
            console.error(`Trace ID ${traceId} has failed.`);
          }

          inProgressTraceIds.current.delete(traceId);
        }
      } catch (error) {
        console.error(`Error checking trace ID ${traceId}:`, error);
        status = "failed";
        setCompletedTraceIds((prevState) => {
          const updated = new Set(prevState);
          updated.add(traceId); // Mark as completed if failed
          return updated;
        });
        inProgressTraceIds.current.delete(traceId);
      }

      if (status === "in_progress") {
        await new Promise((resolve) => setTimeout(resolve, 30000));
      }
    }
  };

  useEffect(() => {
    const limit = pLimit(10);
    const newTraceIds = traceIdsState.filter(
      (traceId) => !inProgressTraceIds.current.has(traceId)
    );

    newTraceIds.forEach((traceId) => inProgressTraceIds.current.add(traceId));
    const promises = newTraceIds.map((traceId) =>
      limit(() => checkTraceStatus(traceId))
    );

    Promise.all(promises);
  }, [traceIdsState]);

  const downloadableFiles = traceIdResponse.flatMap(
    (response) => response.data?.downloadable_files || []
  );

  const downloadAllFiles = async () => {
    const limit = pLimit(1); // Limit to 1 to download files one by one sequentially

    try {
      for (const response of traceIdResponse) {
        const downloadableFiles = response.data?.downloadable_files || [];

        for (const fileUrl of downloadableFiles) {
          const fileName = fileUrl.split("/").pop(); // Extract file name from URL

          // Construct the download URL
          const apiUrl = `https://a977-119-73-121-234.ngrok-free.app/uploads/${encodeURIComponent(
            fileName
          )}`;

          try {
            // Fetch the file using the API (responseType: 'blob' to handle binary data)
            const fileResponse = await limit(() =>
              axios.get(apiUrl, {
                responseType: "blob", // This is crucial for downloading files
                headers: { "ngrok-skip-browser-warning": "true" },
              })
            );

            if (fileResponse.status === 200) {
              // Create a Blob object from the file data
              const blob = fileResponse.data;

              // Create an object URL for the blob
              const fileURL = URL.createObjectURL(blob);

              // Create an anchor tag to trigger the download
              const link = document.createElement("a");
              link.href = fileURL;
              link.download = fileName; // Set the file name for downloading

              // Append the link to the DOM and simulate a click to start the download
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);

              // Optionally, revoke the URL after the download is triggered
              URL.revokeObjectURL(fileURL);

              toast.success(`Downloaded: ${fileName}`, {
                className: "bg-green-100 text-green-600",
                position: "top-right",
                autoClose: 3000,
                theme: "colored",
                icon: "\uD83D\uDC4C",
              });
            } else {
              throw new Error(`Failed to download: ${fileName}`);
            }
          } catch (error) {
            console.error(`Error downloading file ${fileName}:`, error);
            toast.error(`Failed to download: ${fileName}`, {
              className: "bg-red-100 text-red-600",
              position: "top-right",
              autoClose: 3000,
              theme: "colored",
              icon: "\uD83D\uDEA8",
            });
          }
        }
      }
    } catch (error) {
      console.error("Error during downloading process:", error);
      toast.error("An error occurred while downloading the files.", {
        className: "bg-red-100 text-red-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "\uD83D\uDEA8",
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-4">
        <button
          onClick={handleExecute}
          disabled={loading}
          className="w-full px-4 py-2 bg-blue-500 text-white rounded"
        >
          {loading ? "Executing..." : "Execute"}
        </button>
        {downloadableFiles?.length > 0 ? (
          <button
            onClick={downloadAllFiles}
            disabled={completedTraceIds.size < traceIdsState.length}
            className="w-full px-4 py-2 bg-green-500 text-white rounded"
          >
            <FaDownload className="inline mr-2" />
            Download All Files
          </button>
        ) : null}
      </div>

      <table className="table-auto border-collapse border border-gray-300 w-full text-left mt-4">
        <thead>
          <tr>
            <th className="border border-gray-300 px-4 py-2">Files</th>
            {/* <th className="border border-gray-300 px-4 py-2">Actions</th> */}
          </tr>
        </thead>
        <tbody>
          {downloadableFiles.map((file, index) => (
            <tr key={index}>
              <td className="border border-gray-300 px-4 py-2">
                {file.split("/").pop()}
              </td>
              {/* <td className="border border-gray-300 px-4 py-2">
                <a
                  href={file}
                  download
                  className="text-blue-500 hover:underline flex items-center gap-1"
                >
                  <FaDownload />
                  Download
                </a>
              </td> */}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default SplitPdf;
