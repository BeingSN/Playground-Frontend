import React from "react";
import { useSelector, useDispatch } from "react-redux";
// import { deleteFile } from "../redux/slice/fileSlice"; // Make sure you have a deleteFile action to remove a file from Redux

const UploadedFiles = () => {
  const uploadedFiles = useSelector((state) => state.file.files);
  console.log("files", uploadedFiles);

  // Handle file deletion (Uncomment when action is available)
  const handleDelete = (index) => {
    // api call
  };

  return (
    <div className="bg-[#1f1f1f] text-white w-[600px] p-8 rounded-lg shadow-lg">
      <h3 className="text-gray-200 font-semibold mb-6 text-center text-xl">
        Uploaded Files ({uploadedFiles.length})
      </h3>
      <ul className="space-y-4 max-h-80 overflow-y-auto px-4 py-2">
        {/* Added padding to the container */}
        {uploadedFiles.map((file, index) => (
          <li
            key={index}
            className="flex justify-between items-center bg-[#2e2e2e] text-white p-4 rounded-lg shadow-md transition duration-200 ease-in-out hover:bg-[#3d3d3d] hover:scale-105"
          >
            <span className="font-medium text-sm truncate">{file.name}</span>
            {/* Delete Button */}
            <button
              onClick={() => handleDelete(index)}
              className="bg-red-500 text-white px-4 py-2 rounded-md font-semibold transition duration-200 ease-in-out transform hover:bg-red-700"
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default UploadedFiles;
