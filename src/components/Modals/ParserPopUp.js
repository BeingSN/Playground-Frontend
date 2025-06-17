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
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg max-w-lg w-full">
            <h3 className="text-xl font-semibold mb-4">Enter Parser ID</h3>
            <form onSubmit={handleSubmit}>
              <label className="block mb-2 text-gray-700">Parser ID:</label>
              <input
                type="number"
                value={parserId}
                onChange={(e) => setParserId(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md"
                placeholder="Enter parser ID"
                disabled={isSubmitting}
              />
              <div className="mt-4 flex justify-between">
                <button
                  type="button"
                  onClick={() => setParserIdModal(false)}
                  className="bg-gray-500 text-white px-4 py-2 rounded-md"
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-500 text-white px-4 py-2 rounded-md"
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
