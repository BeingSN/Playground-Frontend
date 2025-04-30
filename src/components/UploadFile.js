import React, { useContext, useState } from "react";
import { FiUploadCloud } from "react-icons/fi";
import { useDispatch, useSelector } from "react-redux";
import { setTableFileUpload, setUploadFiles } from "../redux/slice/fileSlice";
import { toast } from "react-toastify";
import { GlobalStateContext } from "../Context/appContext";

const UploadFile = () => {
  const [files, setFiles] = useState([]);
  const dispatch = useDispatch();
  const uploadedFiles = useSelector((state) => state.file.files);
  console.log("files", uploadedFiles);
  const { secondaryFiles, setSecondaryFiles, activeTabName } =
    useContext(GlobalStateContext);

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

    setFiles([...files, ...validFiles]);
    dispatch(setUploadFiles([...files, ...validFiles]));

    const updatedFiles = validFiles.map((file) => ({
      id: Date.now() + Math.random(),
      name: file.name,
      size: file.size,
      type: file.type,
      url: URL.createObjectURL(file),
      source: "primary",
    }));

    dispatch(setTableFileUpload([...files, ...updatedFiles]));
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

    const nonValidFiles = selectedFiles.filter(
      (file) =>
        !allowedExtensions.includes(
          `.${file.name
            .slice(((file.name.lastIndexOf(".") - 1) >>> 0) + 2)
            .toLowerCase()}`
        )
    );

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

    const updatedFiles = validFiles.map((file) => {
      return file;
    });

    setSecondaryFiles((prevFiles) => [...prevFiles, ...updatedFiles]);
  };

  const handleDeleteFile = (id) => {
    const filteredFiles = uploadedFiles.filter((file) => file.name !== id);
    setFiles(filteredFiles);
    dispatch(setUploadFiles(filteredFiles));
  };

  const handleDeleteSecondaryFile = (fileName) => {
    const updatedSecondaryFiles = secondaryFiles.filter(
      (file) => file.name !== fileName
    );
    setSecondaryFiles(updatedSecondaryFiles);
  };

  return (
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
            <p className="text-xs text-gray-500">(PDF and Images allowed)</p>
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
              <label htmlFor="file-upload-secondary" className="cursor-pointer">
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

      {/* Files Table */}
      <div>
        <h1 className="text-md font-bold">Uploaded Files</h1>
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
                {uploadedFiles.map((file) => (
                  <tr key={file.id} className="text-center">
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
                        onClick={() => handleDeleteFile(file.name)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-500 mt-4">No files uploaded yet.</p>
        )}
      </div>

      {/* Secondary Files Table */}
      {activeTabName === "Playground" && secondaryFiles?.length > 0 && (
        <div className="mt-8">
          <h1 className="text-md font-bold">Fewshots Uploaded Files</h1>
          {secondaryFiles.length > 0 ? (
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
                <tbody>
                  {secondaryFiles.map((file) => (
                    <tr key={file.id} className="text-center">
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
                          onClick={() => handleDeleteSecondaryFile(file.name)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-gray-500 mt-4">No files uploaded yet.</p>
          )}
        </div>
      )}
    </div>
  );
};

export default UploadFile;
