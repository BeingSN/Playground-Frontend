import React, { useState } from "react";
import { FiUploadCloud } from "react-icons/fi";
import { useDispatch, useSelector } from "react-redux";
import { setTableFileUpload, setUploadFiles } from "../redux/slice/fileSlice";
import { toast } from "react-toastify";

const UploadFile = () => {
  const [files, setFiles] = useState([]);
  console.log("files", files);
  const dispatch = useDispatch();

  // const handleFileChange = (event) => {
  //   const selectedFiles = Array.from(event.target.files);

  //   // Limit the total number of files
  //   if (selectedFiles.length + files.length > 50) {
  //     alert("You can only upload up to 50 files!");
  //   } else {
  //     setFiles([...files, ...selectedFiles]); // Update local state
  //     dispatch(setUploadFiles([...files, ...selectedFiles])); // Dispatch the updated file metadata to Redux

  //     const updatedFiles = selectedFiles.map((file) => ({
  //       id: Date.now() + Math.random(), // Unique identifier
  //       name: file.name,
  //       size: file.size,
  //       type: file.type,
  //       url: URL.createObjectURL(file),
  //     }));
  //     dispatch(setTableFileUpload([...files, ...updatedFiles]));
  //   }
  // };

  // for stopping if files are pdf or other than them.
  const handleFileChange = (event) => {
    const selectedFiles = Array.from(event.target.files);

    // Reset the file input value
    event.target.value = null;

    // Separate PDF files and image files (JPEG, PNG, etc.)
    const pdfFiles = selectedFiles.filter(
      (file) => file.type === "application/pdf"
    );
    const imageFiles = selectedFiles.filter(
      (file) => file.type.startsWith("image/") // Matches any image file type (jpeg, png, etc.)
    );

    // Combine both PDF and image files into one array
    const validFiles = [...pdfFiles, ...imageFiles];
    const nonValidFiles = selectedFiles.filter(
      (file) =>
        !file.type.startsWith("image/") && file.type !== "application/pdf"
    );

    // If there are non-valid files, show a toast error and return early to stop further processing
    if (nonValidFiles.length > 0) {
      toast.error("Only PDF and image files are allowed.");
      return; // Stop the function execution if there are non-valid files
    }

    // If no valid files are selected, show a toast error and return early to stop further processing
    if (validFiles.length === 0) {
      toast.error("Please upload at least one PDF or image file.");
      return; // Stop the function execution if no valid files are selected
    }

    // Update local state with valid files (PDF and images)
    setFiles([...files, ...validFiles]);
    dispatch(setUploadFiles([...files, ...validFiles])); // Dispatch valid file metadata to Redux

    const updatedFiles = validFiles.map((file) => ({
      id: Date.now() + Math.random(), // Unique identifier
      name: file.name,
      size: file.size,
      type: file.type,
      url: URL.createObjectURL(file),
    }));

    dispatch(setTableFileUpload([...files, ...updatedFiles])); // Dispatch the updated valid file metadata to Redux
  };

  // for filtering on runtime b/w pdf and other files (pdf will proceed automatically)
  // const handleFileChange = (event) => {
  //   const selectedFiles = Array.from(event.target.files);

  //   // Reset the file input value
  //   event.target.value = null;

  //   // Separate PDF files and other files
  //   const pdfFiles = selectedFiles.filter(
  //     (file) => file.type === "application/pdf"
  //   );
  //   const nonPdfFiles = selectedFiles.filter(
  //     (file) => file.type !== "application/pdf"
  //   );

  //   // If there are non-PDF files, show a toast error
  //   if (nonPdfFiles.length > 0) {
  //     toast.error("Only PDF files are allowed.");
  //   }

  //   // Update local state with PDF files only
  //   setFiles([...files, ...pdfFiles]);
  //   dispatch(setUploadFiles([...files, ...pdfFiles])); // Dispatch PDF file metadata to Redux

  //   const updatedFiles = pdfFiles.map((file) => ({
  //     id: Date.now() + Math.random(), // Unique identifier
  //     name: file.name,
  //     size: file.size,
  //     type: file.type,
  //     url: URL.createObjectURL(file),
  //   }));

  //   dispatch(setTableFileUpload([...files, ...updatedFiles])); // Dispatch the updated PDF file metadata to Redux
  // };

  const uploadedFiles = useSelector((state) => state.file.files);

  // const tableFiles = useSelector((state) => state.file.tableFiles);

  const handleDeleteFile = (id) => {
    const filteredFiles = uploadedFiles.filter((file) => file.name !== id);
    setFiles(filteredFiles); // Update local state
    dispatch(setUploadFiles(filteredFiles)); // Update Redux state
  };

  // const truncateFileName = (fileName) => {
  //   const MAX_LENGTH = 30;
  //   if (!fileName) return "";

  //   if (fileName.length > MAX_LENGTH) {
  //     const truncatedName = fileName.substring(0, MAX_LENGTH) + "...";
  //     return (
  //       <>
  //         <span
  //           data-tooltip-id="fileNameTooltip"
  //           data-tooltip-content={fileName}
  //         >
  //           {truncatedName}
  //         </span>
  //         <Tooltip
  //           id="fileNameTooltip"
  //           style={{
  //             fontSize: "10px", // Adjust this value for smaller text
  //           }}
  //         />
  //       </>
  //     );
  //   }

  //   return fileName;
  // };

  return (
    <>
      <div className="flex flex-col justify-center items-center">
        <div className="border-gray-300 rounded-lg p-8 w-96 text-white shadow-md">
          <div className="flex flex-col justify items-center space-y-4">
            <label htmlFor="file-upload" className="cursor-pointer">
              <FiUploadCloud className="text-black text-5xl" />
            </label>
            <h2 className="text-black font-bold text-lg">
              Drag & Drop your files here
            </h2>
            <p className="text-sm text-gray-500">or</p>
            <div>
              <label
                htmlFor="file-upload"
                className="cursor-pointer text-sm bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-md"
              >
                Browse Files
              </label>
              <input
                id="file-upload"
                type="file"
                className="hidden"
                multiple
                onChange={handleFileChange}
              />
            </div>
          </div>
        </div>
      </div>
      <div className="p-8">
        <h1 className="text-lg font-bold">Uploaded Files</h1>
        {uploadedFiles.length > 0 ? (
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
                  <th className="border border-gray-300 px-4 py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {uploadedFiles?.length > 0
                  ? uploadedFiles.map((file) => (
                      <tr key={file.id} className="text-center">
                        <td className="border border-gray-300 px-4 py-2">
                          <div className="w-full max-w-[500px] break-words overflow-wrap break-word whitespace-normal">
                            {file.name}
                          </div>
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
                            onClick={() => handleDeleteFile(file.name)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  : "No files"}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-500 mt-4">No files uploaded yet.</p>
        )}
      </div>
    </>
  );
};

export default UploadFile;
