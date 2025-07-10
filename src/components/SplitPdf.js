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
  const [apiResponses, setApiResponses] = useState([]);
  console.log("api response", apiResponses);

  const uploadedFiles = useSelector((state) => state?.file?.files);

  const { baseUrl, selectedSubTab, selectedFileForPreview } =
    useContext(GlobalStateContext);

  const apiUrl =
    baseUrl?.trim() && baseUrl !== ""
      ? `${baseUrl.trim()}/v2/llm/analyze`
      : ENDPOINTS.SPLITPDFANALYZEURL;

  console.log("splitpdfurl", apiUrl);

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

    const responses = [];

    try {
      setLoading(true);

      setApiResponses([]);

      const limit = pLimit(20);

      const uploadPromises = uploadedFiles.map((file, index) =>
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
                Authorization:
                  "Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm",
              },
              timeout: 30000, // 30 second timeout
            });

            const result = response.data;
            if (result) {
              const responseData = {
                fileName: file.name,
                data: result,
                success: true,
              };
              responses.push(responseData);

              // Update state immediately for this file
              setApiResponses((prev) => [...prev, responseData]);
            }

            return result;
          } catch (error) {
            console.error(`Error for file ${file.name}:`, error.message);
            const errorData = {
              fileName: file.name,
              error: error.message,
              success: false,
            };
            responses.push(errorData);

            setApiResponses((prev) => [...prev, errorData]);

            return null;
          }
        })
      );

      await Promise.allSettled(uploadPromises);

      const successfulUploads = responses.filter((r) => r.success).length;
      const failedUploads = responses.filter((r) => !r.success).length;

      if (successfulUploads > 0 && failedUploads === 0) {
        toast.success(
          `Successfully processed all ${successfulUploads} file(s)`,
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
          `Processed ${successfulUploads} file(s) successfully, ${failedUploads} failed`,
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
          apiResponses={apiResponses}
          fileName={selectedFileForPreview}
        />
      )}
    </>
  );
};

export default SplitPdf;
