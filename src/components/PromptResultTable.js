import React, { useContext, useEffect, useState } from "react";
import { FaMinusCircle } from "react-icons/fa";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import TraceIdTable from "./TraceIdTable";
import { GlobalStateContext } from "../Context/appContext";
import MainPromptResult from "./MainPromptResult";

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

  console.log("states", items);

  const [traceIdsState, setTraceIds] = useState([]);

  const [traceIdStatus, setTraceIdStatus] = useState({});
  console.log("response", traceIdStatus);

  const [loading, setLoading] = useState(false);

  const { traceIdsResponse } = useContext(GlobalStateContext);
  console.log("response coming from context", traceIdsResponse);

  useEffect(() => {
    const checkTraceStatus = async () => {
      // Create a function to check a single trace ID
      const checkSingleTraceId = async (traceId) => {
        let status = "in_progress"; // Initial status

        while (status === "in_progress") {
          try {
            const response = await fetch(
              `https://dc30-119-73-117-159.ngrok-free.app/v1/trace_id/${traceId}`,
              {
                method: "GET",
                headers: {
                  Authorization: `Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm`,
                  "ngrok-skip-browser-warning": true
                },
              }
            );

            const data = await response.json();

            setTraceIdStatus((prevState) => ({
              ...prevState,
              [traceId]: data, // Store status of the traceId
            }));
            // If status is fulfilled, remove the trace ID from the list
            if (data.status === "fulfilled") {
              status = "fulfilled";
              setTraceIds((prevState) =>
                prevState.filter((id) => id !== traceId)
              );
            } else if (data.status === "failed") {
              // If status is failed, remove the trace ID from the list
              status = "failed";
              setTraceIds((prevState) =>
                prevState.filter((id) => id !== traceId)
              );
              console.log(`Trace ID ${traceId} has failed.`);
            } else {
              // If status is in_progress, continue checking
              console.log(`Trace ID ${traceId} is still in progress.`);
            }
          } catch (error) {
            console.error(`Error checking trace ID ${traceId}:`, error);
          }

          // Wait for 15 seconds before checking again
          await new Promise((resolve) => setTimeout(resolve, 35000));
        }
      };

      // Create an array of promises to check the trace IDs concurrently
      const promises = [];
      for (let i = 0; i < traceIdsState.length; i++) {
        promises.push(checkSingleTraceId(traceIdsState[i]));
      }

      // Limit concurrency by only running `maxConcurrentRequests` at once
      while (promises.length > 0) {
        await Promise.all(promises.splice(0, 5)); // Limit to 5 concurrent requests at a time
      }
    };

    if (traceIdsState.length > 0) {
      checkTraceStatus();
    }
  }, [traceIdsState]);

  const uploadedFiles = useSelector((state) => {
    return state?.file?.files;
  });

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

  const handleSubmit = async () => {
    const traceIdsList = []; // Temporary array to collect all trace IDs.

    // Check if all items have valid prompt and column
    for (const item of items) {
      if (!item.prompt || !item.column) {
        toast.error("Please fill the prompt and column before executing.", {
          className: "bg-red-100 text-red-600",
          position: "top-right",
          autoClose: 3000,
          theme: "colored",
          icon: "🚨",
        });
        return; // Exit the function early if validation fails
      }
    }

    if (!uploadedFiles || uploadedFiles.length === 0) {
      toast.error("Please upload at least one file before executing.", {
        className: "bg-red-100 text-red-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "🚨",
      });
      return; // Exit the function early
    }

    // Iterate over each file and make an API call for each one
    for (const file of uploadedFiles) {
      const formData = new FormData();

      if (!(file instanceof File)) {
        console.error("The file object is not a valid File instance");
        return;
      }

      // Construct the dynamic query payload
      const payload = {
        Queries: items.map((item) => {
          if (item.isTablePrompt) {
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

      formData.append("files", file); // Append the File object itself
      formData.append("query", JSON.stringify(payload));
      formData.append("enable_validation", 'False');

      // Debugging: Log the FormData contents to ensure correct structure
      for (const [key, value] of formData.entries()) {
        console.log(`${key}:`, value);
      }

      try {
        setLoading(true);
        const response = await fetch(
          "https://dc30-119-73-117-159.ngrok-free.app/v1/llm/qna/async",
          {
            method: "POST",
            headers: {
              Authorization:
                "Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm",
            },
            body: formData, // Send the FormData object in the request body
          }
        );

        if (!response.ok) {
          setLoading(false);
          throw new Error(`Failed to upload file: ${file.name}`);
        }

        const result = await response.json();

        if (result && result.trace_id) {
          setLoading(false);
          traceIdsList.push(result.trace_id); // Add to the temporary array
        }
        console.log(`Success for file ${file.name}:`, result);
      } catch (error) {
        console.error(`Error:`, error.message);
        setLoading(false);
        toast.error(`${error.message}`, {
          className: "bg-green-100 text-white",
          position: "top-right",
          autoClose: 3000,
          theme: "colored",
          icon: "🚀",
        });
      }
    }

    // Update the local state with all trace IDs after all calls are done
    setTraceIds((prevState) => [...prevState, ...traceIdsList]);
    console.log("All trace IDs:", traceIdsList);
  };

  return (
    <>
      <div className="h-screen">
        <div className="p-4 rounded-md shadow-md w-full">
          <div className=" rounded-md shadow ">
            <table className="w-full text-left border-separate border-spacing-y-2">
              <thead>
                <tr>
                  <th className="px-4 py-2 text-gray-600">Prompts</th>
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
                {loading ? "Executing..." : "Execute"}
              </button>
            </div>
          </div>
        </div>

        {Object.entries(traceIdStatus).map(
          ([traceId, { status, step, value, retries, request_response, query, files }]) => {
            const fulfilledData =
              status === "fulfilled" && request_response?.result?.response;
            return (
              <TraceIdTable
                key={traceId}
                traceId={traceId}
                status={status}
                step={step}
                value={value}
                retries={retries}
                fulfilledData={fulfilledData} // Pass the fulfilled data
                traceIdStatus={traceIdStatus}
                query = {query}
                files = {files}
              />
            );
          }
        )}

        {Object.entries(traceIdsResponse).map(
          ([traceId, { status, step, value, request_response }]) => {
            return (
              <MainPromptResult
                key={traceId}
                traceId={traceId}
                status={status}
                step={step}
                value={value}
                fulfilledData={request_response} // Pass the fulfilled data
              />
            );
          }
        )}
      </div>
    </>
  );
};

export default PromptResultTable;
