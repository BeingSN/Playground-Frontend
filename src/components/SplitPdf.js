import axios from "axios";
import pLimit from "p-limit";
import React, { useContext, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { GlobalStateContext } from "../Context/appContext";
import { ENDPOINTS } from "../apiConfig";
import SplitPdfResults from "./SplitPdfResults";

const SplitPdf = () => {
  const [loading, setLoading] = useState(false);

  const uploadedFiles = useSelector((state) => state?.file?.files);

  const {
    baseUrl,
    selectedSubTab,
    selectedFileForPreview,
    splitPdfApiResponses,
    setSplitApiResponses,
  } = useContext(GlobalStateContext);

  const apiUrl =
    baseUrl?.trim() && baseUrl !== ""
      ? `${baseUrl.trim()}/v2/llm/analyze`
      : ENDPOINTS.SPLITPDFANALYZEURL;

  console.log("splitpdfurl", apiUrl);

  // const handleExecute = async () => {
  //   if (!uploadedFiles || uploadedFiles.length === 0) {
  //     toast.error("Please upload at least one file before executing.", {
  //       className: "bg-red-100 text-red-600",
  //       position: "top-right",
  //       autoClose: 3000,
  //       theme: "colored",
  //       icon: "\uD83D\uDEA8",
  //     });
  //     return;
  //   }

  //   const responses = [];

  //   try {
  //     setLoading(true);

  //     setSplitApiResponses([]);

  //     const limit = pLimit(20);

  //     const uploadPromises = uploadedFiles.map((file, index) =>
  //       limit(async () => {
  //         if (!(file instanceof File)) {
  //           console.error("The file object is not a valid File instance");
  //           return null;
  //         }

  //         const formData = new FormData();
  //         formData.append("file", file);

  //         try {
  //           const response = await axios.post(apiUrl, formData, {
  //             headers: {
  //               Authorization: `Bearer ${process.env.REACT_APP_API_KEY}`,
  //             },
  //             timeout: 30000, // 30 second timeout
  //           });

  //           const result = response.data;
  //           if (result) {
  //             const responseData = {
  //               fileName: file.name,
  //               data: result,
  //               success: true,
  //             };
  //             responses.push(responseData);

  //             // Update state immediately for this file
  //             setSplitApiResponses((prev) => [...prev, responseData]);
  //           }

  //           return result;
  //         } catch (error) {
  //           console.error(`Error for file ${file.name}:`, error.message);
  //           const errorData = {
  //             fileName: file.name,
  //             error: error.message,
  //             success: false,
  //           };
  //           responses.push(errorData);

  //           setSplitApiResponses((prev) => [...prev, errorData]);

  //           return null;
  //         }
  //       })
  //     );

  //     await Promise.allSettled(uploadPromises);

  //     const successfulUploads = responses.filter((r) => r.success).length;
  //     const failedUploads = responses.filter((r) => !r.success).length;

  //     if (successfulUploads > 0 && failedUploads === 0) {
  //       toast.success(
  //         `Successfully processed all ${successfulUploads} file(s)`,
  //         {
  //           className: "bg-green-100 text-green-600",
  //           position: "top-right",
  //           autoClose: 3000,
  //           theme: "colored",
  //           icon: "\uD83D\uDC4C",
  //         }
  //       );
  //     } else if (successfulUploads > 0 && failedUploads > 0) {
  //       toast.warn(
  //         `Processed ${successfulUploads} file(s) successfully, ${failedUploads} failed`,
  //         {
  //           className: "bg-yellow-100 text-yellow-600",
  //           position: "top-right",
  //           autoClose: 5000,
  //           theme: "colored",
  //           icon: "⚠️",
  //         }
  //       );
  //     } else if (failedUploads > 0) {
  //       toast.error(
  //         `Failed to process all ${failedUploads} file(s). Please check your network connection and try again.`,
  //         {
  //           className: "bg-red-100 text-red-600",
  //           position: "top-right",
  //           autoClose: 5000,
  //           theme: "colored",
  //           icon: "\uD83D\uDEA8",
  //         }
  //       );
  //     }
  //   } catch (error) {
  //     console.error("Unexpected error:", error);
  //     toast.error("An unexpected error occurred. Please try again.", {
  //       className: "bg-red-100 text-red-600",
  //       position: "top-right",
  //       autoClose: 3000,
  //       theme: "colored",
  //       icon: "\uD83D\uDEA8",
  //     });
  //   } finally {
  //     setLoading(false);
  //   }
  // };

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

    const BATCH_SIZE = 12;
    const CONCURRENT_LIMIT = 5; // Max concurrent requests per batch
    const responses = [];

    try {
      setLoading(true);
      setSplitApiResponses([]);

      // Split files into batches
      const batches = [];
      for (let i = 0; i < uploadedFiles.length; i += BATCH_SIZE) {
        batches.push(uploadedFiles.slice(i, i + BATCH_SIZE));
      }

      console.log(
        `Processing ${uploadedFiles.length} files in ${batches.length} batches of up to ${BATCH_SIZE} files each`
      );

      // Process each batch sequentially
      for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
        const currentBatch = batches[batchIndex];
        console.log(
          `Processing batch ${batchIndex + 1}/${batches.length} (${
            currentBatch.length
          } files)`
        );

        // Create pLimit for this batch
        const limit = pLimit(CONCURRENT_LIMIT);

        // Process files in current batch with concurrency control
        const batchPromises = currentBatch.map((file, fileIndex) =>
          limit(async () => {
            if (!(file instanceof File)) {
              console.error("The file object is not a valid File instance");
              return null;
            }

            const formData = new FormData();
            formData.append("file", file);

            try {
              const response = await axios.post(apiUrl, formData, {
                headers: {
                  Authorization: `Bearer ${process.env.REACT_APP_API_KEY}`,
                },
                timeout: 60000, // 60 second timeout for large files
              });

              const result = response.data;
              if (result) {
                const responseData = {
                  fileName: file.name,
                  data: result,
                  success: true,
                  batch: batchIndex + 1,
                  fileIndex: fileIndex + 1,
                };
                responses.push(responseData);

                // Update state immediately for this file
                setSplitApiResponses((prev) => [...prev, responseData]);

                console.log(
                  `✅ Batch ${batchIndex + 1}: ${file.name} completed (${
                    fileIndex + 1
                  }/${currentBatch.length})`
                );
              }

              return result;
            } catch (error) {
              console.error(
                `❌ Batch ${batchIndex + 1}: Error for file ${file.name}:`,
                error.message
              );

              const errorData = {
                fileName: file.name,
                error: error.response?.data?.message || error.message,
                status: error.response?.status,
                success: false,
                batch: batchIndex + 1,
                fileIndex: fileIndex + 1,
              };
              responses.push(errorData);
              setSplitApiResponses((prev) => [...prev, errorData]);

              return null;
            }
          })
        );

        // Wait for entire batch to complete
        await Promise.allSettled(batchPromises);

        const batchSuccess = responses.filter(
          (r) => r.batch === batchIndex + 1 && r.success
        ).length;
        const batchFailed = responses.filter(
          (r) => r.batch === batchIndex + 1 && !r.success
        ).length;

        console.log(
          `✅ Batch ${batchIndex + 1}/${
            batches.length
          } completed: ${batchSuccess} success, ${batchFailed} failed`
        );

        // Add delay between batches to be server-friendly
        if (batchIndex < batches.length - 1) {
          console.log(`⏳ Waiting 2 seconds before next batch...`);
          await new Promise((resolve) => setTimeout(resolve, 2000));
        }
      }

      // Final results
      const successfulUploads = responses.filter((r) => r.success).length;
      const failedUploads = responses.filter((r) => !r.success).length;

      console.log(
        `🎉 All batches complete: ${successfulUploads} successful, ${failedUploads} failed`
      );

      // Show appropriate toast based on results
      if (successfulUploads > 0 && failedUploads === 0) {
        toast.success(
          `Successfully processed all ${successfulUploads} file(s) in ${batches.length} batches`,
          {
            className: "bg-green-100 text-green-600",
            position: "top-right",
            autoClose: 3000,
            theme: "colored",
            icon: "\uD83D\uDC4C",
          }
        );
      } else if (successfulUploads > 0 && failedUploads > 0) {
        toast.warn(
          `Processed ${successfulUploads} file(s) successfully, ${failedUploads} failed across ${batches.length} batches`,
          {
            className: "bg-yellow-100 text-yellow-600",
            position: "top-right",
            autoClose: 5000,
            theme: "colored",
            icon: "⚠️",
          }
        );
      } else if (failedUploads > 0) {
        toast.error(
          `Failed to process all ${failedUploads} file(s). Please check your network connection and try again.`,
          {
            className: "bg-red-100 text-red-600",
            position: "top-right",
            autoClose: 5000,
            theme: "colored",
            icon: "\uD83D\uDEA8",
          }
        );
      }

      // Optional: Show summary of failed files
      if (failedUploads > 0) {
        const failedFiles = responses.filter((r) => !r.success);
        console.log(
          "Failed files:",
          failedFiles.map((f) => f.fileName)
        );
      }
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

  return (
    <>
      {selectedSubTab === "Schema" && (
        <div className="space-y-4">
          <div className="space-y-4">
            <button
              onClick={handleExecute}
              disabled={loading}
              className={`${
                loading
                  ? "bg-blue-300 cursor-not-allowed"
                  : "bg-blue-700 hover:bg-blue-600"
              } text-white font-bold py-2 px-4 w-full rounded-md`}
            >
              {loading ? "Executing..." : "Execute"}
            </button>
          </div>
        </div>
      )}

      {selectedSubTab === "Compare" && (
        <SplitPdfResults
          apiResponses={splitPdfApiResponses}
          fileName={selectedFileForPreview}
        />
      )}
    </>
  );
};

export default SplitPdf;
