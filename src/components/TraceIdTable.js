import React, { useContext, useEffect, useState } from "react";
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
import { GlobalStateContext } from "../Context/appContext";
import { RxCross2 } from "react-icons/rx";
import { Listbox } from "@headlessui/react";
import { ChevronDownIcon } from "@heroicons/react/20/solid";
import { generateUUID, strictFileMatch } from "../helpers";

const dataTypes = [
  { value: "string", label: "string" },
  { value: "number", label: "number" },
  { value: "boolean", label: "boolean" },
  { value: "integer", label: "integer" },
  { value: "date-time", label: "date-time" },
  { value: "array", label: "array" },
];
// eslint-disable-next-line
const DataTypeSelect = ({ value, onChange, isTablePrompt }) => {
  const options = isTablePrompt
    ? [{ value: "array", label: "array" }]
    : dataTypes;
  const defaultValue = isTablePrompt ? "array" : "text";

  return (
    <Listbox value={value || defaultValue} onChange={onChange}>
      <div className="relative w-fit">
        <Listbox.Button className="flex items-center gap-2 focus:outline-none">
          <span className="inline-block border border-purple-400 bg-purple-50 text-purple-700 rounded-md px-3 py-1 text-sm transition">
            {options.find((dt) => dt.value === (value || defaultValue))
              ?.label || "Select"}
          </span>
          <ChevronDownIcon className="h-5 w-5 text-gray-400" />
        </Listbox.Button>
        <Listbox.Options
          className="absolute z-10 w-28 bg-white border border-gray-200 rounded-md shadow-lg"
          style={{
            top: "100%",
            left: 0,
            transform: "translateY(4px)",
            marginTop: 0,
            maxHeight: "200px",
            overflowY: "auto",
          }}
        >
          {options.map((dt) => (
            <Listbox.Option
              key={dt.value}
              value={dt.value}
              className={({ active }) =>
                `cursor-pointer select-none py-2 px-4 ${
                  active ? "bg-purple-100 text-purple-700" : "text-gray-900"
                }`
              }
            >
              {dt.label}
            </Listbox.Option>
          ))}
        </Listbox.Options>
      </div>
    </Listbox>
  );
};

const TraceIdTable = ({
  index,
  traceId,
  status,
  step,
  value,
  query,
  fulfilledData,
  files,
  playgroundCompareTraceIdsResponse,
  setplaygroundCompareTraceIdsResponse,
  data,
  estimated_time,
  selectedService,
  systemPrompt,
  selectedFileForPreview,
}) => {
  // ✅ Must be the very first logic — above all hooks
  // if (selectedFileForPreview && files?.length > 0) {
  //   const matchesSelectedFile = files.some(
  //     (fileName) => fileName === selectedFileForPreview.name
  //   );

  //   if (!matchesSelectedFile) {
  //     return null;
  //   }
  // }

  // State Management
  const { baseUrl, apiKey, secondaryFiles, enableConfidenceScore } =
    useContext(GlobalStateContext);

  const [items, setItems] = useState([
    {
      prompt: "",
      column: "",
      name: "",
      result: "",
      showIcon: false,
      isTablePrompt: false,
      children: [],
      dataType: "",
      isRequired: null,
      renderlineBelow: false,
      id: generateUUID(),
    },
  ]);
  console.log(" Trace ID items", items);

  const [isModalOpen, setIsModalOpen] = useState(false);

  const [columnType, setColumnType] = useState("");
  console.log(columnType, setColumnType);

  console.log("selectedFile", selectedFileForPreview);
  console.log("response trace", playgroundCompareTraceIdsResponse);

  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);
  const [jsonData, setJsonData] = useState({});
  const [showConfidence, setShowConfidence] = useState(false);

  const handleViewJson = () => {
    setJsonData(data);
    setIsJsonModalOpen(true);
  };

  const closeJsonModal = () => {
    setIsJsonModalOpen(false);
  };
  const [isProcessing, setIsProcessing] = useState(false);

  const [promptSqlQueryItems, setPromptSqlQueriesItems] = useState([]);
  console.log(promptSqlQueryItems);

  useEffect(() => {
    setPromptSqlQueriesItems(fulfilledData);
  }, [fulfilledData]);

  // Redux file selector
  const uploadedFiles = useSelector((state) => state?.file?.files);

  //new with exact mapping
  useEffect(() => {
    if (
      !query?.length ||
      !playgroundCompareTraceIdsResponse?.length ||
      !traceId
    )
      return;

    try {
      const traceData = playgroundCompareTraceIdsResponse.find(
        (response) => response.traceId === String(traceId)
      );
      console.log("Trace Data:", traceData);
      console.log("Query:", query);

      // Handle multiple response structures
      let responseArray = [];

      // Structure 1: data.request_response.result.response
      if (traceData?.data?.request_response?.result?.response) {
        responseArray = traceData.data.request_response.result.response;
      }
      // Structure 2: data.result.response (direct)
      else if (traceData?.data?.result?.response) {
        responseArray = traceData.data.result.response;
      }
      // Structure 3: Parse from data.value JSON string
      else if (traceData?.data?.value) {
        try {
          const parsedValue = JSON.parse(traceData.data.value);
          responseArray = parsedValue.result?.response || [];
        } catch (e) {
          console.warn("Failed to parse data.value:", e);
        }
      }
      // Structure 4: Check if data is directly in the root
      else if (traceData?.request_response?.result?.response) {
        responseArray = traceData.request_response.result.response;
      }
      // Structure 5: Use fulfilledData prop directly (fallback)
      else if (fulfilledData && Array.isArray(fulfilledData)) {
        responseArray = fulfilledData;
      }

      console.log("🔍 DEBUG: Response structure detected:", {
        hasRequestResponse: !!traceData?.data?.request_response,
        hasResult: !!traceData?.data?.result,
        hasValue: !!traceData?.data?.value,
        hasDirectRequestResponse: !!traceData?.request_response,
        hasFulfilledData: !!fulfilledData,
        fulfilledDataLength: fulfilledData?.length,
        responseArrayLength: responseArray?.length,
        traceDataKeys: Object.keys(traceData?.data || {}),
        requestResponseKeys: Object.keys(
          traceData?.data?.request_response || {}
        ),
        directRequestResponseKeys: Object.keys(
          traceData?.request_response || {}
        ),
      });
      console.log("Response Array:", responseArray);
      console.log("Full traceData:", traceData);

      // Check if confidence scores should be shown
      // Show if: 1) Checkbox is enabled, OR 2) Response has confidence values
      let hasConfidence = enableConfidenceScore || false;

      // Also check for confidence in responseArray (if not already true from checkbox)
      if (!hasConfidence && responseArray && Array.isArray(responseArray)) {
        hasConfidence = responseArray.some((item) => {
          // Check direct items for confidence
          if (item?.confidence !== null && item?.confidence !== undefined) {
            return true;
          }
          // Check table items for confidence
          if (item?.table && Array.isArray(item.table)) {
            return item.table.some((row) =>
              row.some(
                (cell) =>
                  cell?.confidence !== null && cell?.confidence !== undefined
              )
            );
          }
          return false;
        });
      }

      console.log("Enable Confidence Score Checkbox:", enableConfidenceScore);
      console.log("Has confidence scores in response:", hasConfidence);

      const processedItems = query.map((queryItem) => {
        console.log("Processing Query Item:", queryItem);
        if (queryItem.Table) {
          const tableResponse = responseArray.find((item) =>
            Array.isArray(item.table)
          );
          const tableData = tableResponse?.table || [];
          const { queries: tableQueries } = queryItem.Table;
          console.log("Table Queries:", tableQueries);

          const rowBasedQueries = [];
          tableData.forEach((row, rowIndex) => {
            tableQueries.forEach((columnQuery, columnIndex) => {
              console.log("Column Query:", columnQuery);
              const columnData = row.find(
                (cell) => cell.alias === columnQuery.Alias
              );

              // Also check if query has confidence thresholds defined
              if (
                !hasConfidence &&
                columnQuery?.Confidence_Threshold !== null &&
                columnQuery?.Confidence_Threshold !== undefined
              ) {
                hasConfidence = true;
              }

              rowBasedQueries.push({
                prompt: columnQuery.Text,
                column: columnQuery.Alias,
                name: columnQuery.Alias,
                showIcon: false,
                result: (() => {
                  const text = columnData?.text || "";
                  if (typeof text === "object" && text !== null) {
                    return JSON.stringify(text, null, 2);
                  }
                  return text;
                })(),
                confidenceScore: columnData?.confidence || null,
                renderlineBelow: columnIndex === tableQueries.length - 1,
                dataType: columnQuery.Type || "text",
                isRequired: columnQuery.IsRequired === true,
                promptOrder: columnIndex + 1,
                confidenceThreshold: columnQuery?.Confidence_Threshold ?? null,
                id: generateUUID(),
              });
            });
          });

          // Also check if query has confidence thresholds defined
          if (
            !hasConfidence &&
            queryItem.Table?.query?.Confidence_Threshold !== null &&
            queryItem.Table?.query?.Confidence_Threshold !== undefined
          ) {
            hasConfidence = true;
          }

          return {
            prompt: queryItem.Table.query.Text || "",
            column: queryItem.Table.query.Alias || "items_table",
            name: queryItem.Table.query.Alias || "",
            showIcon: false,
            children: rowBasedQueries,
            isTablePrompt: true,
            result: [],
            dataType: "array",
            isRequired: queryItem.Table.query.IsRequired === true,
            promptOrder: 1,
            confidenceThreshold:
              queryItem.Table.query?.Confidence_Threshold ?? null,
            id: generateUUID(),
          };
        }

        // Process non-table prompts
        const response = responseArray.find(
          (item) => item.alias === queryItem.Alias
        );
        console.log("Non-table Query Item:", queryItem);

        // Also check if query has confidence thresholds defined
        if (
          !hasConfidence &&
          queryItem?.Confidence_Threshold !== null &&
          queryItem?.Confidence_Threshold !== undefined
        ) {
          hasConfidence = true;
        }
        return {
          prompt: queryItem.Text || "",
          column: queryItem.Alias || "",
          name: queryItem.Alias,
          showIcon: false,
          children: [],
          isTablePrompt: false,
          result: (() => {
            const text = response?.text || "";
            if (typeof text === "object" && text !== null) {
              return JSON.stringify(text, null, 2);
            }
            return text;
          })(),
          confidenceScore: response?.confidence || null,
          dataType: queryItem.Type || "text",
          isRequired: queryItem.IsRequired === true,
          promptOrder: 1,
          confidenceThreshold: queryItem?.Confidence_Threshold ?? null,
          id: generateUUID(),
        };
      });

      // Sort items by promptOrder
      const sortedItems = processedItems.sort(
        (a, b) => a.promptOrder - b.promptOrder
      );
      console.log("Final Processed Items:", sortedItems);
      setItems(sortedItems);
      setShowConfidence(hasConfidence);
    } catch (error) {
      console.error("Error processing data:", error);
    }
  }, [
    query,
    playgroundCompareTraceIdsResponse,
    enableConfidenceScore,
    traceId,
    fulfilledData,
  ]);

  const checkTraceStatus = async (index, newTraceId) => {
    let currentStatus = "in_progress";

    while (currentStatus === "in_progress") {
      try {
        const response = await axios.get(`${ENDPOINTS.TRACE_ID(newTraceId)}`, {
          headers: {
            Authorization: `Bearer ${
              apiKey?.trim()
                ? apiKey.trim()
                : "20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm"
            }`,
          },
        });

        const traceData = response.data;

        // **KEY FIX**: Update the specific index instead of replacing
        setplaygroundCompareTraceIdsResponse((prevState) => {
          const updatedState = [...prevState];

          // Update only the entry at the specified index
          if (updatedState[index]) {
            updatedState[index] = {
              traceId: newTraceId,
              data: traceData,
            };
          }

          return updatedState;
        });

        if (traceData.status === "fulfilled" || traceData.status === "failed") {
          currentStatus = traceData.status;

          if (currentStatus === "failed") {
            setItems([
              {
                prompt: "",
                column: "",
                name: "",
                result: "",
                showIcon: false,
                isTablePrompt: false,
                children: [],
                dataType: "",
                isRequired: null,
                id: generateUUID(),
              },
            ]);
          }
          break;
        }

        await new Promise((resolve) => setTimeout(resolve, 30000));
      } catch (error) {
        console.error(`Error checking trace ID ${newTraceId}:`, error);

        if (error.response && error.response.status === 403) {
          console.error(`Trace ID ${newTraceId} access forbidden.`);
          break;
        }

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

  const handleSubmit = async (executingIndex, fileNameArray) => {
    if (isProcessing) return;

    if (!uploadedFiles?.length) {
      toast.error("No files uploaded");
      return;
    }

    const actualFileName =
      Array.isArray(fileNameArray) && fileNameArray.length > 0
        ? fileNameArray[0].trim()
        : "";

    if (!actualFileName) {
      toast.error("Invalid file name");
      return;
    }

    const invalidItem = items.find(
      (item) => !item.prompt?.trim() || !item.column?.trim()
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

    try {
      const fileExist = uploadedFiles.find(
        (file) => file.name.toLowerCase() === actualFileName.toLowerCase()
      );

      if (!fileExist) {
        toast.error("File not found");
        return;
      }

      const formData = new FormData();

      const systemPromptObj = systemPrompt?.trim()
        ? {
            [selectedService === "vision_quest;minicmp2_6"
              ? "vision_quest;minicmp2_6"
              : "reducto"]: {
              system_prompt: systemPrompt,
            },
            options: "json string object",
            advance_options: "json advance options",
            experimental_options: "These are experimental options",
            array_extract: "Json array extract",
          }
        : null;

      // Your existing deduplication logic here...
      const finalItemsMap = new Map();
      const tableItemsMap = new Map();

      if (systemPromptObj) {
        finalItemsMap.set("metadata", {
          Text: JSON.stringify(systemPromptObj),
          Alias: "metadata",
          Type: "string",
          IsRequired: false,
          Key: "metadata",
          originalIndex: -1,
        });
      }

      items.forEach((item, index) => {
        if (item.isTablePrompt) {
          const tableAlias = item.column?.trim().toLowerCase();
          const existingTable = tableItemsMap.get(tableAlias);

          if (!existingTable || index > existingTable.originalIndex) {
            const childrenMap = new Map();

            (item.children || []).forEach((child, childIndex) => {
              const childAlias = child.column?.trim().toLowerCase();
              const existingChild = childrenMap.get(childAlias);

              if (!existingChild || childIndex > existingChild.originalIndex) {
                childrenMap.set(childAlias, {
                  Text: child.prompt,
                  Alias: child.column,
                  Type: child.dataType || "string",
                  IsRequired: child.isRequired,
                  Key: child.name || child.column,
                  originalIndex: childIndex,
                });
              }
            });

            const tableChildren = Array.from(childrenMap.values()).map(
              ({ Text, Alias, Type, IsRequired, Key }) => ({
                Text,
                Alias,
                Type,
                IsRequired,
                Key,
              })
            );

            tableItemsMap.set(tableAlias, {
              Table: {
                query: {
                  Text: item.prompt,
                  Alias: item.column,
                  Type: item.dataType || "string",
                  IsRequired: item.isRequired,
                  Key: item.name || item.column,
                },
                queries: tableChildren,
              },
              originalIndex: index,
            });
          }
        } else {
          const alias = item.column?.trim().toLowerCase();
          const existingItem = finalItemsMap.get(alias);

          if (!existingItem || index > existingItem.originalIndex) {
            finalItemsMap.set(alias, {
              Text: item.prompt,
              Alias: item.column,
              Type: item.dataType || "string",
              IsRequired: item.isRequired,
              Key: item.name || item.column,
              originalIndex: index,
            });
          }
        }
      });

      const uniqueQueries = [
        ...Array.from(finalItemsMap.values()).map((entry) => ({
          Text: entry.Text,
          Alias: entry.Alias,
          Type: entry.Type,
          IsRequired: entry.IsRequired,
          Key: entry.Key,
        })),
        ...Array.from(tableItemsMap.values()).map((entry) => ({
          Table: entry.Table,
        })),
      ];

      const payload = { Queries: uniqueQueries };

      formData.append("files", fileExist);

      if (secondaryFiles?.length) {
        secondaryFiles.forEach((file) =>
          formData.append("example_files", file)
        );
      }

      formData.append("query", JSON.stringify(payload));
      formData.append("tags", JSON.stringify(["playground", "qna"]));
      formData.append("service_type", selectedService);

      const apiUrl = baseUrl?.trim()
        ? `${baseUrl.trim()}/v1/llm/qna/async`
        : ENDPOINTS.QNA_ASYNC;

      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${
            apiKey?.trim()
              ? apiKey.trim()
              : "20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm"
          }`,
        },

        body: formData,
      });

      if (response.status === 200) {
        toast.success(`${actualFileName} is being processed, please wait`, {
          className: "bg-green-100 text-green-600",
          position: "top-right",
          autoClose: 3000,
          theme: "colored",
          icon: "✅",
        });
      }

      const result = await response.json();
      if (result?.trace_id) {
        // **KEY FIX**: Update the existing entry instead of creating a new one
        setplaygroundCompareTraceIdsResponse((prevState) => {
          const updatedState = [...prevState];

          // Update the existing entry at the current index with new trace ID and in_progress status
          updatedState[executingIndex] = {
            traceId: result.trace_id,
            data: {
              status: "in_progress",
              // Keep other existing data if needed
              ...updatedState[executingIndex]?.data,
            },
          };

          return updatedState;
        });

        // Start checking the status for the new trace ID
        checkTraceStatus(executingIndex, result.trace_id);
      }
    } catch (error) {
      console.error("Upload error:", error);
      toast.error(error.message || "An unexpected error occurred");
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

      // Create system prompt object matching the curl example structure
      const systemPromptObj = systemPrompt?.trim()
        ? {
            [selectedService === "vision_quest;minicmp2_6"
              ? "vision_quest;minicmp2_6"
              : "reducto"]: {
              system_prompt: systemPrompt,
            },
            options: "json string object",
            advance_options: "json advance options",
            experimental_options: "These are experimental options",
            array_extract: "Json array extract",
          }
        : null;

      const payload = {
        Queries: [
          ...(systemPromptObj
            ? [
                {
                  Text: JSON.stringify(systemPromptObj),
                  Alias: "metadata",
                },
              ]
            : []),
          ...items.map((item) => ({
            ...(item.isTablePrompt
              ? {
                  Table: {
                    query: {
                      Text: item.prompt,
                      Alias: item.column,
                      IsRequired: item.isRequired,
                      Type: item.dataType || "string",
                    },
                    queries: (item.children || []).map((child) => ({
                      Text: child.prompt,
                      Alias: child.column,
                      IsRequired: child.isRequired,
                      Type: child.dataType || "string",
                    })),
                  },
                }
              : {
                  Text: item.prompt,
                  Alias: item.column,
                  IsRequired: item.isRequired,
                  Type: item.dataType || "string",
                }),
          })),
        ],
      };

      formData.append("files", fileExist);
      formData.append("query", JSON.stringify(payload));
      formData.append("tags", JSON.stringify(["playground", "qna"]));
      formData.append("service_type", selectedService);

      const apiUrl = baseUrl?.trim()
        ? `${baseUrl.trim()}/v1/llm/qna/async`
        : ENDPOINTS.QNA_ASYNC;

      const response = await fetch(apiUrl, {
        method: "POST",
        // headers: {
        //   apiKey: ` ${
        //     apiKey?.trim() ? apiKey.trim() : "fGZ2faFYUVBTl4anBLG5mu2WUXdYSyrN"
        //   }`,
        // },
        headers: {
          Authorization: `Bearer ${
            apiKey?.trim()
              ? apiKey.trim()
              : "20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm"
          }`,
        },

        body: formData,
      });

      if (response.status === 200) {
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
        checkTraceStatus(executingIndex, traceId);
      });
    } catch (error) {
      console.error("Upload error:", error);
      toast.error(error.message || "An unexpected error occurred");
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
        name: "",
        result: "",
        showIcon: false,
        isTablePrompt: false,
        children: [],
        dataType: "",
        isRequired: null,
        id: "",
      },
    ]);
    setplaygroundCompareTraceIdsResponse((prevState) => {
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

  // const generatePromptSqlQuery = (state) => {
  //   console.log("state for sql generation", state);

  //   // Check if any object in the state array has isTablePrompt === true
  //   let isTablePrompt = false;

  //   for (let i = 0; i < state.length; i++) {
  //     if (state[i].isTablePrompt) {
  //       isTablePrompt = true;
  //       break; // Exit the loop as soon as we find a match
  //     }
  //   }

  //   // Set columnType based on the result of the check
  //   if (isTablePrompt) {
  //     setColumnType("Table");
  //   } else {
  //     setColumnType("Common");
  //   }

  //   setIsModalOpen(true);
  // };

  const closeModal = () => {
    setIsModalOpen(false);
  };

  const handleAddRow = () => {
    const newItems = [...items];
    newItems.push({
      prompt: "",
      column: "",
      name: "",
      result: "",
      showIcon: false,
      isTablePrompt: false,
      children: [],
      dataType: "text",
      isRequired: true,
      renderlineBelow: false,
      id: generateUUID(),
    });
    setItems(newItems);
  };

  const handleAddTable = () => {
    const newItems = [...items];
    newItems.push({
      prompt: "",
      column: "",
      name: "",
      result: "",
      showIcon: false,
      isTablePrompt: true,
      children: [],
      dataType: "array",
      isRequired: true,
      renderlineBelow: false,
      id: generateUUID(),
    });
    setItems(newItems);
  };

  const handleAddSubPrompt = (index) => {
    const updatedItems = [...items];
    updatedItems[index].children.push({
      prompt: "",
      column: "",
      name: "",
      result: "",
      showIcon: false,
      dataType: "text",
      isRequired: true,
      renderlineBelow: false,
      id: generateUUID(),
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

  // Enhanced file matching logic to ensure correct results display - strict exact matching
  const matchesSelectedFile = (() => {
    if (!selectedFileForPreview || !files?.length) return true;

    const matches = files.some((f) =>
      strictFileMatch(f, selectedFileForPreview.name)
    );

    // Log for debugging in production
    if (!matches) {
      console.log(
        `❌ File mismatch: Selected "${selectedFileForPreview.name}" doesn't match trace files:`,
        files
      );
    } else {
      console.log(
        `✅ File match confirmed: "${selectedFileForPreview.name}" matches one of:`,
        files
      );
    }

    return matches;
  })();

  if (!matchesSelectedFile) return null;

  return (
    <div className="trace-id-table mt-10 p-4 border rounded-md shadow">
      <div className="relative flex flex-col items-center justify-center">
        {/* Cross Icon (Close Button) at the Top-Right */}
        {(status === "fulfilled" || status === "failed") && (
          <button
            onClick={() => handleClear(index, traceId)}
            className="absolute top-2 right-2 text-red-500 hover:text-red-700"
          >
            <RxCross2 className="w-7 h-7" />
          </button>
        )}

        {/* Centered Content */}
        <div className="flex flex-col justify-center items-center gap-6">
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

        {/* Status Section */}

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

          {/* Show Trace ID and Estimated Completion Time if in progress */}
          {status === "in_progress" && (
            <div className="mt-4 flex flex-col gap-5 items-center text-sm text-gray-500">
              <div className="text-black font-medium">
                <strong className="text-base text-gray-800">Trace ID:</strong>
                <span className="ml-1">{traceId}</span>
              </div>
              {estimated_time?.estimated_execution_time_utc && (
                <div className="text-black font-medium">
                  <strong className="text-base text-gray-800">
                    Est. Completion:
                  </strong>
                  <span className="ml-1">
                    {new Date(
                      estimated_time.estimated_execution_time_utc
                    ).toLocaleString(undefined, {
                      timeZone:
                        Intl.DateTimeFormat().resolvedOptions().timeZone, // User's local time zone
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                      hour12: true, // 12-hour format
                    })}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* with distinguish line and drag and drop
       */}
      <DragDropContext onDragEnd={onDragEnd}>
        {status === "fulfilled" && (
          <div className="p-4 rounded-md shadow-md w-full">
            <div className="rounded-md shadow-lg">
              <Droppable droppableId="table" type="list">
                {(provided) => (
                  <div className="w-full overflow-x-auto">
                    <div className="min-w-[1200px] w-full">
                      <table
                        className="border-separate border-spacing-y-2 w-full table-fixed"
                        {...provided.droppableProps}
                        ref={provided.innerRef}
                      >
                        <colgroup>
                          <col style={{ width: "60px" }} />{" "}
                          {/* Actions column - fixed width */}
                          <col style={{ width: "120px" }} />{" "}
                          {/* Name - small fixed width */}
                          <col style={{ width: "35%" }} />{" "}
                          {/* Prompt - reduced from 50% to 35% */}
                          {showConfidence && (
                            <col style={{ width: "140px" }} />
                          )}{" "}
                          {/* Confidence Threshold */}
                          <col style={{ width: "120px" }} />{" "}
                          {/* Column - small fixed width */}
                          {showConfidence && (
                            <col style={{ width: "140px" }} />
                          )}{" "}
                          {/* Confidence Score */}
                          <col style={{ width: "40%" }} />{" "}
                          {/* Result - increased from 25% to 40% */}
                        </colgroup>

                        <thead className="bg-blue-50 text-left text-gray-700 font-medium sticky top-0 z-10">
                          <tr>
                            <th className="p-3 w-[60px]"></th>
                            <th className="p-3 w-[120px]">Name</th>
                            <th className="p-3">Prompt</th>
                            {showConfidence && (
                              <th className="p-3 w-[140px]">
                                Confidence Threshold
                              </th>
                            )}
                            <th className="p-3 w-[120px]">DB Column</th>
                            {showConfidence && (
                              <th className="p-3 w-[140px]">
                                Confidence Score
                              </th>
                            )}
                            <th className="p-3">Result</th>
                          </tr>
                        </thead>

                        <tbody className="bg-white text-sm text-gray-800">
                          {items.map((item, index) => (
                            <Draggable
                              key={item.id}
                              draggableId={String(item.id)}
                              index={index}
                            >
                              {(provided) => (
                                <>
                                  {/* Parent Row */}
                                  <tr
                                    ref={provided.innerRef}
                                    {...provided.draggableProps}
                                    className={`rounded-md shadow-sm hover:bg-blue-50 ${
                                      index % 2 ? "bg-gray-50" : "bg-white"
                                    } transition-colors`}
                                  >
                                    {/* Delete + Drag */}
                                    <td className="p-3 align-top w-[60px]">
                                      <div className="flex items-center space-x-1">
                                        <button
                                          onClick={() =>
                                            handleDeleteItem(index)
                                          }
                                          className="text-red-500 hover:text-red-700"
                                          title="Delete Row"
                                        >
                                          <FaMinusCircle size={16} />
                                        </button>
                                        <span
                                          {...provided.dragHandleProps}
                                          className="cursor-move text-gray-500 hover:text-gray-700"
                                        >
                                          <RiDragMove2Line size={18} />
                                        </span>
                                      </div>
                                    </td>

                                    {/* Name */}
                                    <td className="p-3 align-top w-[120px]">
                                      <textarea
                                        value={item.name}
                                        onChange={(e) =>
                                          handleInputChange(
                                            index,
                                            "name",
                                            e.target.value
                                          )
                                        }
                                        placeholder={
                                          item.isTablePrompt
                                            ? "Enter Table Name"
                                            : "Enter Name"
                                        }
                                        className="w-full border border-gray-200 p-2 rounded focus:ring focus:ring-blue-100 resize-y text-sm min-h-[60px]"
                                      />
                                    </td>

                                    {/* Prompt - This is now narrower */}
                                    <td className="p-3 align-top">
                                      <textarea
                                        value={item.prompt}
                                        onChange={(e) =>
                                          handleInputChange(
                                            index,
                                            "prompt",
                                            e.target.value
                                          )
                                        }
                                        placeholder={
                                          item.isTablePrompt
                                            ? "Enter Table Prompt"
                                            : "Enter Prompt"
                                        }
                                        className="w-full border border-gray-200 p-2 rounded focus:ring focus:ring-blue-100 resize-y text-sm min-h-[60px]"
                                      />
                                    </td>

                                    {/* Confidence Threshold - Input from query */}
                                    {showConfidence && (
                                      <td className="p-3 align-top w-[140px]">
                                        <input
                                          type={
                                            item.confidenceThreshold === null ||
                                            item.confidenceThreshold ===
                                              undefined
                                              ? "text"
                                              : "number"
                                          }
                                          step="0.1"
                                          min="0.1"
                                          max="1"
                                          value={
                                            item.confidenceThreshold !== null &&
                                            item.confidenceThreshold !==
                                              undefined
                                              ? item.confidenceThreshold
                                              : "N/A"
                                          }
                                          onChange={(e) => {
                                            const value = parseFloat(
                                              e.target.value
                                            );
                                            if (
                                              e.target.value === "" ||
                                              e.target.value === "N/A" ||
                                              (value >= 0.1 && value <= 1.0)
                                            ) {
                                              handleInputChange(
                                                index,
                                                "confidenceThreshold",
                                                e.target.value === "" ||
                                                  e.target.value === "N/A"
                                                  ? null
                                                  : parseFloat(e.target.value)
                                              );
                                            } else if (
                                              e.target.value !== "" &&
                                              e.target.value !== "N/A"
                                            ) {
                                              toast.error(
                                                "Confidence Threshold must be between 0.1 and 1.0",
                                                {
                                                  className:
                                                    "bg-red-100 text-red-600",
                                                  position: "top-right",
                                                  autoClose: 2000,
                                                  theme: "colored",
                                                  icon: "⚠️",
                                                }
                                              );
                                            }
                                          }}
                                          readOnly={
                                            item.confidenceThreshold === null ||
                                            item.confidenceThreshold ===
                                              undefined
                                          }
                                          placeholder="N/A"
                                          className={`w-full border border-gray-200 p-2 rounded text-sm text-center ${
                                            item.confidenceThreshold === null ||
                                            item.confidenceThreshold ===
                                              undefined
                                              ? "bg-gray-50"
                                              : "focus:ring focus:ring-blue-100"
                                          }`}
                                        />
                                      </td>
                                    )}

                                    {/* Column */}
                                    <td className="p-3 align-top w-[120px]">
                                      <textarea
                                        value={item.column}
                                        onChange={(e) =>
                                          handleInputChange(
                                            index,
                                            "column",
                                            e.target.value
                                          )
                                        }
                                        placeholder={
                                          item.isTablePrompt
                                            ? "Enter Table Column"
                                            : "Enter Column"
                                        }
                                        className="w-full border border-gray-200 p-2 rounded focus:ring focus:ring-blue-100 resize-y text-sm min-h-[60px]"
                                      />
                                    </td>

                                    {/* Confidence Score - Display actual value from API */}
                                    {showConfidence && (
                                      <td className="p-3 align-top w-[140px]">
                                        <input
                                          type="number"
                                          step="0.1"
                                          min="0.1"
                                          max="1"
                                          value={
                                            item.confidenceScore !== null &&
                                            item.confidenceScore !== undefined
                                              ? item.confidenceScore
                                              : ""
                                          }
                                          onChange={(e) => {
                                            const value = parseFloat(
                                              e.target.value
                                            );
                                            if (
                                              e.target.value === "" ||
                                              (value >= 0.1 && value <= 1.0)
                                            ) {
                                              handleInputChange(
                                                index,
                                                "confidenceScore",
                                                e.target.value === ""
                                                  ? ""
                                                  : parseFloat(e.target.value)
                                              );
                                            } else if (e.target.value !== "") {
                                              toast.error(
                                                "Confidence Threshold must be between 0.1 and 1.0",
                                                {
                                                  className:
                                                    "bg-red-100 text-red-600",
                                                  position: "top-right",
                                                  autoClose: 2000,
                                                  theme: "colored",
                                                  icon: "⚠️",
                                                }
                                              );
                                            }
                                          }}
                                          placeholder="0.1-1.0"
                                          className="w-full border border-gray-200 p-2 rounded focus:ring focus:ring-blue-100 text-sm text-center"
                                        />
                                      </td>
                                    )}

                                    {/* Result - Now wider */}
                                    <td className="p-3 align-top">
                                      <textarea
                                        value={item.result || ""}
                                        readOnly
                                        placeholder="Result"
                                        className="w-full border border-gray-200 bg-gray-50 p-2 resize-y rounded  text-sm min-h-[60px]"
                                      />
                                    </td>
                                  </tr>

                                  {/* Add Sub-Prompt Button */}
                                  {item.isTablePrompt && (
                                    <tr className="bg-blue-50">
                                      <td
                                        colSpan={showConfidence ? "7" : "5"}
                                        className="text-center p-2"
                                      >
                                        <button
                                          onClick={() =>
                                            handleAddSubPrompt(index)
                                          }
                                          className="text-blue-500 hover:underline text-sm"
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
                                          <td
                                            colSpan={showConfidence ? "7" : "5"}
                                          >
                                            <div
                                              ref={provided.innerRef}
                                              {...provided.droppableProps}
                                              className="ml-2 mt-2 p-3 bg-gray-50 border border-dashed border-blue-200 rounded space-y-2"
                                            >
                                              {item.children.map(
                                                (child, childIndex) => (
                                                  <Draggable
                                                    key={`child-${index}-${childIndex}`}
                                                    draggableId={`child-${index}-${childIndex}`}
                                                    index={childIndex}
                                                  >
                                                    {(provided) => (
                                                      <>
                                                        <div
                                                          ref={
                                                            provided.innerRef
                                                          }
                                                          {...provided.draggableProps}
                                                          className="bg-white p-2 rounded-md shadow-sm border border-gray-100"
                                                        >
                                                          <div className="grid grid-cols-12 gap-2 items-start">
                                                            {/* Actions */}
                                                            <div className="col-span-1 flex items-center space-x-1 pt-1">
                                                              <button
                                                                onClick={() =>
                                                                  handleDeleteItem(
                                                                    index,
                                                                    true,
                                                                    childIndex
                                                                  )
                                                                }
                                                                className="text-red-500 hover:text-red-700"
                                                                title="Delete Sub-Row"
                                                              >
                                                                <FaMinusCircle
                                                                  size={16}
                                                                />
                                                              </button>
                                                              <span
                                                                {...provided.dragHandleProps}
                                                                className="cursor-move text-gray-500 hover:text-gray-700"
                                                              >
                                                                <RiDragMove2Line
                                                                  size={18}
                                                                />
                                                              </span>
                                                            </div>

                                                            {/* Child Name */}
                                                            <div className="col-span-2">
                                                              <textarea
                                                                value={
                                                                  child.name
                                                                }
                                                                onChange={(e) =>
                                                                  handleInputChange(
                                                                    index,
                                                                    "name",
                                                                    e.target
                                                                      .value,
                                                                    true,
                                                                    childIndex
                                                                  )
                                                                }
                                                                placeholder="Child Name"
                                                                className="w-full border border-gray-200 p-2 rounded focus:ring focus:ring-blue-100 resize-y text-sm min-h-[60px]"
                                                              />
                                                            </div>

                                                            {/* Child Prompt */}
                                                            <div
                                                              className={`${
                                                                showConfidence
                                                                  ? "col-span-2"
                                                                  : "col-span-4"
                                                              }`}
                                                            >
                                                              <textarea
                                                                value={
                                                                  child.prompt
                                                                }
                                                                onChange={(e) =>
                                                                  handleInputChange(
                                                                    index,
                                                                    "prompt",
                                                                    e.target
                                                                      .value,
                                                                    true,
                                                                    childIndex
                                                                  )
                                                                }
                                                                placeholder="Child Prompt"
                                                                className="w-full border border-gray-200 p-2 rounded focus:ring focus:ring-blue-100 resize-y text-sm min-h-[60px]"
                                                              />
                                                            </div>

                                                            {/* Child Confidence Threshold - Input from query */}
                                                            {showConfidence && (
                                                              <div className="col-span-1">
                                                                <input
                                                                  type={
                                                                    child.confidenceThreshold ===
                                                                      null ||
                                                                    child.confidenceThreshold ===
                                                                      undefined
                                                                      ? "text"
                                                                      : "number"
                                                                  }
                                                                  step="0.1"
                                                                  min="0.1"
                                                                  max="1"
                                                                  value={
                                                                    child.confidenceThreshold !==
                                                                      null &&
                                                                    child.confidenceThreshold !==
                                                                      undefined
                                                                      ? child.confidenceThreshold
                                                                      : "N/A"
                                                                  }
                                                                  onChange={(
                                                                    e
                                                                  ) => {
                                                                    const value =
                                                                      parseFloat(
                                                                        e.target
                                                                          .value
                                                                      );
                                                                    if (
                                                                      e.target
                                                                        .value ===
                                                                        "" ||
                                                                      e.target
                                                                        .value ===
                                                                        "N/A" ||
                                                                      (value >=
                                                                        0.1 &&
                                                                        value <=
                                                                          1.0)
                                                                    ) {
                                                                      handleInputChange(
                                                                        index,
                                                                        "confidenceThreshold",
                                                                        e.target
                                                                          .value ===
                                                                          "" ||
                                                                          e
                                                                            .target
                                                                            .value ===
                                                                            "N/A"
                                                                          ? null
                                                                          : parseFloat(
                                                                              e
                                                                                .target
                                                                                .value
                                                                            ),
                                                                        true,
                                                                        childIndex
                                                                      );
                                                                    } else if (
                                                                      e.target
                                                                        .value !==
                                                                        "" &&
                                                                      e.target
                                                                        .value !==
                                                                        "N/A"
                                                                    ) {
                                                                      toast.error(
                                                                        "Confidence Threshold must be between 0.1 and 1.0",
                                                                        {
                                                                          className:
                                                                            "bg-red-100 text-red-600",
                                                                          position:
                                                                            "top-right",
                                                                          autoClose: 2000,
                                                                          theme:
                                                                            "colored",
                                                                          icon: "⚠️",
                                                                        }
                                                                      );
                                                                    }
                                                                  }}
                                                                  readOnly={
                                                                    child.confidenceThreshold ===
                                                                      null ||
                                                                    child.confidenceThreshold ===
                                                                      undefined
                                                                  }
                                                                  placeholder="N/A"
                                                                  className={`w-full border border-gray-200 p-2 rounded text-sm text-center ${
                                                                    child.confidenceThreshold ===
                                                                      null ||
                                                                    child.confidenceThreshold ===
                                                                      undefined
                                                                      ? "bg-gray-50"
                                                                      : "focus:ring focus:ring-blue-100"
                                                                  }`}
                                                                />
                                                              </div>
                                                            )}

                                                            {/* Child Column */}
                                                            <div className="col-span-2">
                                                              <textarea
                                                                value={
                                                                  child.column
                                                                }
                                                                onChange={(e) =>
                                                                  handleInputChange(
                                                                    index,
                                                                    "column",
                                                                    e.target
                                                                      .value,
                                                                    true,
                                                                    childIndex
                                                                  )
                                                                }
                                                                placeholder="Child Column"
                                                                className="w-full border border-gray-200 p-2 rounded focus:ring focus:ring-blue-100 resize-y text-sm min-h-[60px]"
                                                              />
                                                            </div>

                                                            {/* Child Confidence Score - Display actual value from API */}
                                                            {showConfidence && (
                                                              <div className="col-span-1">
                                                                <input
                                                                  type="number"
                                                                  step="0.1"
                                                                  min="0.1"
                                                                  max="1"
                                                                  value={
                                                                    child.confidenceScore !==
                                                                      null &&
                                                                    child.confidenceScore !==
                                                                      undefined
                                                                      ? child.confidenceScore
                                                                      : ""
                                                                  }
                                                                  onChange={(
                                                                    e
                                                                  ) => {
                                                                    const value =
                                                                      parseFloat(
                                                                        e.target
                                                                          .value
                                                                      );
                                                                    if (
                                                                      e.target
                                                                        .value ===
                                                                        "" ||
                                                                      (value >=
                                                                        0.1 &&
                                                                        value <=
                                                                          1.0)
                                                                    ) {
                                                                      handleInputChange(
                                                                        index,
                                                                        "confidenceScore",
                                                                        e.target
                                                                          .value ===
                                                                          ""
                                                                          ? ""
                                                                          : parseFloat(
                                                                              e
                                                                                .target
                                                                                .value
                                                                            ),
                                                                        true,
                                                                        childIndex
                                                                      );
                                                                    } else if (
                                                                      e.target
                                                                        .value !==
                                                                      ""
                                                                    ) {
                                                                      toast.error(
                                                                        "Confidence Threshold must be between 0.1 and 1.0",
                                                                        {
                                                                          className:
                                                                            "bg-red-100 text-red-600",
                                                                          position:
                                                                            "top-right",
                                                                          autoClose: 2000,
                                                                          theme:
                                                                            "colored",
                                                                          icon: "⚠️",
                                                                        }
                                                                      );
                                                                    }
                                                                  }}
                                                                  placeholder="0.1-1.0"
                                                                  className="w-full border border-gray-200 p-2 rounded focus:ring focus:ring-blue-100 text-sm text-center"
                                                                />
                                                              </div>
                                                            )}

                                                            {/* Child Result */}
                                                            <div className="col-span-3">
                                                              <textarea
                                                                value={
                                                                  child.result ||
                                                                  ""
                                                                }
                                                                readOnly
                                                                placeholder="Result"
                                                                className="w-full border border-gray-200 bg-gray-50 p-2 rounded resize-y text-sm min-h-[60px]"
                                                              />
                                                            </div>
                                                          </div>
                                                        </div>

                                                        {/* Separator Line */}
                                                        {child.renderlineBelow && (
                                                          <div className="flex justify-center my-4">
                                                            <div className="w-3/4 md:w-1/2 h-0.5 bg-gray-600 rounded"></div>
                                                          </div>
                                                        )}
                                                      </>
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
                                </>
                              )}
                            </Draggable>
                          ))}
                          {provided.placeholder}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </Droppable>

              {/* Action Buttons */}
              <div className="flex items-center justify-between mt-6 mx-4 flex-wrap">
                {/* Button group for Add Row and Add Table */}
                <div className="flex gap-4 flex-col sm:flex-row w-full sm:w-auto mb-4 sm:mb-0">
                  <button
                    onClick={handleAddRow}
                    className="text-blue-500 hover:underline w-full sm:w-auto mb-2 sm:mb-0"
                  >
                    + Add Row
                  </button>
                  <button
                    onClick={handleAddTable}
                    className="text-blue-500 hover:underline w-full sm:w-auto mb-2 sm:mb-0"
                  >
                    + Add Table
                  </button>
                </div>

                {/* Button group for Clear, View Json, Generate Query, and Execute */}
                <div className="flex gap-6 flex-col sm:flex-row w-full sm:w-auto justify-between sm:justify-end">
                  <button
                    onClick={() => handleClear(index, traceId)}
                    className="px-5 py-3 bg-black text-white rounded-lg w-full sm:w-auto mb-2 sm:mb-0"
                  >
                    Clear
                  </button>
                  <button
                    onClick={handleViewJson}
                    className="px-5 py-3 bg-purple-500 text-white rounded-lg w-full sm:w-auto mb-2 sm:mb-0"
                  >
                    View Json
                  </button>

                  {/* Json Modal */}
                  {isJsonModalOpen && (
                    <JsonModal
                      isOpen={isJsonModalOpen}
                      closeModal={closeJsonModal}
                      data={jsonData}
                      file={getFileName(files)}
                    />
                  )}

                  {/* <button
                    onClick={() => generatePromptSqlQuery(items, index)}
                    className="px-5 py-3 bg-amber-500 text-white rounded-lg hover:bg-amber-600 w-full sm:w-auto mb-2 sm:mb-0"
                  >
                    Generate Query
                  </button> */}
                  <button
                    onClick={() => handleSubmit(index, files)}
                    disabled={isProcessing}
                    className={`px-5 py-3 text-white rounded-lg w-full sm:w-auto ${
                      isProcessing
                        ? "bg-blue-400 opacity-50"
                        : "bg-blue-600 hover:bg-blue-700"
                    } mb-2 sm:mb-0`}
                  >
                    {isProcessing ? "Executing..." : "Execute"}
                  </button>

                  {/* Modal for Parent Table SQL Generator */}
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
                    <th className="px-4 py-2 text-gray-600">Result</th>
                  </tr>
                </thead>
                <tbody>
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
                          value=""
                          onChange={(e) =>
                            handleInputChange(index, "prompt", e.target.value)
                          }
                          className="border p-2 w-full resize-y"
                          placeholder={"Enter Prompt"}
                        />
                      </td>
                      <td className="px-4 py-2">
                        <textarea
                          type="text"
                          value=""
                          onChange={(e) =>
                            handleInputChange(index, "column", e.target.value)
                          }
                          className="border p-2 w-full resize-y"
                          placeholder={"Enter Column"}
                        />
                      </td>
                      <td className="px-4 py-2">
                        <textarea
                          type="text"
                          value=""
                          onChange={(e) =>
                            handleInputChange(index, "column", e.target.value)
                          }
                          className="border p-2 w-full resize-y"
                          placeholder={"Result"}
                        />
                      </td>
                    </tr>
                  </React.Fragment>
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

export default React.memo(TraceIdTable);
