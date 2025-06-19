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

const dataTypes = [
  { value: "string", label: "string" },
  { value: "number", label: "number" },
  { value: "boolean", label: "boolean" },
  { value: "integer", label: "integer" },
  { value: "date-time", label: "date-time" },
  { value: "array", label: "array" },
];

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
  const { baseUrl, apiKey, secondaryFiles } = useContext(GlobalStateContext);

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
      id: crypto.randomUUID(),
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

      const responseArray =
        traceData?.data?.request_response?.result?.response || [];
      console.log("Response Array:", responseArray);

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
          tableData.forEach((row) => {
            tableQueries.forEach((columnQuery, index) => {
              console.log("Column Query:", columnQuery);
              const columnData = row.find(
                (cell) => cell.alias === columnQuery.Alias
              );

              rowBasedQueries.push({
                prompt: columnQuery.Text,
                column: columnQuery.Alias,
                name: columnQuery.Key,
                showIcon: false,
                result: columnData?.text || "",
                renderlineBelow: index === row.length - 1,
                dataType: columnQuery.Type || "text",
                isRequired: columnQuery.IsRequired === true,
                promptOrder: index + 1,
                id: crypto.randomUUID(),
              });
            });
          });

          return {
            prompt: queryItem.Table.query.Text || "",
            column: queryItem.Table.query.Alias || "items_table",
            name: queryItem.Table.query.Key || "",
            showIcon: false,
            children: rowBasedQueries,
            isTablePrompt: true,
            result: [],
            dataType: "array",
            isRequired: queryItem.Table.query.IsRequired === true,
            promptOrder: 1,
            id: crypto.randomUUID(),
          };
        }

        // Process non-table prompts
        const response = responseArray.find(
          (item) => item.alias === queryItem.Alias
        );
        console.log("Non-table Query Item:", queryItem);
        return {
          prompt: queryItem.Text || "",
          column: queryItem.Alias || "",
          name: queryItem.Key,
          showIcon: false,
          children: [],
          isTablePrompt: false,
          result: response?.text || "",
          dataType: queryItem.Type || "text",
          isRequired: queryItem.IsRequired === true,
          promptOrder: 1,
          id: crypto.randomUUID(),
        };
      });

      // Sort items by promptOrder
      const sortedItems = processedItems.sort(
        (a, b) => a.promptOrder - b.promptOrder
      );
      console.log("Final Processed Items:", sortedItems);
      setItems(sortedItems);
    } catch (error) {
      console.error("Error processing data:", error);
    }
  }, [query, playgroundCompareTraceIdsResponse, traceId]);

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
                id: crypto.randomUUID(),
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
      id: crypto.randomUUID(),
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
      id: crypto.randomUUID(),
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
      id: crypto.randomUUID(),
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

  const matchesSelectedFile =
    selectedFileForPreview && files?.length > 0
      ? files.includes(selectedFileForPreview.name)
      : true;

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
                  <div className="w-full overflow-x-auto lg:overflow-visible">
                    <table
                      className="text-left border-separate border-spacing-y-3 w-full min-w-full"
                      {...provided.droppableProps}
                      ref={provided.innerRef}
                      style={{
                        tableLayout: "fixed",
                        minWidth: "100%",
                      }}
                    >
                      <colgroup>
                        <col style={{ width: "18%" }} />{" "}
                        {/* Name column - increased from 12% */}
                        <col style={{ width: "32%" }} /> {/* Prompt column */}
                        <col style={{ width: "15%" }} /> {/* Column column */}
                        <col style={{ width: "10%" }} /> {/* Data Type */}
                        <col style={{ width: "10%" }} /> {/* Required */}
                        <col style={{ width: "15%" }} /> {/* Result */}
                      </colgroup>

                      <thead>
                        <tr className="bg-gray-200">
                          <th className="p-2 md:p-4">Name</th>
                          <th className="p-2 md:p-4">Prompt</th>
                          <th className="p-2 md:p-4">DB Column</th>
                          <th className="p-2 md:p-4">Data Type</th>
                          <th className="p-2 md:p-4">Required</th>
                          <th className="p-2 md:p-4">Result</th>
                        </tr>
                      </thead>

                      <tbody>
                        {items.map((item, index) => (
                          <Draggable
                            key={item.id}
                            draggableId={String(item.id)}
                            index={index}
                          >
                            {(provided) => (
                              <>
                                <tr
                                  ref={provided.innerRef}
                                  {...provided.draggableProps}
                                  {...provided.dragHandleProps}
                                  className="hover:bg-gray-100 align-top"
                                >
                                  <td className="p-2 md:p-3 align-top">
                                    <textarea
                                      value={item.name}
                                      onChange={(e) =>
                                        handleInputChange(
                                          index,
                                          "name",
                                          e.target.value
                                        )
                                      }
                                      className="border border-gray-300 p-2 w-full rounded text-sm md:text-base"
                                      placeholder={
                                        item.isTablePrompt
                                          ? "Enter Table Name"
                                          : "Enter Name"
                                      }
                                      style={{
                                        resize: "none",
                                        overflow: "hidden",
                                        whiteSpace: "nowrap",
                                        minWidth: "160px",
                                      }}
                                    />
                                  </td>

                                  <td className="p-2 md:p-3 align-top">
                                    <div className="flex items-start gap-2">
                                      <div
                                        {...provided.dragHandleProps}
                                        className="pt-1 shrink-0"
                                      >
                                        <RiDragMove2Line className="cursor-move text-gray-500" />
                                      </div>
                                      <button
                                        onClick={() => handleDeleteItem(index)}
                                        className="bg-red-500 text-white rounded-full p-1 shrink-0 mt-1"
                                      >
                                        <FaMinusCircle size={14} />
                                      </button>
                                      <textarea
                                        value={item.prompt}
                                        onChange={(e) =>
                                          handleInputChange(
                                            index,
                                            "prompt",
                                            e.target.value
                                          )
                                        }
                                        className="border border-gray-300 p-2 rounded text-sm md:text-base w-full"
                                        placeholder={
                                          item.isTablePrompt
                                            ? "Enter Table Prompt"
                                            : "Enter Prompt"
                                        }
                                        style={{ resize: "none" }}
                                      />
                                    </div>
                                  </td>

                                  <td className="p-2 md:p-3 align-top">
                                    <textarea
                                      value={item.column}
                                      onChange={(e) =>
                                        handleInputChange(
                                          index,
                                          "column",
                                          e.target.value
                                        )
                                      }
                                      className="border border-gray-300 p-2 w-full rounded text-sm"
                                      placeholder={
                                        item.isTablePrompt
                                          ? "Enter Table Column"
                                          : "Enter Column"
                                      }
                                      style={{
                                        resize: "none",
                                        overflow: "hidden",
                                        whiteSpace: "nowrap",
                                      }}
                                    />
                                  </td>

                                  <td className="p-2 md:p-3 align-top">
                                    <DataTypeSelect
                                      value={item.dataType}
                                      onChange={(val) =>
                                        handleInputChange(
                                          index,
                                          "dataType",
                                          val
                                        )
                                      }
                                      isTablePrompt={item.isTablePrompt}
                                    />
                                  </td>

                                  <td className="p-2 md:p-3 align-top">
                                    <label className="inline-flex items-center">
                                      <input
                                        type="checkbox"
                                        checked={item.isRequired === true}
                                        onChange={(e) =>
                                          handleInputChange(
                                            index,
                                            "isRequired",
                                            e.target.checked
                                          )
                                        }
                                        className="form-checkbox h-4 w-4 text-blue-600"
                                      />
                                      <span className="ml-2 text-sm text-gray-700">
                                        Mandatory
                                      </span>
                                    </label>
                                  </td>

                                  <td className="p-2 md:p-3 align-top">
                                    <textarea
                                      value={item.result || ""}
                                      readOnly
                                      className="border border-gray-300 p-2 w-full rounded text-sm"
                                      placeholder="Result"
                                      style={{
                                        resize: "vertical",
                                        minHeight: "38px",
                                      }}
                                    />
                                  </td>
                                </tr>

                                {item.isTablePrompt && (
                                  <tr>
                                    <td
                                      colSpan="6"
                                      className="text-center py-2"
                                    >
                                      <button
                                        onClick={() =>
                                          handleAddSubPrompt(index)
                                        }
                                        className="text-blue-500 hover:underline"
                                      >
                                        + Add Sub Prompt
                                      </button>
                                    </td>
                                  </tr>
                                )}

                                {item.children?.length > 0 && (
                                  <Droppable
                                    droppableId={`children-${index}`}
                                    type="child"
                                  >
                                    {(provided) => (
                                      <tr>
                                        <td colSpan="6">
                                          <div
                                            ref={provided.innerRef}
                                            {...provided.droppableProps}
                                            className="ml-10 p-4 bg-gray-100 rounded-md space-y-4"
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
                                                    >
                                                      <div className="flex items-start gap-4">
                                                        <div
                                                          {...provided.dragHandleProps}
                                                          className="pt-1"
                                                        >
                                                          <RiDragMove2Line className="text-gray-500" />
                                                        </div>

                                                        <textarea
                                                          value={child.name}
                                                          onChange={(e) =>
                                                            handleInputChange(
                                                              index,
                                                              "name",
                                                              e.target.value,
                                                              true,
                                                              childIndex
                                                            )
                                                          }
                                                          className="border border-gray-300 p-2 rounded w-32"
                                                          placeholder="Child Name"
                                                        />

                                                        <div className="flex items-start gap-2 w-48">
                                                          <button
                                                            onClick={() =>
                                                              handleDeleteItem(
                                                                index,
                                                                true,
                                                                childIndex
                                                              )
                                                            }
                                                            className="bg-red-500 text-white rounded-full p-1 mt-1"
                                                          >
                                                            <FaMinusCircle
                                                              size={14}
                                                            />
                                                          </button>
                                                          <textarea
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
                                                            className="border border-gray-300 p-2 rounded w-full"
                                                            placeholder="Child Prompt"
                                                          />
                                                        </div>

                                                        <textarea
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
                                                          className="border border-gray-300 p-2 rounded w-40"
                                                          placeholder="Child Column"
                                                        />

                                                        <DataTypeSelect
                                                          value={child.dataType}
                                                          onChange={(val) =>
                                                            handleInputChange(
                                                              index,
                                                              "dataType",
                                                              val,
                                                              true,
                                                              childIndex
                                                            )
                                                          }
                                                        />

                                                        <label className="inline-flex items-center">
                                                          <input
                                                            type="checkbox"
                                                            checked={
                                                              child.isRequired ===
                                                              true
                                                            }
                                                            onChange={(e) =>
                                                              handleInputChange(
                                                                index,
                                                                "isRequired",
                                                                e.target
                                                                  .checked,
                                                                true,
                                                                childIndex
                                                              )
                                                            }
                                                            className="form-checkbox h-4 w-4 text-blue-600"
                                                          />
                                                          <span className="ml-2 text-sm text-gray-700">
                                                            Mandatory
                                                          </span>
                                                        </label>

                                                        <textarea
                                                          value={
                                                            child.result || ""
                                                          }
                                                          readOnly
                                                          className="border border-gray-300 p-2 rounded w-48"
                                                          placeholder="Result"
                                                          style={{
                                                            resize: "vertical",
                                                            minHeight: "38px",
                                                          }}
                                                        />
                                                      </div>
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
                              </>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                      </tbody>
                    </table>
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
                          className="border p-2 w-full"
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
                          className="border p-2 w-full"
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
                          className="border p-2 w-full"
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
