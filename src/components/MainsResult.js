import React, { useContext, useEffect, useState } from "react";
// import { FaMinusCircle } from "react-icons/fa";
// import { useSelector } from "react-redux";
// import { toast } from "react-toastify";
// import TraceIdTable from "./TraceIdTable";
import { GlobalStateContext } from "../Context/appContext";
import MainPromptResult from "./MainPromptResult";
import { ENDPOINTS } from "../apiConfig";

const MainsResult = () => {
  // State to hold table items, initially with one empty row

  const [traceIdsState, setTraceIds] = useState([]);
  const [traceIdStatus, setTraceIdStatus] = useState({});

  console.log(traceIdStatus);

  const [loading, setLoading] = useState(false);
  console.log(loading, setLoading);

  const { traceIdsResponse } = useContext(GlobalStateContext);

  useEffect(() => {
    const storedTraceIdsResponse = sessionStorage.getItem(
      "vendornameTraceIdsResponse"
    );
    if (storedTraceIdsResponse) {
      setTraceIdStatus(JSON.parse(storedTraceIdsResponse)); // Set traceIdStatus from sessionStorage
      const storedTraceIds = Object.keys(JSON.parse(storedTraceIdsResponse));
      setTraceIds(storedTraceIds); // Set traceIds from sessionStorage
    }
  }, []);

  // Save traceIdsResponse to sessionStorage whenever it changes
  useEffect(() => {
    if (Object.keys(traceIdsResponse).length > 0) {
      console.log("Saving to sessionStorage:", traceIdsResponse);
      sessionStorage.setItem(
        "vendornameTraceIdsResponse",
        JSON.stringify(traceIdsResponse)
      );
    }
  }, [traceIdsResponse]); // Runs every time traceIdsResponse is updated

  // Fetch trace status updates
  useEffect(() => {
    const checkTraceStatus = async () => {
      const checkSingleTraceId = async (traceId) => {
        let status = "in_progress"; // Initial status

        while (status === "in_progress") {
          try {
            const response = await fetch(ENDPOINTS.TRACE_ID(traceId), {
              method: "GET",
              headers: {
                Authorization: `Bearer YOUR_API_KEY`,
              },
            });

            const data = await response.json();
            console.log("API response:", data); // Log API response
            setTraceIdStatus((prevState) => ({
              ...prevState,
              [traceId]: data,
            }));

            if (data.status === "fulfilled") {
              status = "fulfilled";
              setTraceIds((prevState) =>
                prevState.filter((id) => id !== traceId)
              );
            } else if (data.status === "failed") {
              status = "failed";
              setTraceIds((prevState) =>
                prevState.filter((id) => id !== traceId)
              );
              console.log(`Trace ID ${traceId} has failed.`);
            }
          } catch (error) {
            console.error(`Error checking trace ID ${traceId}:`, error);
          }

          await new Promise((resolve) => setTimeout(resolve, 35000)); // Wait for 35 seconds before rechecking
        }
      };

      if (traceIdsState.length > 0) {
        const promises = [];
        for (let i = 0; i < traceIdsState.length; i++) {
          promises.push(checkSingleTraceId(traceIdsState[i]));
        }

        while (promises.length > 0) {
          await Promise.all(promises.splice(0, 5)); // Process up to 5 traces at once
        }
      }
    };

    if (traceIdsState.length > 0) {
      checkTraceStatus(); // Start checking statuses if traceIdsState is not empty
    }
  }, [traceIdsState]);

  useEffect(() => {
    const checkTraceStatus = async () => {
      const checkSingleTraceId = async (traceId) => {
        let status = "in_progress"; // Initial status

        while (status === "in_progress") {
          try {
            const response = await fetch(ENDPOINTS.TRACE_ID(traceId), {
              method: "GET",
              headers: {
                Authorization: `Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm`,
              },
            });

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
              status = "failed";
              setTraceIds((prevState) =>
                prevState.filter((id) => id !== traceId)
              );
              console.log(`Trace ID ${traceId} has failed.`);
            } else {
              // If status is still in_progress, continue checking
              console.log(`Trace ID ${traceId} is still in progress.`);
            }
          } catch (error) {
            console.error(`Error checking trace ID ${traceId}:`, error);
          }

          // Wait for 35 seconds before checking again
          await new Promise((resolve) => setTimeout(resolve, 35000));
        }
      };

      if (traceIdsState.length > 0) {
        const promises = [];
        for (let i = 0; i < traceIdsState.length; i++) {
          promises.push(checkSingleTraceId(traceIdsState[i]));
        }

        // Run API calls concurrently, but with a max of 5 at a time
        while (promises.length > 0) {
          await Promise.all(promises.splice(0, 5));
        }
      }
    };

    if (traceIdsState.length > 0) {
      checkTraceStatus();
    }
  }, [traceIdsState]);

  // const uploadedFiles = useSelector((state) => {
  //   return state?.file?.files;
  // });

  // Function to handle adding a new item (row) to the table
  // const handleAddItem = (index) => {
  //   const newItem = {
  //     prompt: "",
  //     column: "",
  //     showIcon: false,
  //     children: [],
  //     isTablePrompt: false,
  //   };

  //   const updatedItems = [...items];
  //   if (index === -1) {
  //     // Add a new top-level row at the end
  //     updatedItems.push(newItem);
  //   } else {
  //     // Add a new child row under an existing row
  //     updatedItems[index].children.push(newItem);
  //   }

  //   setItems(updatedItems);
  // };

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

  // Function to handle the deletion of a prompt (row)
  // const handleDeleteItem = (index, isChild = false, childIndex = null) => {
  //   const updatedItems = [...items];
  //   if (isChild && childIndex !== null) {
  //     // Remove child prompt
  //     updatedItems[index].children.splice(childIndex, 1);
  //   } else {
  //     // Remove main prompt
  //     updatedItems.splice(index, 1);
  //   }
  //   setItems(updatedItems);
  // };

  // Function to handle changes to item input fields
  // const handleInputChange = (
  //   index,
  //   field,
  //   value,
  //   isChild = false,
  //   childIndex = null
  // ) => {
  //   const updatedItems = [...items];
  //   if (isChild) {
  //     updatedItems[index].children[childIndex][field] = value;
  //   } else {
  //     updatedItems[index][field] = value;
  //   }
  //   setItems(updatedItems);
  // };

  // const handleSubmit = async () => {
  //   const traceIdsList = []; // Temporary array to collect all trace IDs.

  //   // Check if all items have valid prompt and column
  //   for (const item of items) {
  //     if (!item.prompt || !item.column) {
  //       toast.error("Please fill the prompt and column before executing.", {
  //         className: "bg-red-100 text-red-600",
  //         position: "top-right",
  //         autoClose: 3000,
  //         theme: "colored",
  //         icon: "🚨",
  //       });
  //       return; // Exit the function early if validation fails
  //     }
  //   }

  //   if (!uploadedFiles || uploadedFiles.length === 0) {
  //     toast.error("Please upload at least one file before executing.", {
  //       className: "bg-red-100 text-red-600",
  //       position: "top-right",
  //       autoClose: 3000,
  //       theme: "colored",
  //       icon: "🚨",
  //     });
  //     return; // Exit the function early
  //   }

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
  //     formData.append("enable_validation", "False");

  //     // Debugging: Log the FormData contents to ensure correct structure
  //     for (const [key, value] of formData.entries()) {
  //       console.log(`${key}:`, value);
  //     }

  //     try {
  //       setLoading(true);
  //       const response = await fetch(ENDPOINTS.QNA_ASYNC, {
  //         method: "POST",
  //         headers: {
  //           Authorization:
  //             "Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm",
  //         },
  //         body: formData, // Send the FormData object in the request body
  //       });

  //       if (!response.ok) {
  //         setLoading(false);
  //         throw new Error(`Failed to upload file: ${file.name}`);
  //       }

  //       const result = await response.json();

  //       if (result && result.trace_id) {
  //         setLoading(false);
  //         traceIdsList.push(result.trace_id); // Add to the temporary array
  //       }
  //       console.log(`Success for file ${file.name}:`, result);
  //     } catch (error) {
  //       console.error(`Error:`, error.message);
  //       setLoading(false);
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
  //   console.log("All trace IDs:", traceIdsList);
  // };

  return (
    <>
      {Object.entries(traceIdsResponse).map(
        ([traceId, { status, step, value, files, request_response }]) => {
          return (
            <MainPromptResult
              key={traceId}
              traceId={traceId}
              status={status}
              step={step}
              value={value}
              file={files}
              fulfilledData={request_response} // Pass the fulfilled data
            />
          );
        }
      )}
    </>
  );
};

export default MainsResult;
