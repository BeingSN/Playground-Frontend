import React, { useEffect, useState } from "react";
import { FaMinusCircle } from "react-icons/fa";
import { RiDragMove2Line } from "react-icons/ri";

import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import axios from "axios";
// import PromptSqlGenerator from "./PromptSqlGenerator";
import { ENDPOINTS } from "../apiConfig";
import ParentTableSqlGenerator from "./Modals/ParentTableSqlGenerator";
import { Tooltip } from "react-tooltip";
import JsonModal from "./Modals/JsonModal";
import { DragDropContext, Droppable, Draggable } from "react-beautiful-dnd";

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
  data,
}) => {
  // State Management
  console.log("query", query);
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
  console.log("items", items);

  const [isModalOpen, setIsModalOpen] = useState(false);

  const [columnType, setColumnType] = useState("");
  console.log(columnType);

  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);
  const [jsonData, setJsonData] = useState({});

  const handleViewJson = () => {
    setJsonData(data);
    setIsJsonModalOpen(true);
  };

  const closeJsonModal = () => {
    setIsJsonModalOpen(false);
  };
  const [isProcessing, setIsProcessing] = useState(false);

  const [promptSqlQueryItems, setPromptSqlQueriesItems] = useState([]);
  console.log("fullfilled", fulfilledData);
  console.log(promptSqlQueryItems);

  useEffect(() => {
    setPromptSqlQueriesItems(fulfilledData);
  }, [fulfilledData]);

  // Redux file selector
  const uploadedFiles = useSelector((state) => state?.file?.files);

  // useEffect(() => {

  //   if (
  //     status === "fulfilled" &&
  //     fulfilledData &&
  //     Array.isArray(fulfilledData)
  //   ) {
  //     const processFulfilledData = (data) => {
  //       return data.flatMap((item, idx) => {
  //         const processedItems = [];

  //         if (item) {
  //           // Process main item for non-table responses
  //           if (item.text && item.alias) {
  //             processedItems.push({
  //               prompt: query[idx]?.Text || "",
  //               column: item.alias || "",
  //               showIcon: false,
  //               isTablePrompt: false,
  //               result: item.text || "",
  //             });
  //           }

  //           // Process table data if available
  //           if (item.table && Array.isArray(item.table)) {
  //             item.table.forEach((row) => {
  //               row.forEach((nestedItem) => {
  //                 // Map the prompt using the alias from the query array
  //                 const queryPrompt =
  //                   query[idx]?.Table?.queries?.find(
  //                     (q) => q.Alias === nestedItem.alias
  //                   )?.Text || "";

  //                 processedItems.push({
  //                   prompt: queryPrompt, // Use the Text from the query object
  //                   column: nestedItem.alias || "",
  //                   showIcon: false,
  //                   isTablePrompt: true, // Mark as table data
  //                   result: nestedItem.text || "", // Use the text from the nested item
  //                 });
  //               });
  //             });
  //           }
  //         }

  //         return processedItems;
  //       });
  //     };

  //     const processedItems = processFulfilledData(fulfilledData);
  //     setItems(processedItems);
  //   }
  // }, [status, fulfilledData, query]);

  //process the fullfiled data

  // useEffect(() => {
  //   if (
  //     status === "fulfilled" &&
  //     fulfilledData &&
  //     Array.isArray(fulfilledData)
  //   ) {
  //     // const processFulfilledData = (data) => {
  //     //   return data.flatMap((item, idx) => {
  //     //     const processedItems = [];

  //     //     if (item) {
  //     //       // Process main item for non-table responses
  //     //       // Handle array text for table-like data
  //     //       if (item.text && item.alias) {
  //     //         if (Array.isArray(item.text)) {
  //     //           // Specifically handle array of objects (like Items Table)
  //     //           if (
  //     //             item.text.length > 0 &&
  //     //             typeof item.text[0] === "object" &&
  //     //             item.text[0].hasOwnProperty("catalog_code_/_description")
  //     //           ) {
  //     //             // Extract catalog_code_/_description
  //     //             const extractedDescriptions = item.text
  //     //               .map((row) => row["catalog_code_/_description"])
  //     //               .join(", ");

  //     //             processedItems.push({
  //     //               prompt: query[idx]?.Text || "",
  //     //               column: item.alias || "",
  //     //               showIcon: false,
  //     //               isTablePrompt: false,
  //     //               result: extractedDescriptions,
  //     //             });
  //     //           } else {
  //     //             // Fallback for other array types
  //     //             processedItems.push({
  //     //               prompt: query[idx]?.Text || "",
  //     //               column: item.alias || "",
  //     //               showIcon: false,
  //     //               isTablePrompt: false,
  //     //               result: item.text.join(", "),
  //     //             });
  //     //           }
  //     //         } else {
  //     //           // Regular string text handling
  //     //           processedItems.push({
  //     //             prompt: query[idx]?.Text || "",
  //     //             column: item.alias || "",
  //     //             showIcon: false,
  //     //             isTablePrompt: false,
  //     //             result: item.text || "",
  //     //           });
  //     //         }
  //     //       }

  //     //       // Process table data if available
  //     //       if (item.table && Array.isArray(item.table)) {
  //     //         item.table.forEach((row) => {
  //     //           row.forEach((nestedItem) => {
  //     //             // Map the prompt using the alias from the query array
  //     //             const queryPrompt =
  //     //               query[idx]?.Table?.queries?.find(
  //     //                 (q) => q.Alias === nestedItem.alias
  //     //               )?.Text || "";

  //     //             processedItems.push({
  //     //               prompt: queryPrompt,
  //     //               column: nestedItem.alias || "",
  //     //               showIcon: false,
  //     //               isTablePrompt: true,
  //     //               result: nestedItem.text || "",
  //     //             });
  //     //           });
  //     //         });
  //     //       }
  //     //     }

  //     //     return processedItems;
  //     //   });
  //     // };

  //     const processFulfilledData = (data) => {
  //       return data.flatMap((item, idx) => {
  //         const processedItems = [];
  //         const { text, alias } = item;

  //         if (item) {
  //           if (Array.isArray(text)) {
  //             if (text.length > 0 && typeof text[0] === "object") {
  //               // Handle arrays of objects dynamically
  //               text.forEach((row) => {
  //                 // For each object in the array, create a separate input for each property
  //                 Object.entries(row).forEach(([key, value]) => {
  //                   // Dynamically create inputs based on object properties
  //                   processedItems.push({
  //                     prompt: query[idx]?.Text || "",
  //                     column: alias || "",
  //                     showIcon: false,
  //                     isTablePrompt: false,
  //                     result: `${key}: ${value}`, // Display key-value pairs dynamically
  //                   });
  //                 });
  //               });
  //             } else {
  //               // Handle other array types (if needed)
  //               console.warn(
  //                 `Unexpected array format in text for alias: ${alias}`
  //               );
  //             }
  //           } else if (typeof text === "string") {
  //             // Handle simple string case
  //             processedItems.push({
  //               prompt: query[idx]?.Text || "",
  //               column: alias || "",
  //               showIcon: false,
  //               isTablePrompt: false,
  //               result: text,
  //             });
  //           } else {
  //             console.warn(`Unsupported text format for alias: ${alias}`);
  //           }

  //           // Process table data if available (not changed)
  //           if (item.table && Array.isArray(item.table)) {
  //             item.table.forEach((row) => {
  //               row.forEach((nestedItem) => {
  //                 const queryPrompt =
  //                   query[idx]?.Table?.queries?.find(
  //                     (q) => q.Alias === nestedItem.alias
  //                   )?.Text || "";

  //                 processedItems.push({
  //                   prompt: queryPrompt,
  //                   column: nestedItem.alias || "",
  //                   showIcon: false,
  //                   isTablePrompt: true,
  //                   result: nestedItem.text || "",
  //                 });
  //               });
  //             });
  //           }
  //         }

  //         return processedItems;
  //       });
  //     };

  //     const processedItems = processFulfilledData(fulfilledData);
  //     setItems(processedItems);
  //   }
  // }, [status, fulfilledData, query]);

  // useEffect(() => {
  //   if (
  //     status === "fulfilled" &&
  //     fulfilledData &&
  //     Array.isArray(fulfilledData)
  //   ) {
  //     const processFulfilledData = (data) => {
  //       return data.flatMap((item, idx) => {
  //         const processedItems = [];

  //         if (item) {
  //           // Process non-table responses
  //           if (item.text && typeof item.text === "string" && item.alias) {
  //             processedItems.push({
  //               prompt: query[idx]?.Text || "",
  //               column: item.alias || "",
  //               showIcon: false,
  //               isTablePrompt: false,
  //               result: item.text || "",
  //             });
  //           }

  //           // Process table responses
  //           if (item.text && Array.isArray(item.text)) {
  //             // Add individual rows as prompts
  //             item.text.forEach((row) => {
  //               const catalogDescription =
  //                 row["catalog_code_/_description"] || "Unknown Description";

  //               processedItems.push({
  //                 prompt: query[idx]?.Text || "Table Data",
  //                 column: item.alias || "Catalog Code / Description",
  //                 showIcon: item.showIcon || false,
  //                 isTablePrompt: true,
  //                 result: catalogDescription,
  //               });
  //             });

  //             // Add entire table as a formatted string
  //             if (item.alias) {
  //               const tableData = item.text
  //                 .map(
  //                   (row, rowIndex) =>
  //                     `${rowIndex + 1}. ${
  //                       row["catalog_code_/_description"]
  //                     } (Code: ${row.code}, Unit Price: ${
  //                       row.unit_price
  //                     }, Discount: ${row.discount}, Net Amount: ${
  //                       row.net_amount
  //                     })`
  //                 )
  //                 .join("\n");

  //               processedItems.push({
  //                 prompt: query[idx]?.Text || "Table Data",
  //                 column: item.alias || "Items Table",
  //                 showIcon: false,
  //                 isTablePrompt: true,
  //                 result: tableData, // Formatted table rows as readable text
  //               });
  //             }
  //           }
  //         }

  //         return processedItems;
  //       });
  //     };

  //     const processedItems = processFulfilledData(fulfilledData);
  //     setItems(processedItems);
  //   }
  // }, [status, fulfilledData, query]);

  // Trace Status Checking

  // const checkTraceStatus = async (index, newTraceId) => {
  //   const MAX_RETRIES = 10;
  //   let retries = 0;
  //   let currentStatus = "in_progress";

  //   while (currentStatus === "in_progress" && retries < MAX_RETRIES) {
  //     try {
  //       const response = await axios.get(
  //         `https://dev-llm.hachiai.com/slm/v1/trace_id/${newTraceId}`,
  //         {
  //           headers: {
  //             Authorization: `Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm`,
  //           },
  //         }
  //       );

  //       const traceData = response.data;

  //       // Update trace ID response at the specified index
  //       setTraceIdResponse((prevState) => {
  //         const updatedState = [...prevState]; // Copy of the previous state

  //         // Replace element at the index with the new traceId and data
  //         updatedState.splice(index, 1, {
  //           traceId: newTraceId, // Use the trace_id from the response
  //           data: traceData, // Full response data
  //         });

  //         return updatedState; // Return updated state to trigger re-render
  //       });

  //       // Check the trace status for the new trace ID

  //       // Check final status
  //       if (traceData.status === "fulfilled" || traceData.status === "failed") {
  //         currentStatus = traceData.status;

  //         // If failed, reset items to initial state
  //         if (currentStatus === "failed") {
  //           setItems([
  //             {
  //               prompt: "",
  //               column: "",
  //               result: "",
  //               showIcon: false,
  //               isTablePrompt: false,
  //               children: [],
  //             },
  //           ]);
  //         }
  //         break;
  //       }

  //       // Wait and retry
  //       await new Promise((resolve) => setTimeout(resolve, 20000));
  //       retries++;
  //     } catch (error) {
  //       console.error(`Error checking trace ID ${newTraceId}:`, error);
  //       retries++;
  //       await new Promise((resolve) => setTimeout(resolve, 20000));
  //     }
  //   }

  //   // Max retries reached
  //   if (retries >= MAX_RETRIES) {
  //     toast.error(`Max retries reached for trace ID ${newTraceId}`, {
  //       className: "bg-red-100 text-red-600",
  //       position: "top-right",
  //       autoClose: 3000,
  //       theme: "colored",
  //       icon: "🚨",
  //     });
  //     return;
  //   }
  // };

  // const checkTraceStatus = async (index, newTraceId) => {
  //   let currentStatus = "in_progress";

  //   while (currentStatus === "in_progress") {
  //     try {
  //       const response = await axios.get(
  //         // `https://dev-llm.hachiai.com/slm/v1/trace_id/${newTraceId}`,
  //         `${ENDPOINTS.TRACE_ID(newTraceId)}`,
  //         {
  //           headers: {
  //             Authorization: `Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm`,
  //           },
  //         }
  //       );

  //       const traceData = response.data;

  //       // Update trace ID response at the specified index
  //       setTraceIdResponse((prevState) => {
  //         const updatedState = [...prevState]; // Copy of the previous state

  //         // Replace element at the index with the new traceId and data
  //         updatedState.splice(index, 1, {
  //           traceId: newTraceId, // Use the trace_id from the response
  //           data: traceData, // Full response data
  //         });

  //         return updatedState; // Return updated state to trigger re-render
  //       });

  //       // Check the trace status for the new trace ID
  //       if (traceData.status === "fulfilled" || traceData.status === "failed") {
  //         currentStatus = traceData.status;

  //         // If failed, reset items to initial state
  //         if (currentStatus === "failed") {
  //           setItems([
  //             {
  //               prompt: "",
  //               column: "",
  //               result: "",
  //               showIcon: false,
  //               isTablePrompt: false,
  //               children: [],
  //             },
  //           ]);
  //         }
  //         break;
  //       }

  //       // Wait and retry
  //       await new Promise((resolve) => setTimeout(resolve, 30000));
  //     } catch (error) {
  //       console.error(`Error checking trace ID ${newTraceId}:`, error);

  //       // Optional: Handle retry delay for transient issues
  //       await new Promise((resolve) => setTimeout(resolve, 30000));
  //     }
  //   }
  // };

  // useEffect(() => {
  //   if (
  //     query &&
  //     Array.isArray(query) &&
  //     fulfilledData &&
  //     Array.isArray(fulfilledData)
  //   ) {
  //     const processedItems = query.map((queryItem, idx) => {
  //       const fulfilledItem = fulfilledData[idx]; // Get corresponding fulfilled data item

  //       if (queryItem.Text && queryItem.Alias) {
  //         // Handle simple prompts
  //         return {
  //           prompt: queryItem.Text,
  //           column: queryItem.Alias,
  //           showIcon: false,
  //           children: [],
  //           isTablePrompt: false,
  //           result: fulfilledItem?.text || "", // Populate result from fulfilledData
  //         };
  //       } else if (queryItem.Table) {
  //         const { query: tableQuery, queries: tableQueries } = queryItem.Table;

  //         // Parent table prompt
  //         const tablePrompt = {
  //           prompt: tableQuery.Text,
  //           column: tableQuery.Alias,
  //           showIcon: false,
  //           children: [],
  //           isTablePrompt: true,
  //           result: "", // No result for the parent table prompt itself
  //         };

  //         // Child prompts nested under the table
  //         tablePrompt.children = (fulfilledItem?.table || [])
  //           .map((tableRow) => {
  //             return tableQueries.map((childQuery) => {
  //               // Normalize alias and match
  //               const childResult =
  //                 tableRow.find(
  //                   (item) =>
  //                     item.alias?.toLowerCase() ===
  //                     childQuery.Alias.toLowerCase()
  //                 )?.text || "";

  //               return {
  //                 prompt: childQuery.Text,
  //                 column: childQuery.Alias,
  //                 showIcon: false,
  //                 children: [],
  //                 isTablePrompt: false,
  //                 result: childResult, // Populate result
  //               };
  //             });
  //           })
  //           .flat();

  //         return tablePrompt;
  //       }

  //       // Fallback for unexpected cases
  //       return {
  //         prompt: queryItem.Text || "",
  //         column: queryItem.Alias || "",
  //         showIcon: false,
  //         children: [],
  //         isTablePrompt: false,
  //         result: fulfilledItem?.text || "", // Populate fallback result
  //       };
  //     });

  //     setItems(processedItems);
  //   }
  // }, [query, fulfilledData, setItems]);

  useEffect(() => {
    if (
      query &&
      Array.isArray(query) &&
      fulfilledData &&
      Array.isArray(fulfilledData)
    ) {
      // Define a function to format an object into a human-readable string
      const formatText = (item) => {
        if (typeof item === "object" && item !== null) {
          return Object.entries(item)
            .map(([key, value]) => `${key}: ${value}`) // Format key-value pairs
            .join("\n"); // Join each pair with a line break
        }
        return item || ""; // If it's not an object, return it as is
      };

      // Process the fulfilled data items based on the query
      const processedItems = fulfilledData.map((fulfilledItem, idx) => {
        const queryItem = query[idx]; // Get corresponding query item

        // Handle simple prompts
        if (queryItem.Text && queryItem.Alias) {
          return {
            prompt: queryItem.Text,
            column: queryItem.Alias,
            showIcon: false,
            children: [],
            isTablePrompt: false,
            result: Array.isArray(fulfilledItem?.text)
              ? fulfilledItem.text.map((item) => formatText(item)) // Format each array item
              : formatText(fulfilledItem?.text), // Format single item
          };
        } else if (queryItem.Table) {
          const { query: tableQuery, queries: tableQueries } = queryItem.Table;

          // Parent table prompt
          const tablePrompt = {
            prompt: tableQuery.Text,
            column: tableQuery.Alias,
            showIcon: false,
            children: [],
            isTablePrompt: true,
            result: "", // No result for the parent table prompt itself
          };

          // Child prompts nested under the table
          tablePrompt.children = (fulfilledItem?.table || [])
            .map((tableRow) => {
              return tableQueries.map((childQuery) => {
                // Normalize alias and match
                const childResult =
                  tableRow.find(
                    (item) =>
                      item.alias?.toLowerCase() ===
                      childQuery.Alias.toLowerCase()
                  )?.text || "";

                return {
                  prompt: childQuery.Text,
                  column: childQuery.Alias,
                  showIcon: false,
                  children: [],
                  isTablePrompt: false,
                  result: Array.isArray(childResult)
                    ? childResult.map((item) => formatText(item)) // Format each array item
                    : formatText(childResult), // Format single item
                };
              });
            })
            .flat();

          return tablePrompt;
        }

        // Fallback for unexpected cases
        return {
          prompt: queryItem.Text || "",
          column: queryItem.Alias || "",
          showIcon: false,
          children: [],
          isTablePrompt: false,
          result: Array.isArray(fulfilledItem?.text)
            ? fulfilledItem.text.map((item) => formatText(item)) // Format each array item
            : formatText(fulfilledItem?.text), // Format single item
        };
      });

      // Set the state with the processedItems where each entry corresponds to an individual element
      setItems(processedItems);
    }
  }, [query, fulfilledData, setItems]);

  const checkTraceStatus = async (index, newTraceId) => {
    let currentStatus = "in_progress";

    while (currentStatus === "in_progress") {
      try {
        const response = await axios.get(`${ENDPOINTS.TRACE_ID(newTraceId)}`, {
          headers: {
            Authorization: `Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm`,
          },
        });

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
        await new Promise((resolve) => setTimeout(resolve, 30000));
      } catch (error) {
        console.error(`Error checking trace ID ${newTraceId}:`, error);

        // Exit immediately if status code is 403
        if (error.response && error.response.status === 403) {
          console.error(`Trace ID ${newTraceId} access forbidden.`);
          break;
        }

        // Optional: Handle retry delay for transient issues
        await new Promise((resolve) => setTimeout(resolve, 30000));
      }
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

  // const handleAddItem = (index) => {
  //   const newItem = {
  //     prompt: "",
  //     column: "",
  //     result: "",
  //     showIcon: false,
  //     isTablePrompt: false,
  //   };

  //   setItems((prev) =>
  //     index === -1
  //       ? [...prev, newItem]
  //       : prev.map((item, i) =>
  //           i === index
  //             ? { ...item, children: [...(item.children || []), newItem] }
  //             : item
  //         )
  //   );
  // };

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

  // const handleSubmit = async (executingIndex, fileName) => {
  //   if (!uploadedFiles?.length) {
  //     toast.error("No files uploaded");
  //     return;
  //   }

  //   setIsProcessing(true);
  //   const newTraceIds = [];

  //   try {
  //     const fileExist = uploadedFiles.find((file) => {
  //       // eslint-disable-next-line eqeqeq
  //       return file.name == fileName;
  //     });
  //     const formData = new FormData();

  //     const payload = {
  //       Queries: items.map((item) => ({
  //         ...(item.isTablePrompt
  //           ? {
  //               Table: {
  //                 query: {
  //                   Text: item.prompt,
  //                   Alias: item.column,
  //                 },
  //                 queries: (item.children || []).map((child) => ({
  //                   Text: child.prompt,
  //                   Alias: child.column,
  //                 })),
  //               },
  //             }
  //           : {
  //               Text: item.prompt,
  //               Alias: item.column,
  //             }),
  //       })),
  //     };

  //     formData.append("files", fileExist);
  //     formData.append("query", JSON.stringify(payload));

  //     const response = await fetch(`${ENDPOINTS.QNA_ASYNC}`, {
  //       method: "POST",
  //       headers: {
  //         Authorization: "Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm",
  //       },
  //       body: formData,
  //     });

  //     if (response.status === 200) {
  //       toast.success(`${fileName} is being processed please wait`, {
  //         className: "bg-green-100 text-green-600",
  //         position: "top-right",
  //         autoClose: 3000,
  //         theme: "colored",
  //         icon: "✅",
  //       });
  //     }

  //     const result = await response.json();
  //     if (result?.trace_id) {
  //       newTraceIds.push(result.trace_id);
  //     }

  //     // Start checking trace status for the new trace IDs
  //     newTraceIds.forEach((traceId, index) => {
  //       checkTraceStatus(executingIndex, traceId);
  //     });
  //   } catch (error) {
  //     console.error("Upload error:", error);
  //     toast.error(error.message);
  //   } finally {
  //     setIsProcessing(false);
  //   }
  // };

  const handleSubmit = async (executingIndex, fileName) => {
    if (isProcessing) return; // Prevent multiple executions

    if (!uploadedFiles?.length) {
      toast.error("No files uploaded");
      return;
    }

    // Validate that all prompts and columns are filled
    const invalidItem = items.find(
      (item) => !item.prompt.trim() || !item.column.trim()
    );

    if (invalidItem) {
      toast.error("Please fill the prompt and column before executing.", {
        className: "bg-red-100 text-red-600",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "🚨",
      });
      return;
    }

    setIsProcessing(true);
    const newTraceIds = [];
    try {
      // eslint-disable-next-line eqeqeq
      const fileExist = uploadedFiles.find((file) => file.name == fileName);

      if (!fileExist) {
        toast.error("File not found");
        return;
      }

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

      const response = await fetch(`${ENDPOINTS.QNA_ASYNC}`, {
        method: "POST",
        headers: {
          Authorization: "Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm",
        },
        body: formData,
      });

      if (response.status === 200) {
        toast.success(`${fileName} is being processed, please wait`, {
          className: "bg-green-100 text-green-600",
          position: "top-right",
          autoClose: 3000,
          theme: "colored",
          icon: "✅",
        });
      }

      const result = await response.json();
      if (result?.trace_id) {
        newTraceIds.push(result.trace_id);
      }

      // Start checking trace status for the new trace IDs
      newTraceIds.forEach((traceId) => {
        checkTraceStatus(executingIndex, traceId);
      });
    } catch (error) {
      console.error("Upload error:", error);
      toast.error(error.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFailedSubmit = async (executingIndex, files) => {
    const fileName = files[0];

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

      const response = await fetch(`${ENDPOINTS.QNA_ASYNC}`, {
        method: "POST",
        headers: {
          Authorization: "Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm",
        },
        body: formData,
      });

      if (response.stats === 200) {
        toast.success(`${fileName} is being processed please wait`, {
          className: "bg-green-100 text-green-600",
          position: "top-right",
          autoClose: 3000,
          theme: "colored",
          icon: "✅",
        });
      }

      const result = await response.json();
      if (result?.trace_id) {
        newTraceIds.push(result.trace_id);
      }

      // Start checking trace status for the new trace IDs
      newTraceIds.forEach((traceId) => {
        checkTraceStatus(executingIndex, traceId); // Pass executingIndex here
      });
    } catch (error) {
      console.error("Upload error:", error);
      toast.error(error.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClear = (index, traceId) => {
    console.log("traceId in handleClear", traceId);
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
    setTraceIdResponse((prevState) => {
      const updatedState = [...prevState]; // Copy of the previous state

      // Replace element at the index with the new traceId and data
      updatedState.splice(index, 1);

      return updatedState; // Return updated state to trigger re-render
    });
    toast.success("Table removed successfully", {
      className: "bg-green-100 text-white",
      position: "top-right",
      autoClose: 3000,
      theme: "colored",
      icon: "🚀",
    });
  };

  const generatePromptSqlQuery = (state) => {
    console.log("state for sql generation", state);
    // debugger;
    // Check if any object in the state array has isTablePrompt === true
    let isTablePrompt = false;

    for (let i = 0; i < state.length; i++) {
      if (state[i].isTablePrompt) {
        isTablePrompt = true;
        break; // Exit the loop as soon as we find a match
      }
    }

    // Set columnType based on the result of the check
    if (isTablePrompt) {
      setColumnType("Table");
    } else {
      setColumnType("Common");
    }

    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
  };

  const handleAddSubPrompt = (index) => {
    const updatedItems = [...items];
    updatedItems[index].children.push({
      prompt: "",
      column: "",
      showIcon: false,
    });
    setItems(updatedItems);
  };

  const handleAddTable = () => {
    const updatedItems = [...items];
    updatedItems.push({
      prompt: "",
      column: "",
      showIcon: false,
      children: [],
      isTablePrompt: true, // Mark it as a table prompt
    });
    setItems(updatedItems);
  };

  const handleAddRow = () => {
    const updatedItems = [...items];
    updatedItems.push({
      prompt: "",
      column: "",
      result: "",
      children: [],
      isTablePrompt: false, // Mark it as a regular row, not a table prompt
    });
    setItems(updatedItems);
  };

  // Function to check and truncate file names if too long
  const getFileName = (fileNames) => {
    const MAX_LENGTH = 30;
    if (!fileNames || fileNames.length === 0) return "";

    const fileName = fileNames.join(", ");

    if (fileName.length > MAX_LENGTH) {
      const truncatedName = fileName.substring(0, MAX_LENGTH) + "...";
      return (
        <>
          <span
            data-tooltip-id="fileNameTooltip"
            data-tooltip-content={fileName}
          >
            {truncatedName}
          </span>
          <Tooltip
            id="fileNameTooltip"
            style={{ fontSize: "10px" }} // Set tooltip font size to 10px
          />
        </>
      );
    }

    return fileName;
  };

  const onDragEnd = (result) => {
    const { source, destination, type } = result;

    // If the item is dropped outside of the droppable area, do nothing
    if (!destination) {
      return;
    }

    // If the item is dropped at the same position, do nothing
    if (
      source.index === destination.index &&
      source.droppableId === destination.droppableId
    ) {
      return;
    }

    if (type === "list") {
      const updatedItems = [...items];
      const [removed] = updatedItems.splice(source.index, 1);
      updatedItems.splice(destination.index, 0, removed);
      setItems(updatedItems);
    } else if (type === "child") {
      const parentIndex = source.droppableId.split("-")[1];
      const updatedItems = [...items];
      const parent = updatedItems[parentIndex];
      const updatedChildren = [...parent.children];

      const [removed] = updatedChildren.splice(source.index, 1);
      updatedChildren.splice(destination.index, 0, removed);

      updatedItems[parentIndex] = {
        ...parent,
        children: updatedChildren,
      };

      setItems(updatedItems);
    }
  };

  // const handleDragEnd = (result) => {
  //   const { source, destination } = result;
  //   if (!destination) return;

  //   const updatedItems = Array.from(items);

  //   // If the drag ends within the same list (reordering items)
  //   if (source.droppableId === destination.droppableId) {
  //     const [movedItem] = updatedItems.splice(source.index, 1);
  //     updatedItems.splice(destination.index, 0, movedItem);
  //     setItems(updatedItems);
  //   } else {
  //     // If the drag ends across lists (moving a child from one parent to another)
  //     const sourceParentIndex = parseInt(
  //       source.droppableId.replace("parent-", "")
  //     );
  //     const destinationParentIndex = parseInt(
  //       destination.droppableId.replace("parent-", "")
  //     );

  //     const sourceParent = updatedItems[sourceParentIndex];
  //     const destinationParent = updatedItems[destinationParentIndex];

  //     const [movedChild] = sourceParent.children.splice(source.index, 1);
  //     destinationParent.children.splice(destination.index, 0, movedChild);

  //     setItems(updatedItems);
  //   }
  // };

  return (
    <div className="trace-id-table mt-10 p-4 border rounded-md shadow">
      <div className="flex flex-col items-center justify-center">
        <div className="flex flex-col justify-center items-center gap-6 ">
          <h3 className="font-bold text-lg">
            <div
              className={`flex ${
                files.join(", ").length > 40
                  ? "flex-col items-center gap-2"
                  : "flex-row items-center"
              }`}
            >
              <span className="mr-1">File&nbsp;Name:</span>

              <div
                className={`inline-block w-full max-w-[500px] break-words overflow-wrap break-word whitespace-normal ${
                  files.join(", ").length > 40
                    ? "text-sm text-center"
                    : "text-base text-left"
                }`}
              >
                {files.join(", ")}
              </div>
            </div>
          </h3>
          <h3
            className={`h4 font-bold ${
              step.length > 40 ? "text-sm" : "text-md"
            }`}
          >
            Step: {step}
          </h3>
        </div>
        <div className="status mt-6 flex flex-col items-center justify-center">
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
          {status === "in_progress" && (
            <div className="mt-4 text-sm text-gray-500">TraceId: {traceId}</div>
          )}
        </div>
      </div>

      {/* {status === "fulfilled" && (
        <div className="p-4 rounded-md shadow-md w-full">
          <div className="rounded-md shadow">
            <table className="text-left border-separate border-spacing-y-2 w-full">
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
                          placeholder={`${
                            items.isTablePrompt
                              ? "Enter Table Prompt"
                              : "Enter Prompt"
                          }`}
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
                          placeholder={`${
                            items.isTablePrompt
                              ? "Enter Table Column "
                              : "Enter Column"
                          }`}
                        />
                      </td>
                      <td className="px-4 py-2">
                        <input
                          type="text"
                          value={item.result || ""}
                          readOnly
                          className="border p-2 w-full"
                          placeholder="Result"
                        />
                      </td>
                    </tr>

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
                            placeholder="Enter Child Prompt"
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
                            placeholder="Enter Child Column"
                          />
                        </td>
                        <td className="px-4 py-2">
                          <input
                            type="text"
                            value={child.result || ""} // Bind the child's result here
                            readOnly
                            className="border p-2 w-full"
                            placeholder="Result"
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
                onClick={handleAddRow}
                className="text-blue-500 hover:underline"
              >
                + Add Row
              </button>
              <button
                onClick={handleAddTable}
                className="text-blue-500 hover:underline"
              >
                + Add Table
              </button>
            </div>
            <div className="flex gap-4">
              <button
                onClick={() => handleClear(index, traceId)}
                className="px-4 py-2 bg-black text-white rounded-md"
              >
                Clear
              </button>
              <button
                onClick={handleViewJson}
                className="px-4 py-2 bg-purple-500 text-white rounded-md"
              >
                View Json
              </button>

              {isJsonModalOpen && (
                <JsonModal
                  isOpen={isJsonModalOpen}
                  closeModal={closeJsonModal}
                  data={jsonData} // Pass the JSON data to the modal
                  file={getFileName(files)}
                />
              )}

              <button
                onClick={() => generatePromptSqlQuery(items, index)}
                className="px-4 py-2 bg-amber-500 text-white rounded-md hover:bg-amber-600"
              >
                Generate Query
              </button>
              <button
                onClick={() => handleSubmit(index, files)}
                disabled={isProcessing}
                className={`px-4 py-2 text-white rounded-md ${
                  isProcessing
                    ? "bg-blue-400 opacity-50 cursor-not-allowed"
                    : "bg-blue-600 hover:bg-blue-700"
                }`}
              >
                {isProcessing ? "Executing..." : "Execute"}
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
          <div className="mt-4 text-sm text-gray-500">TraceId: {traceId}</div>
        </div>
      )} */}

      {/* with distinguish line and drag and drop
       */}
      <DragDropContext onDragEnd={onDragEnd}>
        {status === "fulfilled" && (
          <div className="p-4 rounded-md shadow-md w-full">
            <div className="rounded-md shadow-lg">
              <Droppable droppableId="table" type="list">
                {(provided) => (
                  <table
                    className="text-left border-separate border-spacing-y-3 w-full"
                    {...provided.droppableProps}
                    ref={provided.innerRef}
                  >
                    <thead>
                      <tr>
                        <th className="px-6 py-3 text-gray-600 w-1/3">
                          Prompt
                        </th>
                        <th className="px-6 py-3 text-gray-600 w-1/3">
                          Column
                        </th>
                        <th className="px-6 py-3 text-gray-600 w-1/3">
                          Result
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, index) => (
                        <Draggable
                          key={index}
                          draggableId={String(index)}
                          index={index}
                        >
                          {(provided) => (
                            <>
                              {/* Top horizontal line for Table Prompts */}
                              {item.isTablePrompt && (
                                <tr>
                                  <td colSpan="3">
                                    <hr className="border-t-4 border-gray-500 w-1/2 mx-auto my-6 rounded" />
                                  </td>
                                </tr>
                              )}

                              {/* Parent Prompt */}
                              <tr
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                {...provided.dragHandleProps}
                                className="hover:bg-gray-100"
                              >
                                <td className="px-6 py-3 flex items-center text-gray-800">
                                  <RiDragMove2Line className="cursor-move mr-3" />
                                  <button
                                    onClick={() => handleDeleteItem(index)}
                                    className="bg-red-500 text-white rounded-full p-1 mr-4"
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
                                    placeholder={`${
                                      item.isTablePrompt
                                        ? "Enter Table Prompt"
                                        : "Enter Prompt"
                                    }`}
                                  />
                                </td>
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
                                    placeholder={`${
                                      item.isTablePrompt
                                        ? "Enter Table Column "
                                        : "Enter Column"
                                    }`}
                                  />
                                </td>
                                <td className="px-6 py-3">
                                  <textarea
                                    type="text"
                                    value={item.result || ""}
                                    readOnly
                                    className="border border-gray-300 p-2 w-full rounded"
                                    placeholder="Result"
                                  />
                                </td>
                              </tr>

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

                              {/* Children Nested Under Parent */}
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
                                                      <FaMinusCircle
                                                        size={14}
                                                      />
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

                                                    {/* Child Result Input */}
                                                    <textarea
                                                      type="text"
                                                      value={child.result || ""}
                                                      readOnly
                                                      className="border border-gray-300 p-2 flex-1 rounded"
                                                      placeholder="Result"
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

                              {/* Bottom horizontal line for Table Prompts */}
                              {item.isTablePrompt &&
                                item.children?.length > 0 && (
                                  <tr>
                                    <td colSpan="3">
                                      <hr className="border-t-4 border-gray-500 w-1/2 mx-auto my-6 rounded" />
                                    </td>
                                  </tr>
                                )}
                            </>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </tbody>
                  </table>
                )}
              </Droppable>

              {/* Add Row and Add Table Buttons */}
              <div className="flex items-center justify-between mt-6 mx-4">
                <div className="flex gap-4">
                  <button
                    onClick={handleAddRow}
                    className="text-blue-500 hover:underline"
                  >
                    + Add Row
                  </button>
                  <button
                    onClick={handleAddTable}
                    className="text-blue-500 hover:underline"
                  >
                    + Add Table
                  </button>
                </div>

                <div className="flex gap-6">
                  <button
                    onClick={() => handleClear(index, traceId)}
                    className="px-5 py-3 bg-black text-white rounded-lg"
                  >
                    Clear
                  </button>
                  <button
                    onClick={handleViewJson}
                    className="px-5 py-3 bg-purple-500 text-white rounded-lg"
                  >
                    View Json
                  </button>

                  {isJsonModalOpen && (
                    <JsonModal
                      isOpen={isJsonModalOpen}
                      closeModal={closeJsonModal}
                      data={jsonData}
                      file={getFileName(files)}
                    />
                  )}

                  <button
                    onClick={() => generatePromptSqlQuery(items, index)}
                    className="px-5 py-3 bg-amber-500 text-white rounded-lg hover:bg-amber-600"
                  >
                    Generate Query
                  </button>
                  <button
                    onClick={() => handleSubmit(index, files)}
                    disabled={isProcessing}
                    className={`px-5 py-3 text-white rounded-lg ${
                      isProcessing
                        ? "bg-blue-400 opacity-50"
                        : "bg-blue-600 hover:bg-blue-700"
                    }`}
                  >
                    {isProcessing ? "Executing..." : "Execute"}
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
              <div className="mt-6 text-sm text-gray-500 ml-4">
                TraceId: {traceId}
              </div>
            </div>
          </div>
        )}
      </DragDropContext>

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
                          <textarea
                            type="text"
                            value={item.prompt || ""}
                            onChange={(e) =>
                              handleInputChange(index, "prompt", e.target.value)
                            }
                            className="border p-2 w-full"
                            placeholder={"Enter Prompt"}
                          />
                        </td>
                        <td className="px-4 py-2">
                          <textarea
                            type="text"
                            value={item.column || ""}
                            onChange={(e) =>
                              handleInputChange(index, "column", e.target.value)
                            }
                            className="border p-2 w-full"
                            placeholder={"Enter Column"}
                          />
                        </td>
                      </tr>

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
                            <textarea
                              type="text"
                              value={child.prompt || ""}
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
                              placeholder="Enter Child Prompt"
                            />
                          </td>
                          <td className="px-4 py-2">
                            <textarea
                              type="text"
                              value={child.column || ""}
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
                              placeholder="Enter Child Column"
                            />
                          </td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between mt-4 mx-4">
              <div className="flex gap-2">
                <button
                  onClick={handleAddRow}
                  className="text-blue-500 hover:underline"
                >
                  + Add Row
                </button>
                <button
                  onClick={handleAddTable}
                  className="text-blue-500 hover:underline"
                >
                  + Add Table
                </button>
              </div>
              <div className="flex gap-4">
                <button
                  onClick={handleClear}
                  className="px-4 py-2 bg-black text-white rounded-md"
                >
                  Clear
                </button>
                <button
                  onClick={handleViewJson}
                  className="px-5 py-3 bg-purple-500 text-white rounded-lg"
                >
                  View Json
                </button>
                {isJsonModalOpen && (
                  <JsonModal
                    isOpen={isJsonModalOpen}
                    closeModal={closeJsonModal}
                    data={jsonData}
                    file={getFileName(files)}
                  />
                )}
                <button
                  onClick={() => handleFailedSubmit(index, files)}
                  disabled={isProcessing}
                  className={`px-4 py-2 bg-blue-600 text-white rounded-md ${
                    isProcessing ? "opacity-50 cursor-not-allowed" : ""
                  }`}
                >
                  {isProcessing ? "Executing..." : "Execute"}
                </button>
              </div>
            </div>
            <div className="mt-4 text-sm text-gray-500 ml-4">
              TraceId: {traceId}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TraceIdTable;
