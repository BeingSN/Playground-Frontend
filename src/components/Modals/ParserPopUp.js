import React from "react";

const ParserPopUp = ({
  parserIdModal,
  parserId,
  setParserId,
  handleCreateParsers,
  items,
  setItemState,
  setParserIdModal,
  isSubmitting,
  setIsSubmitting,
  itemState,
}) => {
  console.log("items in popup", items);
  console.log(itemState);
  // const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault(); // Prevent page reload

    if (!parserId.trim()) {
      alert("Parser ID is required.");
      return;
    }

    setIsSubmitting(true); // Disable button while processing

    try {
      await handleCreateParsers(items, setItemState);
      setParserId(""); // Clear Parser ID input
      setItemState([]); // Reset items after success
      setParserIdModal(false); // Close modal after success
    } catch (error) {
      console.error("Error creating parsers:", error);
    } finally {
      setIsSubmitting(false); // Re-enable button after processing
    }
  };

  return (
    <>
      {parserIdModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50 px-4">
          <div className="bg-white p-6 rounded-xl shadow-2xl max-w-md w-full relative">
            <h3 className="text-md font-semibold mb-6 text-center text-black">
              Enter Parser ID
            </h3>
            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label
                  htmlFor="parserId"
                  className="block mb-2 text-sm font-medium text-gray-700"
                >
                  Parser ID:
                </label>
                <input
                  id="parserId"
                  type="number"
                  value={parserId}
                  onChange={(e) => setParserId(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter Parser ID"
                  disabled={isSubmitting}
                />
              </div>

              <div className="flex justify-between gap-4 mt-6">
                <button
                  type="button"
                  onClick={() => setParserIdModal(false)}
                  className="w-full bg-gray-500 text-white py-2 px-4 rounded-md hover:bg-gray-600 transition"
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Processing..." : "Create Prompts"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default ParserPopUp;
