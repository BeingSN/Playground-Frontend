import React, { useState } from "react";
import { FiUploadCloud } from "react-icons/fi";
import { useDispatch } from "react-redux";
import { setUploadFiles } from "../redux/slice/fileSlice";

const UploadFile = () => {
  const [files, setFiles] = useState([]);
  const dispatch = useDispatch();

  const handleFileChange = (event) => {
    const selectedFiles = Array.from(event.target.files);

    // Limit the total number of files
    if (selectedFiles.length + files.length > 50) {
      alert("You can only upload up to 50 files!");
    } else {
      // Process selected files
      const updatedFiles = selectedFiles.map((file) => ({
        name: file.name,
        size: file.size,
        type: file.type,
        // You can store the file URL if needed
        url: URL.createObjectURL(file),
      }));

      setFiles([...files, ...updatedFiles]); // Update local state
      dispatch(setUploadFiles([...files, ...updatedFiles])); // Dispatch the updated file metadata to Redux
    }
  };

  return (
    <div className="flex justify-center items-center">
      <div className="border-gray-300 rounded-lg p-8 w-96 text-white shadow-md">
        <div className="flex flex-col justify items-center space-y-4">
          <label htmlFor="file-upload" className="cursor-pointer">
            <FiUploadCloud className="text-black text-5xl" />
          </label>
          <h2 className="text-black font-bold text-lg">
            Drag & Drop your files here
          </h2>
          <p className="text-sm  text-gray-500">or</p>
          <div className="">
            <label
              htmlFor="file-upload"
              className="cursor-pointer text-sm  bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-md"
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
  );
};

export default UploadFile;
