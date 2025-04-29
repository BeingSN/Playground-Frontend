import React from "react";
import { FaCog } from "react-icons/fa";

const CustomUrl = ({
  baseUrl,
  setBaseUrl,
  setIsCustomUrlModal,
  isCustomUrlModal,
  closeCustomModal,
}) => {
  return (
    <>
      <div onClick={(e) => e.stopPropagation()} className="relative group">
        <FaCog
          className="text-2xl text-gray-500 cursor-pointer hover:text-gray-700"
          onClick={(e) => {
            e.stopPropagation();
            setIsCustomUrlModal(true);
          }}
        />
        <span className="absolute -top-8 left-1/2 -translate-x-1/2 scale-0 group-hover:scale-100 transition-transform bg-black text-white text-xs px-2 py-1 rounded-md whitespace-nowrap z-10">
          Custom URL Config
        </span>
      </div>

      {/* Modal */}
      {isCustomUrlModal && (
        <div
          className="fixed inset-0 bg-gray-500 bg-opacity-50 flex justify-center items-center z-50"
          onClick={closeCustomModal}
        >
          <div
            className="bg-white rounded-md shadow-lg p-6 w-[600px] h-52 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between mb-4">
              <h2 className="text-lg font-semibold">Custom Api Url</h2>
              <button
                onClick={closeCustomModal}
                className="text-2xl text-red-500  hover:text-gray-700"
              >
                &times;
              </button>
            </div>

            {/* Input Field */}
            <input
              type="text"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="Enter API Base URL"
              className="border p-2 rounded w-full"
            />

            {/* Buttons fixed at bottom */}
            <div className="mt-auto pt-4 flex justify-between gap-2">
              <button
                onClick={closeCustomModal}
                className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
              >
                Close
              </button>
              <button
                onClick={() => {
                  console.log("Saved base URL:", baseUrl);
                  closeCustomModal();
                }}
                className="px-4 py-2 bg-green-800 text-white rounded hover:bg-green-600"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default CustomUrl;
