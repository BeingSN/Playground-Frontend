import React, { useEffect, useState } from "react";
import { FaMinusCircle } from "react-icons/fa";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import axios from "axios";

const TraceIdTable = ({
  index,
  traceId,
  status,
  step,
  value,
  query,
  fulfilledData,
  files,
  traceIdResponse,
  setTraceIdResponse,
}) => {
  console.log("traceid", traceIdResponse);
  // State Management
  const [items, setItems] = useState([
    {
      prompt: "",
      column: "",
      result: "",
      showIcon: false,
      isTablePrompt: false,
      children: [],
    },
  ]);
  const [isProcessing, setIsProcessing] = useState(false);

  // Redux file selector
  const uploadedFiles = useSelector((state) => state?.file?.files);

  // Process fulfilled data
  useEffect(() => {
    if (
      status === "fulfilled" &&
      fulfilledData &&
      Array.isArray(fulfilledData)
    ) {
      const processFulfilledData = (data) => {
        return data.flatMap((item, idx) => {
          const processedItems = [];

          // Process main item
          if (item) {
            processedItems.push({
              prompt: query[idx]?.Text || "",
              column: item.alias || "",
              showIcon: false,
              isTablePrompt: false,
              result: item.text || "",
            });
          }

          // Process nested tables
          if (item.table && Array.isArray(item.table)) {
            item.table.forEach((row) => {
              row.forEach((nestedItem) => {
                processedItems.push({
                  prompt: nestedItem.text || "",
                  column: nestedItem.alias || "",
                  showIcon: false,
                  isTablePrompt: false,
                  result: nestedItem.alias || "",
                });
              });
            });
          }

          return processedItems;
        });
      };

      setItems(processFulfilledData(fulfilledData));
    }
  }, [status, fulfilledData, query]);

  // Trace Status Checking
  const checkTraceStatus = async (index, newTraceId) => {
    const MAX_RETRIES = 10;
    let retries = 0;
    let currentStatus = "in_progress";

    while (currentStatus === "in_progress" && retries < MAX_RETRIES) {
      try {
        const response = await axios.get(
          `https://dev-llm.hachiai.com/slm/v1/trace_id/${newTraceId}`,
          {
            headers: {
              Authorization: `Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm`,
            },
          }
        );

        const traceData = response.data;

        // Update trace ID response at the specified index
        setTraceIdResponse((prevState) => {
          const updatedState = [...prevState]; // Copy of the previous state

          // Replace element at the index with the new traceId and data
          updatedState.splice(index, 1, {
            traceId: newTraceId, // Use the trace_id from the response
            data: traceData, // Full response data
          });

          return updatedState; // Return updated state to trigger re-render
        });

        // Check the trace status for the new trace ID

        toast.success("Prompt executing, please wait for response.");

        // Check final status
        if (traceData.status === "fulfilled" || traceData.status === "failed") {
          currentStatus = traceData.status;

          // If failed, reset items to initial state
          if (currentStatus === "failed") {
            setItems([
              {
                prompt: "",
                column: "",
                result: "",
                showIcon: false,
                isTablePrompt: false,
                children: [],
              },
            ]);
          }
          break;
        }

        // Wait and retry
        await new Promise((resolve) => setTimeout(resolve, 20000));
        retries++;
      } catch (error) {
        console.error(`Error checking trace ID ${newTraceId}:`, error);
        retries++;
        await new Promise((resolve) => setTimeout(resolve, 20000));
      }
    }

    // Max retries reached
    if (retries >= MAX_RETRIES) {
      console.log(`Max retries reached for trace ID ${newTraceId}`);
    }
  };

  // Input Handlers
  const handleDeleteItem = (index, isChild = false, childIndex = null) => {
    const updatedItems = [...items];

    if (isChild && childIndex !== null) {
      updatedItems[index].children.splice(childIndex, 1);
    } else {
      updatedItems.splice(index, 1);
    }

    setItems(updatedItems);
  };

  const handleAddItem = (index) => {
    const newItem = {
      prompt: "",
      column: "",
      result: "",
      showIcon: false,
      isTablePrompt: false,
    };

    setItems((prev) =>
      index === -1
        ? [...prev, newItem]
        : prev.map((item, i) =>
            i === index
              ? { ...item, children: [...(item.children || []), newItem] }
              : item
          )
    );
  };

  const handleInputChange = (
    index,
    field,
    value,
    isChild = false,
    childIndex = null
  ) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;

        if (!isChild) return { ...item, [field]: value };

        const updatedChildren = [...(item.children || [])];
        updatedChildren[childIndex] = {
          ...updatedChildren[childIndex],
          [field]: value,
        };

        return { ...item, children: updatedChildren };
      })
    );
  };

  // Submit Handler

  const handleSubmit = async (executingIndex, fileName, traceId) => {
    if (!uploadedFiles?.length) {
      toast.error("No files uploaded");
      return;
    }

    setIsProcessing(true);
    const newTraceIds = [];

    try {
      const fileExist = uploadedFiles.find((file) => {
        // eslint-disable-next-line eqeqeq
        return file.name == fileName;
      });
      const formData = new FormData();

      const payload = {
        Queries: items.map((item) => ({
          ...(item.isTablePrompt
            ? {
                Table: {
                  query: {
                    Text: item.prompt,
                    Alias: item.column,
                  },
                  queries: (item.children || []).map((child) => ({
                    Text: child.prompt,
                    Alias: child.column,
                  })),
                },
              }
            : {
                Text: item.prompt,
                Alias: item.column,
              }),
        })),
      };

      formData.append("files", fileExist);
      formData.append("query", JSON.stringify(payload));

      const response = await fetch(
        "https://dev-llm.hachiai.com/slm/v1/llm/qna/async",
        {
          method: "POST",
          headers: {
            Authorization:
              "Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm",
          },
          body: formData,
        }
      );

      if (!response.ok) {
        throw new Error(
          `Prompt executing please wait for response. ${fileExist.name}`
        );
      }

      const result = await response.json();
      if (result?.trace_id) {
        newTraceIds.push(result.trace_id);
      }

      // Start checking trace status for the new trace IDs
      newTraceIds.forEach((traceId, index) => {
        checkTraceStatus(executingIndex, traceId);
      });
      toast.success("Prompt executing please wait for response.");
    } catch (error) {
      console.error("Upload error:", error);
      toast.error(error.message);
    } finally {
      setIsProcessing(false);
    }
  };

  // Failed Submit Handler (similar modification)
  const handleFailedSubmit = async (fileName, traceId) => {
    if (!uploadedFiles?.length) {
      toast.error("No files uploaded");
      return;
    }

    setIsProcessing(true);
    const newTraceIds = [];

    try {
      const fileExist = uploadedFiles.find((file) => {
        // eslint-disable-next-line eqeqeq
        return file.name == fileName;
      });
      const formData = new FormData();

      const payload = {
        Queries: items.map((item) => ({
          ...(item.isTablePrompt
            ? {
                Table: {
                  query: {
                    Text: item.prompt,
                    Alias: item.column,
                  },
                  queries: (item.children || []).map((child) => ({
                    Text: child.prompt,
                    Alias: child.column,
                  })),
                },
              }
            : {
                Text: item.prompt,
                Alias: item.column,
              }),
        })),
      };

      formData.append("files", fileExist);
      formData.append("query", JSON.stringify(payload));

      const response = await fetch(
        "https://dev-llm.hachiai.com/slm/v1/llm/qna/async",
        {
          method: "POST",
          headers: {
            Authorization:
              "Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm",
          },
          body: formData,
        }
      );

      if (!response.ok) {
        throw new Error(
          `Prompt executing please wait for response. ${fileExist.name}`
        );
      }

      const result = await response.json();
      if (result?.trace_id) {
        newTraceIds.push(result.trace_id);
      }

      // Update trace ID status
      // setTraceIdStatus((prevState) => {
      //   const updatedState = { ...prevState };
      //   const currentTraceIds = Object.keys(prevState);
      //   const currentTraceIndex = currentTraceIds.indexOf(traceId);

      //   // Remove the current trace ID
      //   if (updatedState.hasOwnProperty(traceId)) {
      //     delete updatedState[traceId];
      //   }

      //   // Add new trace IDs at the same index
      //   newTraceIds.forEach((newTraceId, idx) => {
      //     currentTraceIds.splice(currentTraceIndex + idx, 0, newTraceId);

      //     updatedState[newTraceId] = {
      //       status: "in_progress",
      //     };
      //   });

      //   return updatedState;
      // });

      // Start checking trace status for the new trace IDs
      newTraceIds.forEach(checkTraceStatus);
      toast.success("Prompt executing please wait for response.");
    } catch (error) {
      console.error("Upload error:", error);
      toast.error(error.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClear = () => {
    setItems([
      {
        prompt: "",
        column: "",
        result: "",
        showIcon: false,
        isTablePrompt: false,
        children: [],
      },
    ]);
  };

  return (
    <div className="trace-id-table mt-10 p-4 border rounded-md shadow">
      <div className="flex flex-col items-center justify-center">
        <div className="flex flex-col">
          <h3 className="font-bold text-lg">
            File Name: {files?.join(", ")}
            {/* <div>Trace ID: {traceId}</div> */}
          </h3>
          <h3 className="h4 font-bold text-lg">Step: {step}</h3>
        </div>
        <div className="status mt-2">
          <span
            className={`status-text capitalize ${
              status === "in_progress"
                ? "text-yellow-500 font-semibold"
                : status === "fulfilled"
                ? "text-green-500 font-semibold"
                : "text-red-500 font-semibold"
            }`}
          >
            {status === "in_progress" ? "Processing..." : status}
          </span>
        </div>
      </div>

      {status === "fulfilled" && (
        <div className="">
          <div className="p-4 rounded-md shadow-md w-full">
            <div className="rounded-md shadow">
              <table className="text-left border-separate border-spacing-y-2">
                <thead>
                  <tr>
                    <th className="px-4 py-2 text-gray-600">Prompt</th>
                    <th className="px-4 py-2 text-gray-600">Column</th>
                    <th className="px-4 py-2 text-gray-600">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, index) => (
                    <React.Fragment key={index}>
                      <tr className="hover:bg-gray-50">
                        <td className="px-4 py-2 flex items-center text-gray-800">
                          <button
                            onClick={() => handleDeleteItem(index)}
                            className="bg-red-500 text-white rounded-full p-1 mr-2"
                          >
                            <FaMinusCircle size={12} />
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
                        <td className="px-4 py-2">
                          <input
                            type="text"
                            value={item.result}
                            onChange={(e) =>
                              handleInputChange(index, "result", e.target.value)
                            }
                            className="border p-2 w-full"
                            placeholder="Enter Result"
                          />
                        </td>
                      </tr>

                      {item.children?.map((child, childIndex) => (
                        <tr key={childIndex} className="hover:bg-gray-50">
                          <td className="pl-12 py-2 text-gray-800">
                            <button
                              onClick={() =>
                                handleDeleteItem(index, true, childIndex)
                              }
                              className="bg-red-500 text-white text-sm rounded-full p-1 mr-2"
                            >
                              <FaMinusCircle size={12} />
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

            <div className="flex items-center justify-between mt-4">
              <div className="flex gap-2">
                <button
                  onClick={() => handleAddItem(-1)}
                  className="text-blue-500 hover:underline"
                >
                  + Add Row
                </button>
              </div>
              <div className="flex gap-4">
                <button
                  onClick={handleClear}
                  className="px-4 py-2 bg-black text-white rounded-md"
                >
                  Clear
                </button>
                <button className="px-4 py-2 bg-purple-500 text-white rounded-md">
                  Results
                </button>
                <button
                  onClick={() => handleSubmit(index, files, traceId)}
                  disabled={isProcessing}
                  className={`px-4 py-2 bg-blue-600 text-white rounded-md ${
                    isProcessing ? "opacity-50 cursor-not-allowed" : ""
                  }`}
                >
                  {isProcessing ? "Processing..." : "Execute"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* jsx for failed  */}
      {status === "failed" && (
        <div className="">
          <div className="p-4 rounded-md shadow-md w-full">
            <div className="rounded-md shadow">
              <table className="text-left border-separate border-spacing-y-2">
                <thead>
                  <tr>
                    <th className="px-4 py-2 text-gray-600">Prompt</th>
                    <th className="px-4 py-2 text-gray-600">Column</th>
                    <th className="px-4 py-2 text-gray-600">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, index) => (
                    <React.Fragment key={index}>
                      <tr className="hover:bg-gray-50">
                        <td className="px-4 py-2 flex items-center text-gray-800">
                          <button
                            onClick={() => handleDeleteItem(index)}
                            className="bg-red-500 text-white rounded-full p-1 mr-2"
                          >
                            <FaMinusCircle size={12} />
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
                        <td className="px-4 py-2">
                          <input
                            type="text"
                            value={item.result}
                            onChange={(e) =>
                              handleInputChange(index, "result", e.target.value)
                            }
                            className="border p-2 w-full"
                            placeholder="Enter Result"
                          />
                        </td>
                      </tr>

                      {item.children?.map((child, childIndex) => (
                        <tr key={childIndex} className="hover:bg-gray-50">
                          <td className="pl-12 py-2 text-gray-800">
                            <button
                              onClick={() =>
                                handleDeleteItem(index, true, childIndex)
                              }
                              className="bg-red-500 text-white text-sm rounded-full p-1 mr-2"
                            >
                              <FaMinusCircle size={12} />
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
                          {/* <td className="px-4 py-2">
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
                          </td> */}
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between mt-4">
              <div className="flex gap-2">
                <button
                  onClick={() => handleAddItem(-1)}
                  className="text-blue-500 hover:underline"
                >
                  + Add Row
                </button>
              </div>
              <div className="flex gap-4">
                <button
                  onClick={handleClear}
                  className="px-4 py-2 bg-black text-white rounded-md"
                >
                  Clear
                </button>
                <button className="px-4 py-2 bg-purple-500 text-white rounded-md">
                  Results
                </button>
                <button
                  onClick={() => handleFailedSubmit(files, traceId)}
                  disabled={isProcessing}
                  className={`px-4 py-2 bg-blue-600 text-white rounded-md ${
                    isProcessing ? "opacity-50 cursor-not-allowed" : ""
                  }`}
                >
                  {isProcessing ? "Processing..." : "Execute"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TraceIdTable;
