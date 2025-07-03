import React, { useContext, useEffect } from "react";
import { FiUploadCloud } from "react-icons/fi";
import { useDispatch, useSelector } from "react-redux";
import { setTableFileUpload, setUploadFiles } from "../redux/slice/fileSlice";
import { toast } from "react-toastify";
import { GlobalStateContext } from "../Context/appContext";

const UploadFile = () => {
  const dispatch = useDispatch();
  const uploadedFiles = useSelector((state) => state.file.files);

  const {
    secondaryFiles,
    setSecondaryFiles,
    activeTabName,
    setSelectedSubTab,
    selectedSubTab,
    selectedFileForPreview,
    setselectedFileForPreview,
    setAllPrimaryFiles,
    traceIdsResponse,
    setTraceIdsResponse,
    // compareTabLoading,
  } = useContext(GlobalStateContext);

  console.log("response in vendor", traceIdsResponse);

  // ✅ Automatically reset to Schema when switching to Vendor Identifier or Playground
  useEffect(() => {
    if (
      (activeTabName === "Playground" ||
        activeTabName === "Vendor Identifier" ||
        activeTabName === "Free Form") &&
      selectedSubTab === "Compare"
    ) {
      setSelectedSubTab("Schema");
    }
    // eslint-disable-next-line
  }, [activeTabName]);

  const handlePrimaryFileChange = (event) => {
    const selectedFiles = Array.from(event.target.files);
    event.target.value = null;

    const pdfFiles = selectedFiles.filter(
      (file) => file.type === "application/pdf"
    );
    const imageFiles = selectedFiles.filter((file) =>
      file.type.startsWith("image/")
    );

    const validFiles = [...pdfFiles, ...imageFiles];
    const nonValidFiles = selectedFiles.filter(
      (file) =>
        !file.type.startsWith("image/") && file.type !== "application/pdf"
    );

    if (nonValidFiles.length > 0) {
      toast.error("Only PDF and image files are allowed.");
      return;
    }

    if (validFiles.length === 0) {
      toast.error("Please upload at least one PDF or image file.");
      return;
    }

    // ✅ Use uploadedFiles from Redux instead of local files state
    const newUploadedFiles = [...uploadedFiles, ...validFiles];
    setAllPrimaryFiles(newUploadedFiles);
    dispatch(setUploadFiles(newUploadedFiles));

    const updatedFiles = validFiles.map((file) => ({
      id: Date.now() + Math.random(),
      name: file.name,
      size: file.size,
      type: file.type,
      url: URL.createObjectURL(file),
      source: "primary",
    }));

    // ✅ Get current table files and add new ones
    const currentTableFiles = uploadedFiles.map((file) => ({
      id: file.id || Date.now() + Math.random(),
      name: file.name,
      size: file.size,
      type: file.type,
      url: file.url || URL.createObjectURL(file),
      source: file.source || "primary",
    }));

    dispatch(setTableFileUpload([...currentTableFiles, ...updatedFiles]));
  };

  const handleSecondaryFileChange = (event) => {
    const selectedFiles = Array.from(event.target.files);
    event.target.value = null;

    const allowedExtensions = [".json", ".pdf", ".png", ".jpg", ".jpeg"];

    const validFiles = selectedFiles.filter((file) => {
      const fileExtension = file.name
        .slice(((file.name.lastIndexOf(".") - 1) >>> 0) + 2)
        .toLowerCase();
      return allowedExtensions.includes(`.${fileExtension}`);
    });

    const nonValidFiles = selectedFiles.filter((file) => {
      const fileExtension = file.name
        .slice(((file.name.lastIndexOf(".") - 1) >>> 0) + 2)
        .toLowerCase();
      return !allowedExtensions.includes(`.${fileExtension}`);
    });

    if (nonValidFiles.length > 0) {
      toast.error(
        "Secondary upload only accepts JSON, PDF, PNG, JPG, and JPEG files."
      );
      return;
    }

    if (validFiles.length === 0) {
      toast.error("Please upload at least one valid file.");
      return;
    }

    setSecondaryFiles((prevFiles) => [...prevFiles, ...validFiles]);
  };

  const handleDeleteFile = (fileName) => {
    const filteredFiles = uploadedFiles.filter(
      (file) => file.name !== fileName
    );
    dispatch(setUploadFiles(filteredFiles));
    setAllPrimaryFiles(filteredFiles);

    // Reset selected file if it was the one deleted
    if (selectedFileForPreview?.name === fileName) {
      setselectedFileForPreview(null);
    }

    // Remove the corresponding trace ID from traceIdsResponse
    if (traceIdsResponse) {
      const updatedTraceIds = { ...traceIdsResponse };

      // Find and remove the trace ID associated with this file
      Object.keys(updatedTraceIds).forEach((traceId) => {
        const traceData = updatedTraceIds[traceId];
        if (traceData.files && traceData.files.includes(fileName)) {
          delete updatedTraceIds[traceId];
        }
      });

      // Update the trace IDs response state
      setTraceIdsResponse(updatedTraceIds); // or however you manage this state
    }
  };

  const handleDeleteSecondaryFile = (fileName) => {
    const updatedSecondaryFiles = secondaryFiles.filter(
      (file) => file.name !== fileName
    );
    setSecondaryFiles(updatedSecondaryFiles);
  };

  const handleSchemaClick = () => {
    setSelectedSubTab("Schema");
  };

  const handleCompareClick = () => {
    setSelectedSubTab("Compare");
  };

  // ✅ Hide upload UI and table on Compare tab
  const shouldHideUploadUI = selectedSubTab === "Compare";

  return (
    <>
      {(activeTabName === "Vendor Identifier" ||
        activeTabName === "Free Form" ||
        activeTabName === "Playground") && (
        <div className="flex justify-center space-x-4 mb-6">
          <div className="bg-gray-300 rounded-xl px-3 py-2 inline-block">
            <div className="flex gap-2">
              <button
                onClick={handleSchemaClick}
                // disabled={compareTabLoading}
                className={`px-3 py-1 rounded-md text-xs transition-all duration-200 border ${
                  selectedSubTab === "Schema"
                    ? "bg-white text-gray-900 font-semibold shadow-sm border-gray-300"
                    : "bg-gray-100 text-gray-600 border-transparent hover:bg-gray-200"
                }`}
              >
                Schema
              </button>
              <button
                onClick={handleCompareClick}
                // disabled={compareTabLoading}
                className={`px-3 py-1 rounded-md text-xs transition-all duration-200 border ${
                  selectedSubTab === "Compare"
                    ? "bg-white text-gray-900 font-semibold shadow-sm border-gray-300"
                    : "bg-gray-100 text-gray-600 border-transparent hover:bg-gray-200"
                } `}
              >
                Compare
              </button>
            </div>
          </div>
        </div>
      )}

      {!shouldHideUploadUI && (
        <div className="p-8">
          <div
            className={`flex flex-col lg:flex-row ${
              activeTabName === "Playground"
                ? "lg:justify-between"
                : "lg:justify-center"
            } items-center lg:items-start mb-8 gap-6`}
          >
            {/* Primary Upload Box */}
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 w-full lg:w-96">
              <div className="flex flex-col items-center space-y-4">
                <label htmlFor="file-upload-primary" className="cursor-pointer">
                  <FiUploadCloud className="text-black text-5xl" />
                </label>
                <h2 className="text-black font-bold text-md">
                  Drag & Drop your files here
                </h2>
                <p className="text-xs text-gray-500">
                  (PDF and Images allowed)
                </p>
                <div>
                  <label
                    htmlFor="file-upload-primary"
                    className="cursor-pointer text-sm bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-md"
                  >
                    Browse Files
                  </label>
                  <input
                    id="file-upload-primary"
                    type="file"
                    className="hidden"
                    multiple
                    onChange={handlePrimaryFileChange}
                  />
                </div>
              </div>
            </div>

            {/* Secondary Upload Box */}
            {activeTabName === "Playground" && (
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 w-full lg:w-96">
                <div className="flex flex-col items-center space-y-4">
                  <label
                    htmlFor="file-upload-secondary"
                    className="cursor-pointer"
                  >
                    <FiUploadCloud className="text-black text-5xl" />
                  </label>
                  <h2 className="text-black font-bold text-md">
                    Drag & Drop your Fewshots files here
                  </h2>
                  <p className="text-xs text-gray-500">
                    (PNG, JPEG, JSON, and PDFs allowed)
                  </p>
                  <div>
                    <label
                      htmlFor="file-upload-secondary"
                      className="cursor-pointer text-sm bg-teal-700 hover:bg-green-800 text-white font-bold py-2 px-4 rounded-md"
                    >
                      Browse Files
                    </label>
                    <input
                      id="file-upload-secondary"
                      type="file"
                      className="hidden"
                      multiple
                      onChange={handleSecondaryFileChange}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Primary Files Table */}
          {uploadedFiles.length > 0 && (
            <>
              <h1 className="text-md font-bold">Uploaded Files</h1>
              <div className="overflow-x-auto">
                <table className="table-auto w-full border-collapse border border-gray-300 mt-4">
                  <thead>
                    <tr className="bg-gray-200">
                      <th className="border border-gray-300 px-4 py-2">
                        File Name
                      </th>
                      <th className="border border-gray-300 px-4 py-2">
                        File Size
                      </th>
                      <th className="border border-gray-300 px-4 py-2">
                        File Type
                      </th>
                      <th className="border border-gray-300 px-4 py-2">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  {/* <tbody>
                    {uploadedFiles.map((file, index) => (
                      <tr
                        key={index}
                        onClick={() => setselectedFileForPreview(file)}
                        className="cursor-pointer hover:bg-gray-100 transition"
                      >
                        <td className="border border-gray-300 px-4 py-2">
                          {file.name}
                        </td>
                        <td className="border border-gray-300 px-4 py-2">
                          {(file.size / 1024).toFixed(2)} KB
                        </td>
                        <td className="border border-gray-300 px-4 py-2">
                          {file.type}
                        </td>
                        <td className="border border-gray-300 px-4 py-2">
                          <button
                            className="bg-red-500 text-white px-4 py-1 rounded-md hover:bg-red-700"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteFile(file.name);
                            }}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody> */}
                  <tbody>
                    {uploadedFiles.map((file, index) => (
                      <tr
                        key={index}
                        onClick={() => setselectedFileForPreview(file)}
                        className={`cursor-pointer transition ${
                          index % 2 === 0
                            ? "bg-white hover:bg-gray-100"
                            : "bg-gray-50 hover:bg-gray-100"
                        }`}
                      >
                        <td className="border border-gray-300 px-3 py-2 text-sm text-gray-800">
                          {file.name}
                        </td>
                        <td className="border border-gray-300 px-3 py-2 text-sm text-gray-800">
                          {(file.size / 1024).toFixed(2)} KB
                        </td>
                        <td className="border border-gray-300 px-3 py-2 text-sm text-gray-800">
                          {file.type}
                        </td>
                        <td className="border border-gray-300 px-3 py-2 text-sm">
                          <button
                            className="flex items-center gap-1 bg-red-500 text-white px-3 py-1.5 rounded-md hover:bg-red-600 transition shadow-sm ring-1 ring-red-300"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteFile(file.name);
                            }}
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              className="h-4 w-4"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M6 18L18 6M6 6l12 12"
                              />
                            </svg>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* Secondary Files Table */}
          {secondaryFiles?.length > 0 && (
            <div className="mt-8">
              <h1 className="text-md font-bold text-gray-800">
                Fewshots Uploaded Files
              </h1>
              <div className="overflow-x-auto">
                <table className="table-auto w-full border-collapse border border-gray-300 mt-4">
                  <thead>
                    <tr className="bg-gray-200 text-gray-700 text-sm">
                      <th className="border border-gray-300 px-4 py-2">
                        File Name
                      </th>
                      <th className="border border-gray-300 px-4 py-2">
                        File Size
                      </th>
                      <th className="border border-gray-300 px-4 py-2">
                        File Type
                      </th>
                      <th className="border border-gray-300 px-4 py-2">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {secondaryFiles.map((file, index) => (
                      <tr
                        key={file.name}
                        className={`text-center transition ${
                          index % 2 === 0
                            ? "bg-white hover:bg-gray-100"
                            : "bg-gray-50 hover:bg-gray-100"
                        }`}
                      >
                        <td className="border border-gray-300 px-3 py-2 text-sm text-gray-800">
                          {file.name}
                        </td>
                        <td className="border border-gray-300 px-3 py-2 text-sm text-gray-800">
                          {(file.size / 1024).toFixed(2)} KB
                        </td>
                        <td className="border border-gray-300 px-3 py-2 text-sm text-gray-800">
                          {file.type}
                        </td>
                        <td className="border border-gray-300 px-3 py-2 text-sm">
                          <button
                            className="flex items-center justify-center gap-1 bg-red-500 text-white px-3 py-1.5 rounded-md hover:bg-red-600 transition shadow-sm ring-1 ring-red-300"
                            onClick={() => handleDeleteSecondaryFile(file.name)}
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              className="h-4 w-4"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M6 18L18 6M6 6l12 12"
                              />
                            </svg>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
};

export default UploadFile;
