import React, { useState } from "react";
import { FaMinusCircle } from "react-icons/fa";

const PromptResultTable = () => {
  // State to hold table items, initially with one empty row
  const [items, setItems] = useState([
    {
      prompt: "",
      column: "",
      showIcon: false,
      children: [],
      isTablePrompt: false, // Flag to mark this as a table prompt
    },
  ]);

  // Function to handle adding a new item (row) to the table
  const handleAddItem = (index) => {
    const newItem = {
      prompt: "",
      column: "",
      showIcon: false,
      children: [],
      isTablePrompt: false,
    };

    const updatedItems = [...items];
    if (index === -1) {
      // Add a new top-level row at the end
      updatedItems.push(newItem);
    } else {
      // Add a new child row under an existing row
      updatedItems[index].children.push(newItem);
    }

    setItems(updatedItems);
  };

  // Function to handle adding a sub-prompt to a table prompt
  const handleAddSubPrompt = (index) => {
    const updatedItems = [...items];
    updatedItems[index].children.push({
      prompt: "",
      column: "",
      showIcon: false,
    });
    setItems(updatedItems);
  };

  // Function to handle the deletion of a prompt (row)
  const handleDeleteItem = (index, isChild = false, childIndex = null) => {
    const updatedItems = [...items];
    if (isChild && childIndex !== null) {
      // Remove child prompt
      updatedItems[index].children.splice(childIndex, 1);
    } else {
      // Remove main prompt
      updatedItems.splice(index, 1);
    }
    setItems(updatedItems);
  };

  // Function to handle changes to item input fields
  const handleInputChange = (
    index,
    field,
    value,
    isChild = false,
    childIndex = null
  ) => {
    const updatedItems = [...items];
    if (isChild) {
      updatedItems[index].children[childIndex][field] = value;
    } else {
      updatedItems[index][field] = value;
    }
    setItems(updatedItems);
  };

  // Function to handle the submit action and construct the payload
  const handleSubmit = () => {
    const payload = {
      Queries: items.map((item) => {
        if (item.isTablePrompt) {
          // Handle table prompt with children (sub-prompts)
          return {
            Table: {
              query: {
                Text: item.prompt,
                Alias: item.column,
              },
              queries: item.children.map((child) => ({
                Text: child.prompt,
                Alias: child.column,
              })),
            },
          };
        } else {
          return {
            Text: item.prompt,
            Alias: item.column,
          };
        }
      }),
    };
    console.log(payload);
  };

  return (
    <div className="p-4 rounded-md shadow-md w-full">
      <div className="bg-white rounded-md shadow overflow-hidden">
        <table className="w-full text-left border-separate border-spacing-y-2">
          <thead>
            <tr>
              <th className="px-4 py-2 text-gray-600">Prompt</th>
              <th className="px-4 py-2 text-gray-600">Column</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => (
              <React.Fragment key={index}>
                {/* Main row with prompt and column input */}
                <tr className="hover:bg-gray-50">
                  <td className="px-4 py-2 flex items-center text-gray-800">
                    <button
                      onClick={() => handleDeleteItem(index)}
                      className="bg-red-500 text-white rounded-full p-1 mr-2"
                    >
                      <FaMinusCircle size={12} /> {/* Smaller size */}
                    </button>
                    <input
                      type="text"
                      value={item.prompt}
                      onChange={(e) =>
                        handleInputChange(index, "prompt", e.target.value)
                      }
                      className="border p-2 w-full"
                      placeholder="Enter prompt"
                    />
                  </td>
                  <td className="px-4 py-2">
                    <input
                      type="text"
                      value={item.column}
                      onChange={(e) =>
                        handleInputChange(index, "column", e.target.value)
                      }
                      className="border p-2 w-full"
                      placeholder="Enter column"
                    />
                  </td>
                </tr>

                {/* Show "Add Sub Prompt" only for table prompts */}
                {item.isTablePrompt && (
                  <tr>
                    <td colSpan="2" className="text-center">
                      <button
                        onClick={() => handleAddSubPrompt(index)}
                        className="text-blue-500 hover:underline"
                      >
                        + Add Sub Prompt
                      </button>
                    </td>
                  </tr>
                )}

                {/* Add nested rows for children (sub-table) */}
                {item.children &&
                  item.children.map((child, childIndex) => (
                    <tr key={childIndex} className="hover:bg-gray-50">
                      <td className="pl-12 py-2 text-gray-800">
                        <button
                          onClick={() =>
                            handleDeleteItem(index, true, childIndex)
                          }
                          className="bg-red-500 text-white text-sm rounded-full p-1 mr-2"
                        >
                          <FaMinusCircle size={12} /> {/* Smaller size */}
                        </button>
                        <input
                          type="text"
                          value={child.prompt}
                          onChange={(e) =>
                            handleInputChange(
                              index,
                              "prompt",
                              e.target.value,
                              true,
                              childIndex
                            )
                          }
                          className="border p-2 w-full"
                          placeholder="Enter child prompt"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <input
                          type="text"
                          value={child.column}
                          onChange={(e) =>
                            handleInputChange(
                              index,
                              "column",
                              e.target.value,
                              true,
                              childIndex
                            )
                          }
                          className="border p-2 w-full"
                          placeholder="Enter child column"
                        />
                      </td>
                    </tr>
                  ))}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>

      {/* Button section */}
      <div className="flex items-center justify-between mt-4">
        <div className="flex gap-2">
          <button
            onClick={() => handleAddItem(-1)}
            className="text-blue-500 hover:underline"
          >
            + Add Row
          </button>
          <button
            onClick={() => {
              const updatedItems = [...items];
              updatedItems.push({
                prompt: "",
                column: "",
                showIcon: false,
                children: [],
                isTablePrompt: true, // Mark it as a table prompt
              });
              setItems(updatedItems);
            }}
            className="text-blue-500 hover:underline"
          >
            + Add Table
          </button>
        </div>
        <div className="flex gap-4">
          <button className="px-4 py-2 bg-black text-white rounded-md">
            Clear
          </button>
          <button className="px-4 py-2 bg-purple-500 text-white rounded-md">
            Results
          </button>
          <button
            onClick={handleSubmit}
            className="px-4 py-2 bg-blue-600 text-white rounded-md"
          >
            Execute
          </button>
        </div>
      </div>
    </div>
  );
};

export default PromptResultTable;
