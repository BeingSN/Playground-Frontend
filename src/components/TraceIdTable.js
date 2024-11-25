import React, { useEffect, useState } from "react";
import { FaMinusCircle } from "react-icons/fa";
import { useSelector } from "react-redux";
import { ENDPOINTS } from "../apiConfig";
// import { toast } from "react-toastify";

const TraceIdTable = ({
  traceId,
  status,
  step,
  value,
  retries,
  fulfilledData,
  query,
  files
}) => {
  const [items, setItems] = useState([]);
  console.log("res", fulfilledData);
  console.log("items", items);

  const [traceIdsState, setTraceIds] = useState([]);

  // holds traceId Status for sending api calls again and again untill removed
  const [traceIdStatus, setTraceIdStatus] = useState({});
  console.log(traceIdStatus);

  const uploadedFiles = useSelector((state) => {
    return state?.file?.files;
  });
  console.log({uploadedFiles});

  //useEffect to send api calls over against
  // useEffect(() => {
  //   if (
  //     status === "fulfilled" &&
  //     fulfilledData &&
  //     Array.isArray(fulfilledData)
  //   ) {
  //     const processFulfilledData = (data) => {
  //       return data.map((item) => {
  //         debugger;
  //         // Check if the item contains a table or nested structure
  //         if (item) {
  //           setItems([
  //             {
  //               prompt: item.text || "",
  //               column: item.alias || "",
  //               showIcon: false,
  //               isTablePrompt: false,
  //             },
  //           ]);
  //         }
  //         if (item.table && Array.isArray(item.table)) {
  //           debugger;
  //           item.table.forEach((row) => {
  //             debugger;
  //             row.forEach((nestedItem) => {
  //               debugger;
  //               return {
  //                 prompt: nestedItem.text || "",
  //                 column: nestedItem.alias || "",
  //                 showIcon: false,
  //                 isTablePrompt: false,
  //               };
  //             });
  //           });
  //         }
  //       });
  //     };

  //     setItems(processFulfilledData(fulfilledData));
  //   } else {
  //     setItems([
  //       {
  //         prompt: "",
  //         column: "",
  //         result: "",
  //         showIcon: false,
  //         // children: [],
  //         isTablePrompt: false,
  //       },
  //     ]);
  //   }
  // }, [status, fulfilledData]);

  //api call against trace_id

  useEffect(() => {
    if (
      status === "fulfilled" &&
      fulfilledData &&
      Array.isArray(fulfilledData)
    ) {
      const processFulfilledData = (data) => {
        return data.flatMap((item, idx) => {
          const processedItems = [];
          // Process the main item
          if (item) {
            processedItems.push({
              prompt: query[idx]?.Text || "",
              column: item.alias || "",
              showIcon: false,
              isTablePrompt: false,
              result: item.text || "",
            });
          }
          // Process nested tables if they exist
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

      // Update state with processed data
      setItems(processFulfilledData(fulfilledData));
    } else {
      // Set default value if no data is fulfilled
      setItems([
        {
          prompt: "",
          column: "",
          result: "",
          showIcon: false,
          isTablePrompt: false,
        },
      ]);
    }
    console.log(query);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, fulfilledData]);

  useEffect(() => {
    const checkTraceStatus = async () => {
      // Create a function to check a single trace ID
      const checkSingleTraceId = async (traceId) => {
        let status = "in_progress"; // Initial status

        while (status === "in_progress") {
          try {
            const response = await fetch(ENDPOINTS.TRACE_ID(traceId),
              {
                method: "GET",
                headers: {
                  Authorization: `Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm`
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
  // const handleAddSubPrompt = (index) => {
  //   const updatedItems = [...items];
  //   updatedItems[index].children.push({
  //     prompt: "",
  //     column: "",
  //     showIcon: false,
  //   });
  //   setItems(updatedItems);
  // };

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

  // const handleSubmit = async () => {
  //   console.log("clicked");
  //   const traceIdsList = []; // Temporary array to collect all trace IDs.

  //   // Iterate over each file and make an API call for each one
  //   for (const file of uploadedFiles) {
  //     const formData = new FormData();

  //     if (!(file instanceof File)) {
  //       console.error("The file object is not a valid File instance");
  //       return;
  //     }

  //     // Construct the dynamic query payload
  //     const payload = {
  //       Queries: items.map((item) => {
  //         if (item.isTablePrompt) {
  //           return {
  //             Table: {
  //               query: {
  //                 Text: item.prompt,
  //                 Alias: item.column,
  //               },
  //               queries: item.children.map((child) => ({
  //                 Text: child.prompt,
  //                 Alias: child.column,
  //               })),
  //             },
  //           };
  //         } else {
  //           return {
  //             Text: item.prompt,
  //             Alias: item.column,
  //           };
  //         }
  //       }),
  //     };

  //     formData.append("files", file); // Append the File object itself
  //     formData.append("query", JSON.stringify(payload));

  //     // Debugging: Log the FormData contents to ensure correct structure
  //     for (const [key, value] of formData.entries()) {
  //       console.log(`${key}:`, value);
  //     }

  //     try {
  //       const response = await fetch(
  //         "https://llm.hachiai.com/slm/v1/llm/qna/async",
  //         {
  //           method: "POST",
  //           headers: {
  //             Authorization:
  //               "Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm",
  //           },
  //           body: formData, // Send the FormData object in the request body
  //         }
  //       );

  //       if (!response.ok) {
  //         throw new Error(`Failed to upload file: ${file.name}`);
  //       }

  //       const result = await response.json();

  //       if (result && result.trace_id) {
  //         traceIdsList.push(result.trace_id); // Add to the temporary array
  //       }
  //       console.log(`Success for file ${file.name}:`, result);
  //     } catch (error) {
  //       console.error(`Error:`, error.message);
  //       toast.error(`${error.message}`, {
  //         className: "bg-green-100 text-white",
  //         position: "top-right",
  //         autoClose: 3000,
  //         theme: "colored",
  //         icon: "🚀",
  //       });
  //     }
  //   }
  //   // Update the local state with all trace IDs after all calls are done
  //   setTraceIds((prevState) => [...prevState, ...traceIdsList]);
  // };

  return (
    <>
      <div
        className={`trace-id-table mt-10 p-4 border rounded-md shadow`}
      >
        <div className="flex flex-col items-center justify-center">
          <div className="fle">
            {/* <h3 className="font-bold text-lg">Trace ID: {traceId}</h3> */}
            <h3 className="font-bold text-lg">File Name: {files?.join(", ")}</h3>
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

        {/* Table rendering for the fulfilled response */}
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
                              placeholder="Enter Result"
                            />
                          </td>
                        </tr>

                        {/* Show "Add Sub Prompt" only for table prompts */}
                        {/* {item.isTablePrompt && (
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
                        )} */}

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
                  {/* <button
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
                  </button> */}
                </div>
                <div className="flex gap-4">
                  <button className="px-4 py-2 bg-black text-white rounded-md">
                    Clear
                  </button>
                  <button className="px-4 py-2 bg-purple-500 text-white rounded-md">
                    Results
                  </button>
                  <button
                    onClick={async () => {
                        try {
                            // Step 1: Construct FormData for POST request
                            const formData = new FormData();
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

                            formData.append("query", JSON.stringify(payload));
                            formData.append("enable_validation", "False");
                            
                            // Add uploaded files to FormData
                            //const uploadedFiles = items.map((item) => item.file).filter(Boolean); // Assuming files are linked with items
                            uploadedFiles.forEach((file) => {
                                if (file instanceof File) {
                                    formData.append("files", file);
                                } else {
                                    console.warn("Invalid file type detected:", file);
                                }
                            });

                            // Debugging: Log payload and form data for verification
                            console.log("Payload:", payload);
                            for (const [key, value] of formData.entries()) {
                                console.log(`${key}:`, value);
                            }

                            // POST request to QNA_ASYNC endpoint
                            const postResponse = await fetch('https://dev-llm.hachiai.com/slm/v1/llm/qna/async', {
                                method: "POST",
                                headers: {
                                    Authorization: `Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm`,
                                },
                                body: formData,
                            });

                            if (!postResponse.ok) {
                                const errorText = await postResponse.text();
                                throw new Error(`Failed to post updated prompt: ${postResponse.status} - ${errorText}`);
                            }

                            const postResult = await postResponse.json();
                            const newTraceId = postResult.trace_id;

                            // Step 2: GET the updated results using the trace ID
                            const getResponse = await fetch(ENDPOINTS.TRACE_ID(newTraceId), {
                                method: "GET",
                                headers: {
                                    Authorization: `Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm`,
                                },
                            });

                            if (!getResponse.ok) {
                                const errorText = await getResponse.text();
                                throw new Error(`Failed to fetch updated results: ${getResponse.status} - ${errorText}`);
                            }

                            const updatedData = await getResponse.json();

                            // Step 3: Update table with fetched results
                            if (updatedData && updatedData.result && Array.isArray(updatedData.result)) {
                                const newItems = updatedData.result.map(data => ({
                                    prompt: data.query.Text,
                                    column: data.query.Alias,
                                    result: data.response.Text,
                                    isTablePrompt: data.query.isTablePrompt || false,
                                }));
                                setItems(newItems); // Update table with new results
                            }
                        } catch (error) {
                            console.error("Error executing updated prompt:", error);
                        }
                    }}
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
