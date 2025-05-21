import React, { useContext } from "react";
import { GlobalStateContext } from "../../Context/appContext";

const CustomUrl = ({
  baseUrl,
  setBaseUrl,
  setIsCustomUrlModal,
  isCustomUrlModal,
  closeCustomModal,
}) => {
  const { apiKey, setApiKey } = useContext(GlobalStateContext);
  console.log("apiKey", apiKey);

  return (
    <>
      {/* Modal */}
      {isCustomUrlModal && (
        <div
          className="fixed inset-0 bg-gray-500 bg-opacity-50 flex justify-center items-center z-50"
          onClick={closeCustomModal}
        >
          <div
            className="bg-white rounded-md shadow-lg p-6 w-[600px] h-72 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between mb-4">
              <h2 className="text-lg font-semibold">Custom API URL</h2>
              <button
                onClick={closeCustomModal}
                className="text-2xl text-red-500 hover:text-gray-700"
              >
                &times;
              </button>
            </div>

            {/* Input Fields */}
            <div className="flex flex-col gap-4">
              <div className="flex flex-col">
                <label
                  htmlFor="baseUrl"
                  className="mb-1 font-medium text-gray-700"
                >
                  API Base URL
                </label>
                <input
                  id="baseUrl"
                  type="text"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder="Enter API Base URL"
                  className="border p-2 rounded w-full"
                />
              </div>

              <div className="flex flex-col">
                <label
                  htmlFor="apiKey"
                  className="mb-1 font-medium text-gray-700"
                >
                  API Key
                </label>
                <input
                  id="apiKey"
                  type="text"
                  value={apiKey}
                  name="apiKey"
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="Enter API Key"
                  className="border p-2 rounded w-full"
                />
              </div>
            </div>

            {/* Buttons fixed at bottom */}
            <div className="mt-auto pt-4 flex justify-between gap-2">
              <button
                onClick={closeCustomModal}
                className="px-8 py-2 font-semibold rounded-md bg-blue-500 text-white hover:bg-blue-600"
              >
                Close
              </button>
              <button
                onClick={() => {
                  console.log("Saved base URL:", baseUrl);
                  closeCustomModal();
                }}
                className="px-8 py-2 bg-teal-700 hover:bg-green-800 text-white font-semibold rounded-md"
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
