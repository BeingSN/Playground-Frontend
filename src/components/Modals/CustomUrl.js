import React, { useContext } from "react";
import { GlobalStateContext } from "../../Context/appContext";
import { FiX } from "react-icons/fi";

const CustomUrl = ({
  baseUrl,
  setBaseUrl,
  setIsCustomUrlModal,
  isCustomUrlModal,
  closeCustomModal,
}) => {
  const { apiKey, setApiKey } = useContext(GlobalStateContext);

  return (
    <>
      {isCustomUrlModal && (
        <>
          {/* Backdrop with blur effect */}
          <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm  z-40" />

          {/* Modal container */}
          <div
            className="fixed inset-0 flex justify-center items-center z-50 transition-all duration-300"
            onClick={closeCustomModal}
          >
            <div
              className="bg-white rounded-2xl shadow-2xl p-8 w-[90%] max-w-xl h-auto animate-fadeIn flex flex-col gap-6"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex justify-between items-center border-b pb-4">
                <h2 className="text-xl font-semibold text-gray-800">
                  Custom API URL
                </h2>
                <button
                  onClick={closeCustomModal}
                  className="text-gray-500 hover:text-red-500 transition"
                >
                  <FiX className="w-6 h-6" />
                </button>
              </div>

              {/* Input Fields */}
              <div className="flex flex-col gap-5">
                <div className="flex flex-col">
                  <label
                    htmlFor="baseUrl"
                    className="mb-1 text-sm font-medium text-gray-700"
                  >
                    API Base URL
                  </label>
                  <input
                    id="baseUrl"
                    type="text"
                    value={baseUrl}
                    onChange={(e) => setBaseUrl(e.target.value)}
                    placeholder="https://api.example.com"
                    className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                  />
                </div>

                <div className="flex flex-col">
                  <label
                    htmlFor="apiKey"
                    className="mb-1 text-sm font-medium text-gray-700"
                  >
                    API Key
                  </label>
                  <input
                    id="apiKey"
                    type="text"
                    value={apiKey}
                    name="apiKey"
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="Enter your API key"
                    className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                  />
                </div>
              </div>

              {/* Buttons */}
              <div className="flex justify-between gap-4 pt-4 border-t">
                <button
                  onClick={closeCustomModal}
                  className="px-5 py-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100 transition font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    console.log("Saved base URL:", baseUrl);
                    closeCustomModal();
                  }}
                  className={`min-w-[120px] px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 shadow-sm ${"bg-indigo-600 hover:bg-indigo-700 text-white hover:shadow-md"}`}
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
};

export default CustomUrl;
