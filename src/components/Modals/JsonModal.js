import React, { useEffect } from "react";
import ReactJson from "react-json-view";
import { RxCross2 } from "react-icons/rx";

const JsonModal = ({ isOpen, closeModal, data, file }) => {
  // Close modal when clicking outside
  useEffect(() => {
    const handleOutsideClick = (e) => {
      // Check if the click is outside the modal content
      if (e.target.classList.contains("modal-backdrop")) {
        closeModal();
      }
    };

    // Only add the event listener if the modal is open
    if (isOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
    }

    // Clean up the event listener when the modal is closed
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [isOpen, closeModal]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 modal-backdrop"
      // The "modal-backdrop" class is used for detecting clicks outside
    >
      <div className="bg-white p-6 rounded-md shadow-lg w-3/4 max-w-4xl">
        <div className="flex justify-between items-center">
          <h2
            className={`font-bold ${file.length > 20 ? "text-xl" : "text-sm"}`}
          >
            JSON Data for{" "}
            <span className={file.length > 20 ? "text-xl" : "text-md"}>
              {file}
            </span>
          </h2>

          <button
            onClick={closeModal}
            className="p-2 rounded hover:bg-gray-100 focus:ring focus:ring-blue-300"
            aria-label="Close modal"
          >
            <RxCross2 className="text-2xl" />
          </button>
        </div>
        <div className="mt-4 max-h-[600px] overflow-auto">
          <ReactJson
            src={data} // Dynamic JSON data
            theme="monokai" // Customize the theme as needed
            collapsed={false}
            displayDataTypes={false}
            displayObjectSize={false}
            iconStyle="circle"
          />
        </div>
      </div>
    </div>
  );
};

export default JsonModal;
