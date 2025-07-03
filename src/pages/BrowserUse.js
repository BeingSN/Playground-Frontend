import React, { useState, useEffect, useCallback } from "react";
import { DragDropContext, Droppable, Draggable } from "react-beautiful-dnd";
import { RiDragMove2Line } from "react-icons/ri";
import { FiEdit2, FiTrash2 } from "react-icons/fi";
import { DeleteConfirmationModal } from "../components/Modals/DeleteConfirmationModal";
import { toast } from "react-toastify";

const BrowserUse = () => {
  const [prompts, setPrompts] = useState([]);
  const [originalPrompts, setOriginalPrompts] = useState([]); // Store original prompts from API
  const [loading, setLoading] = useState(false);
  const [editPrompt, setEditPrompt] = useState(null);
  const [originalEditPrompt, setOriginalEditPrompt] = useState(null); // Store original values when modal opens
  const [showModal, setShowModal] = useState(false);

  // State for delete confirmation modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [promptToDeleteId, setPromptToDeleteId] = useState(null);

  const API_BASE_URL =
    window._env_?.REACT_APP_API_PARSER_AUTOMATION_ENDPOINT ||
    process.env.REACT_APP_API_PARSER_AUTOMATION_ENDPOINT;

  console.log("baseurl", API_BASE_URL);

  const fetchPrompts = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/get-browserPrompts`);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (response.status === 200) {
        toast.success(data?.message);
      }

      if (Array.isArray(data?.data)) {
        const fetchedPrompts = data.data;

        // If empty array, add one default empty row
        if (fetchedPrompts.length === 0) {
          const defaultRow = { prompt: "", priority: "" };
          setPrompts([defaultRow]);
          setOriginalPrompts([]);
        } else {
          setPrompts(fetchedPrompts);
          // Store original prompts for comparison
          setOriginalPrompts(JSON.parse(JSON.stringify(fetchedPrompts))); // Deep copy
        }
      } else {
        console.warn("⚠️ Invalid data format from API.");
      }
    } catch (error) {
      console.error("❌ Error fetching prompts:", error.message);
      toast.error(error.message);
    }
  }, [API_BASE_URL]);

  useEffect(() => {
    fetchPrompts();
  }, [fetchPrompts]);

  const handleChange = (index, field, value) => {
    const updated = [...prompts];
    updated[index][field] = value;
    setPrompts(updated);
  };

  const handleAddRow = () => {
    setPrompts([...prompts, { prompt: "", priority: "" }]);
  };

  // Function to check if a prompt is the same as original
  const isPromptUnchanged = (currentPrompt, index) => {
    const originalPrompt = originalPrompts[index];
    if (!originalPrompt) return false; // New prompt, should be sent

    return (
      currentPrompt.prompt === originalPrompt.prompt &&
      currentPrompt.priority === originalPrompt.priority &&
      currentPrompt.id === originalPrompt.id
    );
  };

  // Filter prompts that need to be sent to server
  const getPromptsToSend = () => {
    return prompts.filter((prompt, index) => {
      // Send if it's a new prompt (no ID) or if it has been modified
      if (!prompt.id) {
        // New prompt - only send if it has content
        return prompt.prompt.trim() !== "" || prompt.priority !== "";
      }
      // Existing prompt - only send if it has been modified
      return !isPromptUnchanged(prompt, index);
    });
  };

  const handleCreatePrompts = async () => {
    try {
      setLoading(true);
      const promptsToSend = getPromptsToSend();

      if (promptsToSend.length === 0) {
        toast.info("No changes detected. Nothing to save.");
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

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      toast.success(`Successfully saved ${promptsToSend.length} prompt(s)`);
      fetchPrompts();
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
    setPrompts(updated);
  };

  // Delete from API
  const handleDeleteAPI = async () => {
    if (!promptToDeleteId) {
      console.warn("⚠️ Cannot delete prompt without ID");
      return;
    }
    try {
      setLoading(true);

      const response = await fetch(
        `${API_BASE_URL}/delete-browserPrompts/${promptToDeleteId}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (response.status === 200) {
        toast.success(data?.message);
      }

      setTimeout(() => {
        fetchPrompts();
      }, 1000);
    } catch (error) {
      console.error("❌ Failed to delete prompt:", error.message);
    } finally {
      setLoading(false);
      setDeleteModalOpen(false);
      setPromptToDeleteId(null);
    }
  };

  // Open the delete confirmation modal
  const openDeleteModal = (id) => {
    setPromptToDeleteId(id);
    setDeleteModalOpen(true);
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
    setOriginalEditPrompt({ ...prompt }); // Store original values
    setShowModal(true);
  };

  // Check if edit modal values have changed
  const hasEditModalChanged = () => {
    if (!editPrompt || !originalEditPrompt) return false;

    const promptChanged = editPrompt.prompt !== originalEditPrompt.prompt;
    const priorityChanged = editPrompt.priority !== originalEditPrompt.priority;

    console.log("Edit Modal Change Check:", {
      editPrompt: editPrompt.prompt,
      originalPrompt: originalEditPrompt.prompt,
      editPriority: editPrompt.priority,
      originalPriority: originalEditPrompt.priority,
      promptChanged,
      priorityChanged,
      hasChanged: promptChanged || priorityChanged,
    });

    return promptChanged || priorityChanged;
  };

  const handleUpdateSubmit = async () => {
    try {
      const { id, prompt, priority } = editPrompt;

      const response = await fetch(
        `${API_BASE_URL}/update-browserPrompts/${id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            prompt,
            priority,
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (response.status === 200) {
        toast.success(data?.message);
      }

      setShowModal(false);
      setEditPrompt(null);
      setOriginalEditPrompt(null); // Clear original values

      setTimeout(() => {
        fetchPrompts();
      }, 1000);
    } catch (error) {
      console.error("❌ Failed to update prompt:", error.message);
    }
  };

  const handleCancelDelete = () => {
    setDeleteModalOpen(false);
    setPromptToDeleteId(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-3">
      <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-[95vw] mx-auto">
        <h1 className="text-xl font-semibold text-center mb-6 text-gray-800 tracking-tight">
          Browser Use Prompts
        </h1>

        <DragDropContext onDragEnd={handleDragEnd}>
          <Droppable droppableId="prompts">
            {(provided) => (
              <div className="overflow-x-auto mb-4">
                <table
                  className="w-full border border-gray-300 rounded-lg overflow-hidden shadow-sm"
                  {...provided.droppableProps}
                  ref={provided.innerRef}
                >
                  <thead className="bg-gradient-to-r from-gray-100 to-gray-200">
                    <tr>
                      <th className="w-10 px-2 py-3 border-b text-center">
                        <span className="text-xs font-semibold text-gray-600">
                          Remove
                        </span>
                      </th>
                      <th className="w-10 px-2 py-3 border-b text-center">
                        <span className="text-xs font-semibold text-gray-600">
                          Drag
                        </span>
                      </th>
                      <th className="text-left px-4 py-3 border-b">
                        <span className="text-sm font-semibold text-gray-700">
                          Prompt
                        </span>
                      </th>
                      <th className="text-left px-4 py-3 border-b w-40">
                        <span className="text-sm font-semibold text-gray-700">
                          Priority
                        </span>
                      </th>
                      <th className="text-center px-4 py-3 border-b w-32">
                        <span className="text-sm font-semibold text-gray-700">
                          Actions
                        </span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {prompts.map((row, index) => (
                      <Draggable
                        key={row.id || index}
                        draggableId={`prompt-${row.id || index}`}
                        index={index}
                      >
                        {(provided) => (
                          <tr
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            className="hover:bg-gray-50 transition-colors duration-150"
                          >
                            {/* Red Minus Button for local remove */}
                            <td className="px-2 text-center">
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
                              className="px-2 text-gray-400 cursor-move text-center"
                            >
                              <RiDragMove2Line className="text-lg hover:text-gray-600 transition-colors" />
                            </td>

                            <td className="px-4 py-3 border-b">
                              <textarea
                                value={row.prompt}
                                onChange={(e) =>
                                  handleChange(index, "prompt", e.target.value)
                                }
                                placeholder="Enter your prompt here..."
                                className="w-full min-h-[60px] px-3 py-2 border border-gray-300 rounded-lg resize-y text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200 placeholder-gray-400"
                                style={{ maxHeight: "200px" }}
                              />
                            </td>

                            <td className="px-4 py-3 border-b align-top">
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
                                  className="w-full appearance-none px-4 py-2.5 pr-12 border-2 border-gray-200 rounded-xl bg-white text-gray-700 shadow-lg focus:outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-400 hover:border-indigo-300 hover:shadow-xl transition-all duration-300 text-sm cursor-pointer font-medium"
                                >
                                  <option value="">Select priority</option>
                                  <option value="low">🟢 Low</option>
                                  <option value="medium">🟡 Medium</option>
                                  <option value="high">🔴 High</option>
                                </select>
                                {/* Custom Arrow */}
                                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                                  <div className="w-6 h-6 bg-gradient-to-br from-indigo-400 to-purple-500 rounded-full flex items-center justify-center shadow-md">
                                    <svg
                                      className="w-3 h-3 text-white"
                                      fill="none"
                                      stroke="currentColor"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth="3"
                                        d="M19 9l-7 7-7-7"
                                      />
                                    </svg>
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Actions - Update and Delete API */}
                            <td className="text-center border-b px-4 py-3">
                              <div className="flex justify-center space-x-1">
                                <div className="relative group">
                                  <button
                                    onClick={() => openEditModal(row)}
                                    className="flex items-center justify-center w-7 h-7 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-400 disabled:cursor-not-allowed text-white rounded-lg transition-all duration-200 shadow-sm hover:shadow-md transform hover:scale-105 disabled:transform-none disabled:shadow-sm"
                                    disabled={!row.id || loading}
                                    aria-label={
                                      !row.id
                                        ? "Save row first to enable edit"
                                        : "Update row"
                                    }
                                  >
                                    <FiEdit2 className="text-xs" />
                                  </button>
                                  {/* Tooltip */}
                                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 text-xs text-white bg-gray-900 rounded opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 whitespace-nowrap z-10">
                                    Update row
                                    <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                                  </div>
                                </div>

                                {/* Delete API button */}
                                <div className="relative group">
                                  <button
                                    onClick={() => openDeleteModal(row.id)}
                                    className="flex items-center justify-center w-7 h-7 bg-red-500 hover:bg-red-600 disabled:bg-red-400 disabled:cursor-not-allowed text-white rounded-lg transition-all duration-200 shadow-sm hover:shadow-md transform hover:scale-105 disabled:transform-none disabled:shadow-sm"
                                    disabled={!row.id || loading}
                                    aria-label="Delete prompt (API)"
                                  >
                                    <FiTrash2 className="text-xs" />
                                  </button>
                                  {/* Tooltip */}
                                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 text-xs text-white bg-gray-900 rounded opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 whitespace-nowrap z-10">
                                    Delete prompt
                                    <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                                  </div>
                                </div>
                              </div>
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

        {/* Edit Prompt Modal */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm">
            <div className="bg-white p-6 rounded-2xl max-w-lg w-full mx-4 shadow-2xl">
              <h2 className="text-lg font-bold mb-4 text-gray-800">
                Update Prompt
              </h2>
              <textarea
                className="w-full h-24 p-3 border border-gray-300 rounded-lg mb-4 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-y text-sm"
                value={editPrompt.prompt}
                onChange={(e) =>
                  setEditPrompt({ ...editPrompt, prompt: e.target.value })
                }
                placeholder="Enter your prompt here..."
              />
              <div className="relative mb-4">
                <select
                  value={editPrompt.priority?.toLowerCase() || ""}
                  onChange={(e) =>
                    setEditPrompt({ ...editPrompt, priority: e.target.value })
                  }
                  className="w-full appearance-none px-4 py-3 pr-12 border-2 border-gray-200 rounded-xl bg-white text-gray-700 shadow-lg focus:outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-400 hover:border-indigo-300 hover:shadow-xl transition-all duration-300 text-sm cursor-pointer font-medium"
                >
                  <option value="">Select priority</option>
                  <option value="low">🟢 Low</option>
                  <option value="medium">🟡 Medium</option>
                  <option value="high">🔴 High</option>
                </select>
                {/* Custom Arrow */}
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                  <div className="w-6 h-6 bg-gradient-to-br from-indigo-400 to-purple-500 rounded-full flex items-center justify-center shadow-md">
                    <svg
                      className="w-3 h-3 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="3"
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </div>
                </div>
              </div>
              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => {
                    setShowModal(false);
                    setEditPrompt(null);
                    setOriginalEditPrompt(null); // Clear original values
                  }}
                  className="px-4 py-2 bg-gray-300 hover:bg-gray-400 text-gray-700 font-medium rounded-lg transition-all duration-200 shadow-sm hover:shadow-md text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateSubmit}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-all duration-200 shadow-sm hover:shadow-md transform hover:scale-105 disabled:transform-none disabled:shadow-sm text-sm"
                  disabled={!hasEditModalChanged()}
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        <DeleteConfirmationModal
          isOpen={deleteModalOpen}
          title="Confirm Delete"
          message="Are you sure you want to delete this prompt? This action cannot be undone."
          onCancel={handleCancelDelete}
          onConfirm={handleDeleteAPI}
        />
      </div>
    </div>
  );
};

export default BrowserUse;
