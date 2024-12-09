import React, { useEffect, useRef, useState } from "react";
import { FaMinusCircle } from "react-icons/fa";
import { RiDragMove2Line } from "react-icons/ri";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import TraceIdTable from "./TraceIdTable";
import { ENDPOINTS } from "../apiConfig";
import axios from "axios";
import pLimit from "p-limit";
import ParentTableSqlGenerator from "./Modals/ParentTableSqlGenerator";
import useEffectAfterInitialRender from "../customHook/useEffectAfterInitialRender";
import { DragDropContext, Droppable, Draggable } from "react-beautiful-dnd";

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
  console.log("items", items);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [authToken, setAuthToken] = useState("");
  console.log(authToken);

  useEffect(() => {
    const userToken = localStorage.getItem("authToken");
    if (userToken) {
      setAuthToken(userToken);
    }
  }, []);

  //Persistace on frontend

  // Restore traceIdsState from localStorage or initialize as empty array
  const [traceIdsState, setTraceIds] = useState([]);
  console.log("traceid", traceIdsState);

  const [traceIdResponse, setTraceIdResponse] = useState([]);

  console.log("res", traceIdResponse);

  const [loading, setLoading] = useState(false);

  const prevTraceIdsStateRef = useRef(null);
  const [hasToastShown, setHasToastShown] = useState(false);

  //for persistence

  useEffectAfterInitialRender(() => {
    // Only show toast if traceIdsState becomes empty and if it wasn't already shown
    if (
      traceIdsState.length === 0 &&
      prevTraceIdsStateRef.current?.length > 0 &&
      !hasToastShown
    ) {
      toast.success("All files processed successfully!", {
        className: "bg-green-100 text-green-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "✅",
      });
      setHasToastShown(true); // Set flag to true to prevent showing toast again
    }

    // Update the previous state after the effect
    prevTraceIdsStateRef.current = traceIdsState;
  }, [traceIdsState, hasToastShown]);

  // useEffect(() => {
  //   const checkTraceStatus = async () => {
  //     // Create a function to check a single trace ID
  //     const checkSingleTraceId = async (traceId) => {
  //       let status = "in_progress"; // Initial status

  //       while (status === "in_progress") {
  //         try {
  //           const response = await fetch(ENDPOINTS.TRACE_ID(traceId), {
  //             method: "GET",
  //             headers: {
  //               Authorization: `Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm`,
  //             },
  //           });

  //           const data = await response.json();

  //           // Add data only once to traceIdResponse
  //           setTraceIdResponse((prevState) => {
  //             const index = prevState.findIndex(
  //               (entry) => entry.traceId === traceId
  //             );
  //             if (index !== -1) {
  //               // Update the existing entry
  //               const updatedState = [...prevState];
  //               updatedState[index] = { traceId, data };
  //               return updatedState;
  //             }
  //             // Add new entry
  //             return [...prevState, { traceId, data }];
  //           });

  //           // If status is fulfilled, or failed, stop further checks
  //           if (data.status === "fulfilled" || data.status === "failed") {
  //             status = data.status;
  //             setTraceIds((prevState) =>
  //               prevState.filter((id) => id !== traceId)
  //             );
  //             if (data.status === "failed") {
  //               console.log(`Trace ID ${traceId} has failed.`);
  //             }
  //           } else {
  //             console.log(`Trace ID ${traceId} is still in progress.`);
  //           }
  //         } catch (error) {
  //           console.error(`Error checking trace ID ${traceId}:`, error);
  //         }

  //         // Wait for 25 seconds before checking again
  //         if (status === "in_progress") {
  //           await new Promise((resolve) => setTimeout(resolve, 25000));
  //         }
  //       }
  //     };

  //     // Create an array of promises to check the trace IDs concurrently
  //     const promises = traceIdsState.map((traceId) =>
  //       checkSingleTraceId(traceId)
  //     );

  //     // Limit concurrency by only running `maxConcurrentRequests` at once
  //     const maxConcurrentRequests = 5;
  //     while (promises.length > 0) {
  //       await Promise.all(promises.splice(0, maxConcurrentRequests));
  //     }
  //   };

  //   if (traceIdsState.length > 0) {
  //     checkTraceStatus();
  //   }
  // }, [traceIdsState]);

  //update state for default prompt and columns values

  //trace id api call with pLimit

  const inProgressTraceIds = useRef(new Set()); // Keep track of trace IDs already being processed

  useEffect(() => {
    const checkTraceStatus = async () => {
      const limit = pLimit(10); // Limit concurrency to 10 requests

      const checkSingleTraceId = async (traceId) => {
        let status = "in_progress";

        while (status === "in_progress") {
          try {
            const response = await fetch(ENDPOINTS.TRACE_ID(traceId), {
              method: "GET",
              headers: {
                Authorization: `Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm`,
              },
            });

            if (!response.ok) {
              throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();

            // Update traceIdResponse state
            setTraceIdResponse((prevState) => {
              const index = prevState.findIndex(
                (entry) => entry.traceId === traceId
              );
              if (index !== -1) {
                const updatedState = [...prevState];
                updatedState[index] = { traceId, data };
                return updatedState;
              }
              return [...prevState, { traceId, data }];
            });

            // Update status and remove from traceIdsState if resolved
            if (["fulfilled", "failed"].includes(data.status)) {
              status = data.status;
              setTraceIds((prevState) =>
                prevState.filter((id) => id !== traceId)
              );

              if (status === "failed") {
                console.log(`Trace ID ${traceId} has failed.`);
              }

              // Remove from in-progress set
              inProgressTraceIds.current.delete(traceId);
            } else {
              console.log(`Trace ID ${traceId} is still in progress.`);
            }
          } catch (error) {
            console.error(`Error checking trace ID ${traceId}:`, error);
            status = "failed"; // Handle errors gracefully
            inProgressTraceIds.current.delete(traceId);
          }

          if (status === "in_progress") {
            await new Promise((resolve) => setTimeout(resolve, 30000)); // Wait 30 seconds
          }
        }
      };

      // Create promises for new trace IDs not already in progress
      const newTraceIds = traceIdsState.filter(
        (traceId) => !inProgressTraceIds.current.has(traceId)
      );

      newTraceIds.forEach((traceId) => inProgressTraceIds.current.add(traceId));

      const promises = newTraceIds.map((traceId) =>
        limit(() => checkSingleTraceId(traceId))
      );

      // Wait for all promises to resolve
      await Promise.all(promises);
    };

    if (traceIdsState.length > 0) {
      checkTraceStatus();
    }
  }, [traceIdsState, setTraceIdResponse, setTraceIds]);

  useEffect(() => {
    const defaultItems = [
      {
        prompt: "Identify and return the 'Bill of Landing' from the invoice.",
        column: "bl_number",
        showIcon: false,
        children: [],
        isTablePrompt: false,
      },
      {
        prompt: "Return me the 'Catalog code / Description' for each item.",
        column: "catalog_code/description",
        showIcon: false,
        children: [],
        isTablePrompt: false,
      },
      {
        prompt: "Return me the 'Code' for each item.",
        column: "code",
        showIcon: false,
        children: [],
        isTablePrompt: false,
      },
      {
        prompt:
          "Extract the 'company name' from the invoice, it is located usually on the top of the page and has a logo besides it.",
        column: "company_name",
        showIcon: false,
        children: [],
        isTablePrompt: false,
      },
      {
        prompt: 'Provide the "Customer Part Number".',
        column: "customer_part_number",
        showIcon: false,
        children: [],
        isTablePrompt: false,
      },
      {
        prompt: "Write down the D-P ORDER NO invoice number.",
        column: "dp_order_number",
        showIcon: false,
        children: [],
        isTablePrompt: false,
      },
      {
        prompt:
          "Extract and return the 'Delivery Number' from the invoice. written below the 'Delivery Number'.",
        column: "delivery_number",
        showIcon: false,
        children: [],
        isTablePrompt: false,
      },
      {
        prompt: "Return Extended Total for each.",
        column: "extended_amount",
        showIcon: false,
        children: [],
        isTablePrompt: false,
      },
      {
        prompt:
          "Identify and return the 'Invoice Date', it is the date when this invoice was generated.",
        column: "invoice_date",
        showIcon: false,
        children: [],
        isTablePrompt: false,
      },
      {
        prompt: "Write down the invoice number written next to 'Invoice:'.",
        column: "invoice_number",
        showIcon: false,
        children: [],
        isTablePrompt: false,
      },
      {
        prompt: "Return me the 'Item code / Description' for each item.",
        column: "item_code",
        showIcon: false,
        children: [],
        isTablePrompt: false,
      },
      {
        prompt: "Return me the 'Description' for each item.",
        column: "item_description",
        showIcon: false,
        children: [],
        isTablePrompt: false,
      },
      {
        prompt:
          "Items Table (item_table): All 'Items' in the items table of both invoices.",
        column: "items_table",
        showIcon: false,
        children: [],
        isTablePrompt: false,
      },
      {
        prompt: "Extract the 'Packing Slip' number from the invoice.",
        column: "packing_slip_number",
        showIcon: false,
        children: [],
        isTablePrompt: false,
      },
      {
        prompt: "What is the Customer PO number listed on this invoice?",
        column: "purchase_order_number",
        showIcon: false,
        children: [],
        isTablePrompt: false,
      },
      {
        prompt: "Return me the 'Qty' for each item.",
        column: "quantity",
        showIcon: false,
        children: [],
        isTablePrompt: false,
      },
      {
        prompt: 'Provide the "Sale Order Number".',
        column: "sales_order_number",
        showIcon: false,
        children: [],
        isTablePrompt: false,
      },
      {
        prompt: "Extract the Quantity shipped for each.",
        column: "shipped_qty",
        showIcon: false,
        children: [],
        isTablePrompt: false,
      },
      {
        prompt: "Extract and return the 'Merchandise' amount.",
        column: "subtotal",
        showIcon: false,
        children: [],
        isTablePrompt: false,
      },
      {
        prompt: "Provide the surcharge amount for each item.",
        column: "surcharge",
        showIcon: false,
        children: [],
        isTablePrompt: false,
      },
      {
        prompt: "Extract and return only the HST Amount.",
        column: "tax_amount",
        showIcon: false,
        children: [],
        isTablePrompt: false,
      },
      {
        prompt: "What is 'Total' in the invoice.",
        column: "total_amount",
        showIcon: false,
        children: [],
        isTablePrompt: false,
      },
      {
        prompt: "Return me the 'Rate' for each item.",
        column: "unit_price",
        showIcon: false,
        children: [],
        isTablePrompt: false,
      },
      {
        prompt: 'Return the "Your Reference" Number. Trim "000 - OP".',
        column: "your_reference_no",
        showIcon: false,
        children: [],
        isTablePrompt: false,
      },
    ];

    setItems(defaultItems);
  }, []);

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
  // old without p-limit
  // const handleSubmit = async () => {
  //   const traceIdsList = [];

  //   // Validation
  //   for (const item of items) {
  //     if (!item.prompt || !item.column) {
  //       toast.error("Please fill the prompt and column before executing.", {
  //         className: "bg-red-100 text-red-600",
  //         position: "top-right",
  //         autoClose: 3000,
  //         theme: "colored",
  //         icon: "🚨",
  //       });
  //       return;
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
  //     return;
  //   }

  //   try {
  //     setLoading(true);

  //     // Throttle the number of concurrent uploads
  //     const limit = pLimit(5); // Limit to 5 concurrent uploads

  //     const uploadPromises = uploadedFiles.map((file) =>
  //       limit(async () => {
  //         if (!(file instanceof File)) {
  //           console.error("The file object is not a valid File instance");
  //           return; // Skip invalid files
  //         }

  //         const formData = new FormData();
  //         const payload = {
  //           Queries: items.map((item) => {
  //             if (item.isTablePrompt) {
  //               return {
  //                 Table: {
  //                   query: {
  //                     Text: item.prompt,
  //                     Alias: item.column,
  //                   },
  //                   queries: item.children.map((child) => ({
  //                     Text: child.prompt,
  //                     Alias: child.column,
  //                   })),
  //                 },
  //               };
  //             } else {
  //               return {
  //                 Text: item.prompt,
  //                 Alias: item.column,
  //               };
  //             }
  //           }),
  //         };

  //         formData.append("files", file);
  //         formData.append("query", JSON.stringify(payload));
  //         formData.append("enable_validation", "False");

  //         try {
  //           const response = await axios.post(ENDPOINTS.QNA_ASYNC, formData, {
  //             headers: {
  //               Authorization:
  //                 "Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm",
  //             },
  //           });

  //           const result = response.data;
  //           if (result && result.trace_id) {
  //             traceIdsList.push(result.trace_id);
  //           }
  //           console.log(`Success for file ${file.name}:`, result);
  //         } catch (error) {
  //           console.error(`Error for file ${file.name}:`, error.message);
  //           toast.error(`Error for ${file.name}: ${error.message}`, {
  //             className: "bg-red-100 text-red-600",
  //             position: "top-right",
  //             autoClose: 3000,
  //             theme: "colored",
  //             icon: "🚨",
  //           });
  //         }
  //       })
  //     );

  //     // Wait for all uploads to complete
  //     await Promise.allSettled(uploadPromises);

  //     setTraceIds((prevState) => [...prevState, ...traceIdsList]);
  //     console.log("All trace IDs:", traceIdsList);
  //   } catch (error) {
  //     console.error("Unexpected error:", error);
  //   } finally {
  //     setLoading(false);
  //   }
  // };

  // new
  const handleSubmit = async () => {
    const traceIdsList = [];

    // Validation for items
    for (const item of items) {
      if (!item.prompt || !item.column) {
        toast.error("Please fill the prompt and column before executing.", {
          className: "bg-red-100 text-red-600",
          position: "top-right",
          autoClose: 3000,
          theme: "colored",
          icon: "🚨",
        });
        return;
      }
    }

    // Validation for uploaded files
    if (!uploadedFiles || uploadedFiles.length === 0) {
      toast.error("Please upload at least one file before executing.", {
        className: "bg-red-100 text-red-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "🚨",
      });
      return;
    }

    try {
      setLoading(true); // Disable button and show loading state

      // Throttle the number of concurrent uploads
      const limit = pLimit(5); // Limit to 5 concurrent uploads

      const uploadPromises = uploadedFiles.map((file) =>
        limit(async () => {
          if (!(file instanceof File)) {
            console.error("The file object is not a valid File instance");
            return; // Skip invalid files
          }

          // Create the payload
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

          // Create FormData
          const formData = new FormData();
          formData.append("files", file);
          formData.append("query", JSON.stringify(payload));
          formData.append("enable_validation", "False");

          // API Call
          try {
            const response = await axios.post(ENDPOINTS.QNA_ASYNC, formData, {
              headers: {
                Authorization:
                  "Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm",
              },
            });

            const result = response.data;
            if (result && result.trace_id) {
              traceIdsList.push(result.trace_id);
            }
            console.log(`Success for file ${file.name}:`, result);
          } catch (error) {
            console.error(`Error for file ${file.name}:`, error.message);
            toast.error(`Error for ${file.name}: ${error.message}`, {
              className: "bg-red-100 text-red-600",
              position: "top-right",
              autoClose: 3000,
              theme: "colored",
              icon: "🚨",
            });
          }
        })
      );

      // Wait for all uploads to complete
      await Promise.allSettled(uploadPromises);

      setTraceIds((prevState) => [...prevState, ...traceIdsList]);
      console.log("All trace IDs:", traceIdsList);

      // Success Toast
      // toast.success("All files processed successfully!", {
      //   className: "bg-green-100 text-green-600",
      //   position: "top-right",
      //   autoClose: 3000,
      //   theme: "colored",
      //   icon: "✅",
      // });
    } catch (error) {
      console.error("Unexpected error:", error);
      toast.error("An unexpected error occurred. Please try again.", {
        className: "bg-red-100 text-red-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "🚨",
      });
    } finally {
      setLoading(false); // Reset the loading state after all uploads are complete
    }
  };

  //for sending trace id req immediately
  // const handleSubmit = async () => {
  //   // Validation for items
  //   for (const item of items) {
  //     if (!item.prompt || !item.column) {
  //       toast.error("Please fill the prompt and column before executing.", {
  //         className: "bg-red-100 text-red-600",
  //         position: "top-right",
  //         autoClose: 3000,
  //         theme: "colored",
  //         icon: "🚨",
  //       });
  //       return;
  //     }
  //   }

  //   // Validation for uploaded files
  //   if (!uploadedFiles || uploadedFiles.length === 0) {
  //     toast.error("Please upload at least one file before executing.", {
  //       className: "bg-red-100 text-red-600",
  //       position: "top-right",
  //       autoClose: 3000,
  //       theme: "colored",
  //       icon: "🚨",
  //     });
  //     return;
  //   }

  //   try {
  //     setLoading(true);

  //     // Throttle the number of concurrent uploads
  //     const limit = pLimit(5); // Limit to 5 concurrent uploads

  //     const uploadPromises = uploadedFiles.map((file) =>
  //       limit(async () => {
  //         if (!(file instanceof File)) {
  //           console.error("The file object is not a valid File instance");
  //           return; // Skip invalid files
  //         }

  //         // Create the payload
  //         const payload = {
  //           Queries: items.map((item) => {
  //             if (item.isTablePrompt) {
  //               return {
  //                 Table: {
  //                   query: {
  //                     Text: item.prompt,
  //                     Alias: item.column,
  //                   },
  //                   queries: item.children.map((child) => ({
  //                     Text: child.prompt,
  //                     Alias: child.column,
  //                   })),
  //                 },
  //               };
  //             } else {
  //               return {
  //                 Text: item.prompt,
  //                 Alias: item.column,
  //               };
  //             }
  //           }),
  //         };

  //         // Create FormData
  //         const formData = new FormData();
  //         formData.append("files", file);
  //         formData.append("query", JSON.stringify(payload));
  //         formData.append("enable_validation", "False");

  //         // API Call
  //         try {
  //           const response = await axios.post(ENDPOINTS.QNA_ASYNC, formData, {
  //             headers: {
  //               Authorization:
  //                 "Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm",
  //             },
  //           });

  //           const result = response.data;
  //           if (result && result.trace_id) {
  //             // Update traceIds state immediately
  //             setTraceIds((prevState) => [...prevState, result.trace_id]);
  //             console.log(
  //               `Trace ID added for file ${file.name}:`,
  //               result.trace_id
  //             );
  //           }

  //           console.log(`Success for file ${file.name}:`, result);
  //         } catch (error) {
  //           console.error(`Error for file ${file.name}:`, error.message);
  //           toast.error(`Error for ${file.name}: ${error.message}`, {
  //             className: "bg-red-100 text-red-600",
  //             position: "top-right",
  //             autoClose: 3000,
  //             theme: "colored",
  //             icon: "🚨",
  //           });
  //         }
  //       })
  //     );

  //     // Wait for all uploads to complete
  //     await Promise.allSettled(uploadPromises);

  //     // Success Toast
  //     toast.success("All files processed successfully!", {
  //       className: "bg-green-100 text-green-600",
  //       position: "top-right",
  //       autoClose: 3000,
  //       theme: "colored",
  //       icon: "✅",
  //     });
  //   } catch (error) {
  //     console.error("Unexpected error:", error);
  //   } finally {
  //     setLoading(false);
  //   }
  // };

  const generatePromptSqlQuery = (state) => {
    // Check if any object in the state array has isTablePrompt === true
    let isTablePrompt = false;

    for (let i = 0; i < state.length; i++) {
      if (state[i].isTablePrompt) {
        // eslint-disable-next-line no-unused-vars
        isTablePrompt = true;
        break; // Exit the loop as soon as we find a match
      }
    }

    // Set columnType based on the result of the check

    setIsModalOpen(true); // Show the modal
  };

  const closeModal = () => {
    setIsModalOpen(false);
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

  const handleAddTablePrompt = () => {
    const newItems = [...items];
    newItems.push({
      prompt: "",
      column: "",
      showIcon: false,
      children: [],
      isTablePrompt: true,
    });
    setItems(newItems);
  };

  const handleDragEnd = (result) => {
    if (!result.destination) {
      return;
    }

    const { source, destination, type } = result;

    if (type === "list") {
      const reorderedItems = [...items];
      const [removed] = reorderedItems.splice(source.index, 1);
      reorderedItems.splice(destination.index, 0, removed);
      setItems(reorderedItems);
    } else if (type === "child") {
      const parentIndex = parseInt(result.source.droppableId.split("-")[1]);
      const reorderedChildren = [...items[parentIndex].children];
      const [removed] = reorderedChildren.splice(source.index, 1);
      reorderedChildren.splice(destination.index, 0, removed);
      const updatedItems = [...items];
      updatedItems[parentIndex].children = reorderedChildren;
      setItems(updatedItems);
    }
  };

  return (
    <>
      <div className="">
        <div className="container mx-auto p-4">
          <DragDropContext onDragEnd={handleDragEnd}>
            <Droppable droppableId="droppable" type="list">
              {(provided) => (
                <div
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  className="p-4 rounded-md shadow-md w-full"
                >
                  <div className="rounded-md shadow">
                    <table className="w-full text-left border-separate border-spacing-y-3">
                      <thead>
                        <tr>
                          <th className="w-10"></th>
                          <th className="px-6 py-3 text-gray-600 w-1/2">
                            Prompts
                          </th>
                          <th className="px-6 py-3 text-gray-600 w-1/2">
                            Column
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((item, index) => (
                          <React.Fragment key={index}>
                            {item.isTablePrompt && (
                              <tr>
                                <td colSpan="3">
                                  <hr className="border-t-4 border-gray-500 w-1/2 mx-auto my-6 rounded" />
                                </td>
                              </tr>
                            )}
                            <Draggable
                              key={`item-${index}`}
                              draggableId={`item-${index}`}
                              index={index}
                            >
                              {(provided) => (
                                <tr
                                  ref={provided.innerRef}
                                  {...provided.draggableProps}
                                  className="hover:bg-gray-50"
                                >
                                  {/* Drag Handle */}
                                  <td
                                    {...provided.dragHandleProps}
                                    className="px-2 cursor-move text-gray-400 w-10"
                                  >
                                    <div className="relative inline-block group">
                                      <RiDragMove2Line />
                                      <span className="absolute bottom-full left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-black text-white text-xs rounded px-2 py-1">
                                        Drag
                                      </span>
                                    </div>
                                  </td>

                                  {/* Prompt Input */}
                                  <td className="px-6 py-3 flex items-center text-gray-800">
                                    <button
                                      onClick={() => handleDeleteItem(index)}
                                      className="bg-red-500 text-white rounded-full p-1 mr-2"
                                    >
                                      <FaMinusCircle size={14} />
                                    </button>
                                    <textarea
                                      type="text"
                                      value={item.prompt}
                                      onChange={(e) =>
                                        handleInputChange(
                                          index,
                                          "prompt",
                                          e.target.value
                                        )
                                      }
                                      className="border border-gray-300 p-2 w-full rounded"
                                      placeholder={
                                        item.isTablePrompt
                                          ? "Enter Table Prompt"
                                          : "Enter Prompt"
                                      }
                                    />
                                  </td>

                                  {/* Column Input */}
                                  <td className="px-6 py-3">
                                    <textarea
                                      type="text"
                                      value={item.column}
                                      onChange={(e) =>
                                        handleInputChange(
                                          index,
                                          "column",
                                          e.target.value
                                        )
                                      }
                                      className="border border-gray-300 p-2 w-full rounded"
                                      placeholder={
                                        item.isTablePrompt
                                          ? "Enter Table Column"
                                          : "Enter Column"
                                      }
                                    />
                                  </td>
                                </tr>
                              )}
                            </Draggable>

                            {/* Add Sub Prompt Button for Table Prompts */}
                            {item.isTablePrompt && (
                              <tr>
                                <td colSpan="3" className="text-center">
                                  <button
                                    onClick={() => handleAddSubPrompt(index)}
                                    className="text-blue-500 hover:underline"
                                  >
                                    + Add Sub Prompt
                                  </button>
                                </td>
                              </tr>
                            )}

                            {/* Child Prompts */}
                            {item.children?.length > 0 && (
                              <Droppable
                                droppableId={`children-${index}`}
                                type="child"
                              >
                                {(provided) => (
                                  <tr>
                                    <td colSpan="3">
                                      <div
                                        ref={provided.innerRef}
                                        {...provided.droppableProps}
                                        className="ml-10 p-4 bg-gray-100 rounded-md"
                                      >
                                        {item.children.map(
                                          (child, childIndex) => (
                                            <Draggable
                                              key={`child-${index}-${childIndex}`}
                                              draggableId={`child-${index}-${childIndex}`}
                                              index={childIndex}
                                            >
                                              {(provided) => (
                                                <div
                                                  ref={provided.innerRef}
                                                  {...provided.draggableProps}
                                                  className="flex items-center my-3 gap-4"
                                                >
                                                  {/* Drag Handle */}
                                                  <div
                                                    {...provided.dragHandleProps}
                                                    className="cursor-move text-gray-400"
                                                  >
                                                    <RiDragMove2Line />
                                                  </div>

                                                  {/* Delete Child Button */}
                                                  <button
                                                    onClick={() =>
                                                      handleDeleteItem(
                                                        index,
                                                        true,
                                                        childIndex
                                                      )
                                                    }
                                                    className="bg-red-500 text-white rounded-full p-1"
                                                  >
                                                    <FaMinusCircle size={14} />
                                                  </button>

                                                  {/* Child Prompt Input */}
                                                  <textarea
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
                                                    className="border border-gray-300 p-2 flex-1 rounded"
                                                    placeholder="Enter Child Prompt"
                                                  />

                                                  {/* Child Column Input */}
                                                  <textarea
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
                                                    className="border border-gray-300 p-2 flex-1 rounded"
                                                    placeholder="Enter Child Column"
                                                  />
                                                </div>
                                              )}
                                            </Draggable>
                                          )
                                        )}
                                        {provided.placeholder}
                                      </div>
                                    </td>
                                  </tr>
                                )}
                              </Droppable>
                            )}

                            {/* Add another <hr> after all children */}
                            {item.isTablePrompt && (
                              <tr>
                                <td colSpan="3">
                                  <hr className="border-t-4 border-gray-500 w-1/2 mx-auto my-6 rounded" />
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        ))}
                        {provided.placeholder}
                      </tbody>
                    </table>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center justify-between mt-6">
                    <div className="flex gap-4">
                      <button
                        onClick={() => handleAddItem(-1)}
                        className="text-blue-500 hover:underline"
                      >
                        + Add Row
                      </button>
                      <button
                        onClick={handleAddTablePrompt}
                        className="text-blue-500 hover:underline"
                      >
                        + Add Table
                      </button>
                    </div>
                    <div className="flex gap-4">
                      <button
                        onClick={handleClear}
                        className="px-5 py-3 bg-black text-white rounded-md"
                      >
                        Clear
                      </button>
                      <button
                        onClick={() => generatePromptSqlQuery(items)}
                        className="px-5 py-3 bg-amber-500 text-white rounded-md hover:bg-amber-600"
                      >
                        Generate Query
                      </button>
                      <button
                        disabled={loading}
                        onClick={handleSubmit}
                        className={`px-4 py-2 rounded-md text-white ${
                          loading
                            ? "bg-blue-400 cursor-not-allowed"
                            : "bg-blue-600 hover:bg-blue-500"
                        }`}
                      >
                        {loading ? "Executing..." : "Execute"}
                      </button>
                      {isModalOpen && (
                        <ParentTableSqlGenerator
                          isOpen={isModalOpen}
                          closeModal={closeModal}
                          item={items}
                        />
                      )}
                    </div>
                  </div>
                </div>
              )}
            </Droppable>
          </DragDropContext>
        </div>

        {/* Trace ID Display */}
        {traceIdResponse.map(({ traceId, data }, index) => {
          const { status, value, request_response, query, files, step } = data;
          const fulfilledData =
            status === "fulfilled" && request_response?.result?.response;

          return (
            <TraceIdTable
              key={traceId}
              index={index}
              traceId={traceId}
              status={status}
              step={step}
              value={value}
              query={query}
              fulfilledData={fulfilledData}
              files={files}
              traceIdResponse={traceIdResponse}
              setTraceIdResponse={setTraceIdResponse}
              data={data}
            />
          );
        })}
      </div>
    </>
  );
};

export default PromptResultTable;
