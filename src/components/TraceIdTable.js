import React, { useEffect, useState } from "react";
import { FaMinusCircle } from "react-icons/fa";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";

const TraceIdTable = ({
  traceId,
  status,
  step,
  value,
  retries,
  fulfilledData,
}) => {
  // const [items, setItems] = useState(() => {
  //   if (
  //     status === "fulfilled" &&
  //     fulfilledData &&
  //     Array.isArray(fulfilledData)
  //   ) {
  //     return fulfilledData.map((data) => {
  //       return {
  //         prompt: data.text || "",
  //         column: data.alias || "",
  //         showIcon: false,
  //         children: [],
  //         isTablePrompt: false,
  //       };
  //     });
  //   } else {
  //     return [
  //       {
  //         prompt: "",
  //         column: "",
  //         showIcon: false,
  //         children: [],
  //         isTablePrompt: false,
  //       },
  //     ];
  //   }
  // });

  const [items, setItems] = useState([]);

  useEffect(() => {
    if (
      status === "fulfilled" &&
      fulfilledData &&
      Array.isArray(fulfilledData)
    ) {
      debugger;
      setItems(
        fulfilledData.map((data) => ({
          prompt: data.text || "",
          column: data.alias || "",
          result: data.text || "",
          showIcon: false,
          children: [],
          isTablePrompt: false,
        }))
      );
    } else {
      setItems([
        {
          prompt: "",
          column: "",
          result: "",
          showIcon: false,
          children: [],
          isTablePrompt: false,
        },
      ]);
    }
  }, [status, fulfilledData]);
  const uploadedFiles = useSelector((state) => {
    return state?.file?.files;
  });

  const [traceIdsState, setTraceIds] = useState([]);
  console.log(traceIdsState);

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

      // Debugging: Log the FormData contents to ensure correct structure
      for (const [key, value] of formData.entries()) {
        console.log(`${key}:`, value);
      }

      try {
        const response = await fetch(
          "https://llm.hachiai.com/slm/v1/llm/qna/async",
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
          throw new Error(`Failed to upload file: ${file.name}`);
        }

        const result = await response.json();

        if (result && result.trace_id) {
          traceIdsList.push(result.trace_id); // Add to the temporary array
        }
        console.log(`Success for file ${file.name}:`, result);
      } catch (error) {
        console.error(`Error:`, error.message);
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
  };

  return (
    <>
      <div
        className={`trace-id-table mt-4 p-4 border rounded-md shadow ${
          status === "fulfilled" ? "h-96" : ""
        }`}
      >
        <div className="flex flex-col items-center justify-center">
          <div className="flex ">
            <h3 className="font-bold text-lg">Trace ID: {traceId}</h3>
            <h3 className="font-bold text-lg">Step: {step}</h3>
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

        {/* Table rendering for the fulfilled response */}
        {status === "fulfilled" && (
          <div className="  h-screen">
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
                                handleInputChange(
                                  index,
                                  "prompt",
                                  e.target.value
                                )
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
                                handleInputChange(
                                  index,
                                  "column",
                                  e.target.value
                                )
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
                                handleInputChange(
                                  index,
                                  "result",
                                  e.target.value
                                )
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
                                  <FaMinusCircle size={12} />{" "}
                                  {/* Smaller size */}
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
          </div>
        )}
      </div>
    </>
  );
};

export default TraceIdTable;
