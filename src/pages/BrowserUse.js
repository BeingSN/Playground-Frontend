import React, { useState, useEffect } from "react";
import { DragDropContext, Droppable, Draggable } from "react-beautiful-dnd";
import { RiDragMove2Line } from "react-icons/ri";
import axios from "axios";

const BrowserUse = () => {
  const [prompts, setPrompts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editPrompt, setEditPrompt] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const API_BASE_URL =
    window.env?.REACT_APP_API_PARSER_AUTOMATION_ENDPOINT ||
    process.env.REACT_APP_API_PARSER_AUTOMATION_ENDPOINT;

  useEffect(() => {
    fetchPrompts();
  }, [API_BASE_URL]);

  const fetchPrompts = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/get-browserPrompts`);
      if (Array.isArray(response.data?.data)) {
        setPrompts(response.data.data);
      } else {
        console.warn("⚠️ Invalid data format from API.");
      }
    } catch (error) {
      console.error("❌ Error fetching prompts:", error.message);
    }
  };

  const handleChange = (index, field, value) => {
    const updated = [...prompts];
    updated[index][field] = value;
    setPrompts(updated);
  };

  const handleAddRow = () => {
    setPrompts([...prompts, { prompt: "", priority: "" }]);
  };

  const handleCreatePrompts = async () => {
    try {
      setLoading(true);
      await axios.post(`${API_BASE_URL}/insert-browserPrompts`, { prompts });
      fetchPrompts();
    } catch (error) {
      console.error("❌ Failed to insert prompts:", error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveRow = (index) => {
    const updated = prompts.filter((_, i) => i !== index);
    setPrompts(updated);
  };

  const handleDragEnd = (result) => {
    if (!result.destination) return;
    const reordered = Array.from(prompts);
    const [removed] = reordered.splice(result.source.index, 1);
    reordered.splice(result.destination.index, 0, removed);
    setPrompts(reordered);
  };

  const openEditModal = (prompt) => {
    setEditPrompt({ ...prompt });
    setShowModal(true);
  };

  const handleUpdateSubmit = async () => {
    try {
      const { id, prompt, priority } = editPrompt;
      await axios.put(`${API_BASE_URL}/update-browserPrompts/${id}`, {
        prompt,
        priority,
      });
      setShowModal(false);
      setEditPrompt(null);
      fetchPrompts();
    } catch (error) {
      console.error("❌ Failed to update prompt:", error.message);
    }
  };

  const handleDelete = () => {
    console.log("Delete prompts:", prompts);
    // Optional: implement DELETE logic
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-6">
      <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-3xl">
        <h1 className="text-xl font-semibold text-center mb-8 text-gray-800">
          Prompt Manager
        </h1>

        <DragDropContext onDragEnd={handleDragEnd}>
          <Droppable droppableId="prompts">
            {(provided) => (
              <table
                className="w-full table-auto border border-gray-300 mb-4 rounded-lg overflow-hidden"
                {...provided.droppableProps}
                ref={provided.innerRef}
              >
                <thead className="bg-gray-200">
                  <tr>
                    <th className="w-10 px-2 py-3 border-b"></th>
                    <th className="text-left px-4 py-3 border-b">Prompt</th>
                    <th className="text-left px-4 py-3 border-b">Priority</th>
                    <th className="text-center px-4 py-3 border-b w-28">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {prompts.map((row, index) => (
                    <Draggable
                      key={row.id}
                      draggableId={`prompt-${row.id}`}
                      index={index}
                    >
                      {(provided) => (
                        <tr
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          className="hover:bg-gray-50"
                        >
                          <td
                            {...provided.dragHandleProps}
                            className="px-2 text-gray-400 cursor-move text-center"
                          >
                            <div className="relative inline-block group">
                              <RiDragMove2Line className="text-xl" />
                              <span className="absolute bottom-full left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-black text-white text-xs rounded px-2 py-1">
                                Drag
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 border-b">
                            <input
                              type="text"
                              value={row.prompt}
                              onChange={(e) =>
                                handleChange(index, "prompt", e.target.value)
                              }
                              placeholder="Enter prompt"
                              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring focus:border-indigo-400"
                            />
                          </td>
                          <td className="px-4 py-3 border-b">
                            <div className="relative">
                              <select
                                value={row.priority?.toLowerCase() || ""}
                                onChange={(e) =>
                                  handleChange(
                                    index,
                                    "priority",
                                    e.target.value
                                  )
                                }
                                className="w-full appearance-none px-4 py-2 pr-10 border border-gray-300 rounded-lg bg-white text-gray-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                              >
                                <option value="">Select priority</option>
                                <option value="low">🟢 Low</option>
                                <option value="medium">🟡 Medium</option>
                                <option value="high">🔴 High</option>
                              </select>
                              <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-gray-500">
                                <svg
                                  className="w-4 h-4"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M19 9l-7 7-7-7"
                                  />
                                </svg>
                              </div>
                            </div>
                          </td>
                          <td className="text-center border-b space-x-2">
                            <button
                              onClick={() => openEditModal(row)}
                              className="text-blue-500 hover:text-blue-700"
                              title="Update row"
                            >
                              Update
                            </button>
                            {prompts.length > 1 && (
                              <button
                                onClick={() => handleRemoveRow(index)}
                                className="text-red-500 hover:text-red-700"
                                title="Remove row"
                              >
                                🗑️
                              </button>
                            )}
                          </td>
                        </tr>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </tbody>
              </table>
            )}
          </Droppable>
        </DragDropContext>

        <div className="flex justify-start mb-6">
          <button
            onClick={handleAddRow}
            className="min-w-[120px] px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg transition-all duration-200 shadow-sm hover:shadow-md"
          >
            + Add Row
          </button>
        </div>

        <div className="flex justify-center space-x-4">
          <button
            onClick={handleCreatePrompts}
            className="min-w-[130px] px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-all duration-200 shadow-sm hover:shadow-md"
            disabled={loading}
          >
            {loading ? "Creating..." : "Create"}
          </button>
          <button
            onClick={handleDelete}
            className="min-w-[120px] px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 shadow-sm bg-indigo-600 hover:bg-indigo-700 text-white hover:shadow-md"
          >
            Delete
          </button>
        </div>
      </div>

      {/* Modal */}
      {showModal && editPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white p-6 rounded-xl w-full max-w-md shadow-xl">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">
              Update Prompt
            </h2>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1 text-gray-700">
                Prompt
              </label>
              <input
                type="text"
                value={editPrompt.prompt}
                onChange={(e) =>
                  setEditPrompt({ ...editPrompt, prompt: e.target.value })
                }
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring focus:border-indigo-400"
              />
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1 text-gray-700">
                Priority
              </label>
              <select
                value={editPrompt.priority?.toLowerCase() || ""}
                onChange={(e) =>
                  setEditPrompt({ ...editPrompt, priority: e.target.value })
                }
                className="w-full appearance-none px-4 py-2 pr-10 border border-gray-300 rounded-lg bg-white text-gray-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="">Select priority</option>
                <option value="low">🟢 Low</option>
                <option value="medium">🟡 Medium</option>
                <option value="high">🔴 High</option>
              </select>
            </div>
            <div className="flex justify-end space-x-2">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 text-sm bg-gray-300 hover:bg-gray-400 rounded-md"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateSubmit}
                className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-md"
              >
                Update
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BrowserUse;
