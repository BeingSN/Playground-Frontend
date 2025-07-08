import React, { useState } from "react";
import { DragDropContext, Droppable, Draggable } from "react-beautiful-dnd";
import { RiDragMove2Line } from "react-icons/ri";
import { toast } from "react-toastify";

const BrowserUse = () => {
  const [prompts, setPrompts] = useState([
    { prompt: "", prompt_order: 0, use_case: "" },
  ]);
  const [loading, setLoading] = useState(false);

  const API_BASE_URL =
    window._env_?.REACT_APP_API_PARSER_AUTOMATION_ENDPOINT ||
    process.env.REACT_APP_API_PARSER_AUTOMATION_ENDPOINT;

  console.log("baseurl", API_BASE_URL);

  const handleChange = (index, field, value) => {
    const updated = [...prompts];
    // Convert prompt_order to number if it's the prompt_order field
    if (field === "prompt_order") {
      // Handle empty string, keep as empty
      if (value === "") {
        updated[index][field] = "";
      } else {
        // Convert to number, allowing 0 and negative values
        const numValue = Number(value);
        // Only set if it's a valid number (including 0 and negatives)
        if (!isNaN(numValue)) {
          updated[index][field] = numValue;
        } else {
          // Keep the previous value if conversion fails
          return;
        }
      }
    } else {
      updated[index][field] = value;
    }
    setPrompts(updated);
  };

  const handleAddRow = () => {
    // Find the highest prompt_order value and add 1
    const maxOrder = Math.max(...prompts.map((p) => p.prompt_order || 0));
    const nextOrder = maxOrder + 1;

    setPrompts([
      ...prompts,
      { prompt: "", prompt_order: nextOrder, use_case: "" },
    ]);
  };

  // Filter prompts that have content to be sent to server
  const getPromptsToSend = () => {
    return prompts.filter((prompt) => {
      // Only send if it has content
      return (
        prompt.prompt.trim() !== "" ||
        prompt.prompt_order !== "" ||
        prompt.use_case.trim() !== ""
      );
    });
  };

  const handleCreatePrompts = async () => {
    try {
      setLoading(true);
      const promptsToSend = getPromptsToSend();

      if (promptsToSend.length === 0) {
        toast.info("No content to save. Please fill in at least one field.");
        return;
      }

      console.log("📤 Sending prompts to server:", promptsToSend);

      const response = await fetch(`${API_BASE_URL}/insert-browserPrompts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompts: promptsToSend,
        }),
      });

      if (response?.status === 201) {
        toast.success("Data inserted successfully.");
      }

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      // Reset form after successful creation
      // setPrompts([{ prompt: "", prompt_order: 1, use_case: "" }]);
    } catch (error) {
      console.error("❌ Failed to insert prompts:", error.message);
      toast.error("Failed to save prompts");
    } finally {
      setLoading(false);
    }
  };

  // Remove locally (red minus button)
  const handleRemoveLocalRow = (index) => {
    const updated = prompts.filter((_, i) => i !== index);
    // Ensure at least one row remains
    if (updated.length === 0) {
      setPrompts([{ prompt: "", prompt_order: 0, use_case: "" }]); // Changed from 1 to 0
    } else {
      // Automatically adjust prompt_order values after removal
      const reorderedPrompts = updated.map((prompt, idx) => ({
        ...prompt,
        prompt_order: idx, // Changed from idx + 1 to idx (starts from 0)
      }));
      setPrompts(reorderedPrompts);
    }
  };

  const handleDragEnd = (result) => {
    if (!result.destination) return;
    const reordered = Array.from(prompts);
    const [removed] = reordered.splice(result.source.index, 1);
    reordered.splice(result.destination.index, 0, removed);
    setPrompts(reordered);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-3">
      <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-[95vw] mx-auto">
        <h1 className="text-xl font-semibold text-center mb-6 text-gray-800 tracking-tight">
          Create Browser Use Prompts
        </h1>

        <DragDropContext onDragEnd={handleDragEnd}>
          <Droppable droppableId="prompts">
            {(provided) => (
              <div className="overflow-x-auto mb-4">
                <table
                  className="w-full border border-gray-300 rounded-lg overflow-hidden shadow-sm"
                  style={{ tableLayout: "fixed" }}
                  {...provided.droppableProps}
                  ref={provided.innerRef}
                >
                  <thead className="bg-gradient-to-r from-gray-100 to-gray-200">
                    <tr>
                      <th
                        className="px-2 py-3 border-b text-center"
                        style={{ width: "50px" }}
                      >
                        <span className="text-xs font-semibold text-gray-600">
                          Remove
                        </span>
                      </th>
                      <th
                        className="px-2 py-3 border-b text-center"
                        style={{ width: "50px" }}
                      >
                        <span className="text-xs font-semibold text-gray-600">
                          Drag
                        </span>
                      </th>
                      <th
                        className="px-4 py-3 border-b text-center"
                        style={{ width: "450px" }}
                      >
                        <span className="text-sm font-semibold  text-gray-700">
                          Use Case
                        </span>
                      </th>
                      <th
                        className="text-center px-4 py-3 border-b"
                        style={{ width: "auto" }}
                      >
                        <span className="text-sm font-semibold text-gray-700">
                          Prompt
                        </span>
                      </th>
                      <th
                        className=" text-center px-4 py-3 border-b"
                        style={{ width: "130px" }}
                      >
                        <span className="text-sm font-semibold text-gray-700">
                          Order
                        </span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {prompts.map((row, index) => (
                      <Draggable
                        key={index}
                        draggableId={`prompt-${index}`}
                        index={index}
                      >
                        {(provided) => (
                          <tr
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            className="hover:bg-gray-50 transition-colors duration-150"
                          >
                            {/* Red Minus Button for local remove */}
                            <td
                              className="px-2 py-3 text-center border-b align-top"
                              style={{ width: "50px" }}
                            >
                              <button
                                onClick={() => handleRemoveLocalRow(index)}
                                className="bg-red-500 hover:bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center font-bold transition-all duration-200 shadow-sm hover:shadow-md transform hover:scale-105"
                                title="Remove row locally"
                              >
                                <span className="text-xs leading-none">−</span>
                              </button>
                            </td>

                            {/* Drag Handle */}
                            <td
                              {...provided.dragHandleProps}
                              className="px-2 py-3 text-gray-400 cursor-move text-center border-b align-top"
                              style={{ width: "50px" }}
                            >
                              <RiDragMove2Line className="text-lg hover:text-gray-600 transition-colors" />
                            </td>

                            {/* Use Case Column */}
                            <td
                              className="px-4 py-3 border-b align-top"
                              style={{ width: "450px" }}
                            >
                              <textarea
                                value={row.use_case || ""}
                                onChange={(e) =>
                                  handleChange(
                                    index,
                                    "use_case",
                                    e.target.value
                                  )
                                }
                                placeholder="Enter use case..."
                                className="w-full min-h-[40px] px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 placeholder-gray-400 resize-y"
                                rows="1"
                                style={{
                                  maxWidth: "100%",
                                  boxSizing: "border-box",
                                }}
                              />
                            </td>

                            {/* Prompt Column */}
                            <td
                              className="px-4 py-3 border-b align-top"
                              style={{ width: "auto" }}
                            >
                              <textarea
                                value={row.prompt}
                                onChange={(e) =>
                                  handleChange(index, "prompt", e.target.value)
                                }
                                placeholder="Enter your prompt here..."
                                className="w-full min-h-[40px] px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 placeholder-gray-400 resize-y"
                                rows="1"
                                style={{
                                  maxWidth: "100%",
                                  boxSizing: "border-box",
                                }}
                              />
                            </td>

                            {/* Prompt Order Column */}
                            <td
                              className="px-4 py-3 border-b align-top"
                              style={{ width: "130px" }}
                            >
                              <input
                                type="number"
                                value={row.prompt_order ?? ""} // Changed from || to ??
                                onChange={(e) =>
                                  handleChange(
                                    index,
                                    "prompt_order",
                                    e.target.value
                                  )
                                }
                                placeholder="Order"
                                className="w-full h-10 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 placeholder-gray-400 text-center"
                                style={{
                                  maxWidth: "100%",
                                  boxSizing: "border-box",
                                }}
                              />
                            </td>
                          </tr>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </tbody>
                </table>
              </div>
            )}
          </Droppable>
        </DragDropContext>

        {/* Action Buttons Row */}
        <div className="flex justify-between items-center">
          <button
            onClick={handleAddRow}
            className="flex items-center px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-lg transition-all duration-200 shadow-md hover:shadow-lg transform hover:scale-105"
          >
            <span className="text-sm mr-1">+</span>
            Add Row
          </button>

          <button
            onClick={handleCreatePrompts}
            className="flex items-center px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-all duration-200 shadow-md hover:shadow-lg transform hover:scale-105"
            disabled={loading}
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-1.5"></div>
                Processing...
              </>
            ) : (
              <>
                <span className="text-sm mr-1.5">💾</span>
                Create Prompts
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default BrowserUse;
