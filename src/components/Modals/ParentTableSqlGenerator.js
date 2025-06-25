import React, { useEffect, useState } from "react";

const ParentTableSqlGenerator = ({
  isOpen,
  closeModal,
  item,
  systemPrompt,
}) => {
  const [formData, setFormData] = useState({ parser_id: "" });
  const [generatedQuery, setGeneratedQuery] = useState("");
  const [errors, setErrors] = useState({});
  const [showForm, setShowForm] = useState(true);
  const [invalidColumns, setInvalidColumns] = useState([]);

  useEffect(() => {
    if (isOpen) {
      setShowForm(true); // Reset form when modal opens
    }
  }, [isOpen]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const updatedFormData = { ...prev, [name]: value };
      if (value) {
        setErrors((prevErrors) => {
          const updatedErrors = { ...prevErrors };
          delete updatedErrors[name];
          return updatedErrors;
        });
      }
      return updatedFormData;
    });
  };
  // eslint-disable-next-line
  const escapeQuotes = (str) => {
    return str
      .trim() // Remove leading and trailing spaces
      .replace(/\s+/g, " ") // Collapse multiple spaces into a single space
      .replace(/\\\n/g, "") // Remove trailing newline characters
      .replace(/\\/g, "\\\\")
      .replace(/'/g, "\\'")
      .replace(/"/g, '\\"')
      .replace(/\0/g, "\\0");
  };
  // eslint-disable-next-line
  const sanitizeColumnName = (column) => {
    return column
      .trim()
      .replace(/\s+/g, "") // Remove spaces
      .toLowerCase(); // Convert to lowercase
    // Removed the regex that was stripping special characters
  };

  // const generateSqlQuery = (e) => {
  //   e.preventDefault();

  //   if (!formData.parser_id) {
  //     setErrors({ parser_id: "Parser ID is required." });
  //     return;
  //   }

  //   if (!item || !Array.isArray(item) || item.length === 0) {
  //     setGeneratedQuery("No valid data available.");
  //     return;
  //   }

  //   // Merge system prompt into metadata JSON if needed
  //   const mergedSystemPrompt = systemPrompt || "";
  //   console.log("systemPrompt in generateSqlQuery:", mergedSystemPrompt);

  //   const mergedItems = item.map((queryItem) => {
  //     if (
  //       queryItem.column === "metadata" &&
  //       queryItem.prompt &&
  //       queryItem.prompt.trim().startsWith("{") &&
  //       mergedSystemPrompt.trim()
  //     ) {
  //       try {
  //         const metadataJson = JSON.parse(queryItem.prompt);
  //         metadataJson.system_prompt = mergedSystemPrompt;
  //         return {
  //           ...queryItem,
  //           prompt: JSON.stringify(metadataJson),
  //         };
  //       } catch (e) {
  //         return queryItem;
  //       }
  //     }
  //     return queryItem;
  //   });

  //   console.log("mergedItems after system prompt merge:", mergedItems);

  //   const seenColumns = new Set();
  //   const duplicateColumns = new Set();
  //   const emptyColumns = [];

  //   mergedItems.forEach((queryItem) => {
  //     if (!queryItem.column || queryItem.column.trim() === "") {
  //       emptyColumns.push(queryItem.column);
  //     }

  //     if (
  //       queryItem.column.toLowerCase() !== "metadata" &&
  //       seenColumns.has(queryItem.column)
  //     ) {
  //       duplicateColumns.add(queryItem.column);
  //     } else {
  //       seenColumns.add(queryItem.column);
  //     }

  //     if (queryItem.isTablePrompt && queryItem.children) {
  //       queryItem.children.forEach((child) => {
  //         if (!child.column || child.column.trim() === "") {
  //           emptyColumns.push(child.column);
  //         }

  //         if (
  //           child.column.toLowerCase() !== "metadata" &&
  //           seenColumns.has(child.column)
  //         ) {
  //           duplicateColumns.add(child.column);
  //         } else {
  //           seenColumns.add(child.column);
  //         }
  //       });
  //     }
  //   });

  //   if (emptyColumns.length > 0) {
  //     setInvalidColumns([
  //       `Empty column name(s) found: ${emptyColumns.join(
  //         ", "
  //       )}. Please ensure all column names are filled in.`,
  //     ]);
  //     return;
  //   }

  //   if (duplicateColumns.size > 0) {
  //     setInvalidColumns([
  //       `Duplicate columns found: ${Array.from(duplicateColumns).join(
  //         ", "
  //       )}. All columns should be unique, except for 'metadata'.`,
  //     ]);
  //     return;
  //   }

  //   let sqlQueries = [];

  //   // const generateQueryForItem = (queryItem) => {
  //   //   let sanitizedPrompt = escapeQuotes(queryItem.prompt);
  //   //   const sanitizedColumn = sanitizeColumnName(queryItem.column);
  //   //   const columnType = queryItem.isTablePrompt ? "table" : "common";
  //   //   const promptOrder = queryItem.promptOrder || 1;

  //   //   // Handle metadata column with JSON that contains system_prompt
  //   //   if (
  //   //     queryItem.column === "metadata" &&
  //   //     queryItem.prompt &&
  //   //     queryItem.prompt.trim().startsWith("{")
  //   //   ) {
  //   //     try {
  //   //       const metadataJson = JSON.parse(queryItem.prompt);
  //   //       if (metadataJson.system_prompt) {
  //   //         // Process system_prompt inside metadata JSON
  //   //         // Split by newlines first, then handle any existing pipes
  //   //         const prompts = metadataJson.system_prompt
  //   //           .replace(/\|/g, "\n") // Convert existing pipes to newlines first
  //   //           .split("\n") // Then split by newlines
  //   //           .map((prompt) => prompt.trim())
  //   //           .filter((prompt) => prompt); // Remove empty parts

  //   //         metadataJson.system_prompt = prompts.join(" | ");
  //   //         sanitizedPrompt = escapeQuotes(JSON.stringify(metadataJson));
  //   //       }
  //   //     } catch (e) {
  //   //       // If JSON parsing fails, keep original prompt
  //   //     }
  //   //   }

  //   //   // Get system prompt from formData or queryItem and handle pipes
  //   //   let systemPrompt = formData.systemPrompt || queryItem.systemPrompt || "";
  //   //   if (systemPrompt) {
  //   //     // Split system prompt by newlines first, then handle any existing pipes
  //   //     const prompts = systemPrompt
  //   //       .replace(/\|/g, "\n") // Convert existing pipes to newlines first
  //   //       .split("\n") // Then split by newlines
  //   //       .map((prompt) => prompt.trim())
  //   //       .filter((prompt) => prompt); // Remove empty parts

  //   //     systemPrompt = escapeQuotes(prompts.join(" | "));
  //   //   }

  //   //   if (
  //   //     queryItem.isTablePrompt &&
  //   //     queryItem.children &&
  //   //     queryItem.children.length > 0
  //   //   ) {
  //   //     const parentValueType = escapeQuotes(queryItem.dataType || "string");
  //   //     const parentMandatoryValue = queryItem.isMandatory ? "true" : "false";

  //   //     const childPrompts = queryItem.children
  //   //       .map((child) => escapeQuotes(child.prompt))
  //   //       .join(" | ");
  //   //     const childColumns = queryItem.children
  //   //       .map((child) => sanitizeColumnName(child.column))
  //   //       .join(", ");
  //   //     const childValueTypes = queryItem.children
  //   //       .map((child) => escapeQuotes(child.dataType || "string"))
  //   //       .join(",");
  //   //     const childMandatoryValues = queryItem.children
  //   //       .map((child) => (child.isMandatory ? "true" : "false"))
  //   //       .join(",");

  //   //     // ✅ Only use parent's promptOrder
  //   //     const combinedPromptOrders = `${promptOrder}`;

  //   //     const combinedValueTypes = [parentValueType, childValueTypes]
  //   //       .filter(Boolean)
  //   //       .join(",");
  //   //     const combinedMandatoryValues = [
  //   //       parentMandatoryValue,
  //   //       childMandatoryValues,
  //   //     ]
  //   //       .filter(Boolean)
  //   //       .join(",");

  //   //     // Combine system prompt with user prompts
  //   //     const fullPrompt = systemPrompt
  //   //       ? `${systemPrompt} | ${sanitizedPrompt} | ${childPrompts}`
  //   //       : `${sanitizedPrompt} | ${childPrompts}`;

  //   //     const tableQuery = `INSERT INTO llm_parser_prompt (
  //   //       id, prompt, db_column, column_type, parser_id, date_created, date_updated, value_type, mandatory_value, prompt_order
  //   //     ) VALUES (
  //   //       NULL, '${fullPrompt}', '${sanitizedColumn}, ${childColumns}', '${columnType}', '${escapeQuotes(
  //   //       formData.parser_id
  //   //     )}', NOW(), NOW(), '${combinedValueTypes}', '${combinedMandatoryValues}', '${combinedPromptOrders}'
  //   //     );`;

  //   //     sqlQueries.push(tableQuery);
  //   //   } else {
  //   //     // non-table prompt
  //   //     const valueType = escapeQuotes(queryItem.dataType || "string");
  //   //     const mandatoryValue = queryItem.isMandatory ? "true" : "false";

  //   //     // Combine system prompt with user prompt (only if not metadata column)
  //   //     const fullPrompt =
  //   //       systemPrompt && queryItem.column !== "metadata"
  //   //         ? `${systemPrompt} | ${sanitizedPrompt}`
  //   //         : sanitizedPrompt;

  //   //     const query = `INSERT INTO llm_parser_prompt (
  //   //       id, prompt, db_column, column_type, parser_id, date_created, date_updated, value_type, mandatory_value, prompt_order
  //   //     ) VALUES (
  //   //       NULL, '${fullPrompt}', '${sanitizedColumn}', '${columnType}', '${escapeQuotes(
  //   //       formData.parser_id
  //   //     )}', NOW(), NOW(), '${valueType}', '${mandatoryValue}', ${promptOrder}
  //   //     );`;

  //   //     sqlQueries.push(query);
  //   //   }
  //   // };

  //   const generateQueryForItem = (queryItem) => {
  //     let sanitizedPrompt = escapeQuotes(queryItem.prompt);
  //     const sanitizedColumn = sanitizeColumnName(queryItem.column);
  //     const columnType = queryItem.isTablePrompt ? "table" : "common";
  //     const promptOrder = queryItem.promptOrder || 1;
  //     const parentNameValue = escapeQuotes(queryItem.name || "");

  //     // Handle metadata column with JSON that contains system_prompt
  //     if (
  //       queryItem.column === "metadata" &&
  //       queryItem.prompt &&
  //       queryItem.prompt.trim().startsWith("{")
  //     ) {
  //       try {
  //         const metadataJson = JSON.parse(queryItem.prompt);
  //         if (metadataJson.system_prompt) {
  //           const prompts = metadataJson.system_prompt
  //             .replace(/\|/g, "\n")
  //             .split("\n")
  //             .map((prompt) => prompt.trim())
  //             .filter((prompt) => prompt);

  //           metadataJson.system_prompt = prompts.join(" | ");
  //           sanitizedPrompt = escapeQuotes(JSON.stringify(metadataJson));
  //         }
  //       } catch (e) {
  //         // keep original prompt if JSON parse fails
  //       }
  //     }

  //     let systemPrompt = formData.systemPrompt || queryItem.systemPrompt || "";
  //     if (systemPrompt) {
  //       const prompts = systemPrompt
  //         .replace(/\|/g, "\n")
  //         .split("\n")
  //         .map((prompt) => prompt.trim())
  //         .filter((prompt) => prompt);

  //       systemPrompt = escapeQuotes(prompts.join(" | "));
  //     }

  //     if (
  //       queryItem.isTablePrompt &&
  //       queryItem.children &&
  //       queryItem.children.length > 0
  //     ) {
  //       const parentValueType = escapeQuotes(queryItem.dataType || "string");
  //       const parentMandatoryValue = queryItem.isMandatory ? "true" : "false";

  //       const childPrompts = queryItem.children
  //         .map((child) => escapeQuotes(child.prompt))
  //         .join(" | ");
  //       const childColumns = queryItem.children
  //         .map((child) => sanitizeColumnName(child.column))
  //         .join(", ");
  //       const childValueTypes = queryItem.children
  //         .map((child) => escapeQuotes(child.dataType || "string"))
  //         .join(",");
  //       const childMandatoryValues = queryItem.children
  //         .map((child) => (child.isMandatory ? "true" : "false"))
  //         .join(",");
  //       const childNames = queryItem.children
  //         .map((child) => escapeQuotes(child.name || ""))
  //         .join(", ");

  //       const combinedPromptOrders = `${promptOrder}`;
  //       const combinedValueTypes = [parentValueType, childValueTypes]
  //         .filter(Boolean)
  //         .join(",");
  //       const combinedMandatoryValues = [
  //         parentMandatoryValue,
  //         childMandatoryValues,
  //       ]
  //         .filter(Boolean)
  //         .join(",");

  //       const fullPrompt = systemPrompt
  //         ? `${systemPrompt} | ${sanitizedPrompt} | ${childPrompts}`
  //         : `${sanitizedPrompt} | ${childPrompts}`;

  //       const fullName = [parentNameValue, childNames]
  //         .filter(Boolean)
  //         .join(", ");

  //       const tableQuery = `INSERT INTO llm_parser_prompt (
  //         id, prompt, db_column, column_type, parser_id, date_created, date_updated, value_type, mandatory_value, prompt_order, name
  //       ) VALUES (
  //         NULL, '${fullPrompt}', '${sanitizedColumn}, ${childColumns}', '${columnType}', '${escapeQuotes(
  //         formData.parser_id
  //       )}', NOW(), NOW(), '${combinedValueTypes}', '${combinedMandatoryValues}', '${combinedPromptOrders}', '${fullName}'
  //       );`;

  //       sqlQueries.push(tableQuery);
  //     } else {
  //       // non-table prompt
  //       const valueType = escapeQuotes(queryItem.dataType || "string");
  //       const mandatoryValue = queryItem.isMandatory ? "true" : "false";

  //       const fullPrompt =
  //         systemPrompt && queryItem.column !== "metadata"
  //           ? `${systemPrompt} | ${sanitizedPrompt}`
  //           : sanitizedPrompt;

  //       const query = `INSERT INTO llm_parser_prompt (
  //         id, prompt, db_column, column_type, parser_id, date_created, date_updated, value_type, mandatory_value, prompt_order, name
  //       ) VALUES (
  //         NULL, '${fullPrompt}', '${sanitizedColumn}', '${columnType}', '${escapeQuotes(
  //         formData.parser_id
  //       )}', NOW(), NOW(), '${valueType}', '${mandatoryValue}', ${promptOrder}, '${parentNameValue}'
  //       );`;

  //       sqlQueries.push(query);
  //     }
  //   };

  //   mergedItems.forEach((queryItem) => {
  //     generateQueryForItem(queryItem);
  //   });

  //   const combinedSqlQueries = sqlQueries.join("\n");
  //   setGeneratedQuery(combinedSqlQueries);
  //   setShowForm(false);
  // };

  // const generateSqlQuery = (e) => {
  //   e.preventDefault();

  //   if (!formData.parser_id) {
  //     setErrors({ parser_id: "Parser ID is required." });
  //     return;
  //   }

  //   if (!item || !Array.isArray(item) || item.length === 0) {
  //     setGeneratedQuery("No valid data available.");
  //     return;
  //   }

  //   const mergedSystemPrompt = systemPrompt || "";
  //   console.log("systemPrompt in generateSqlQuery:", mergedSystemPrompt);

  //   // Merge systemPrompt into items where column = metadata
  //   const mergedItems = item.map((queryItem) => {
  //     if (
  //       queryItem.column === "metadata" &&
  //       queryItem.prompt &&
  //       queryItem.prompt.trim().startsWith("{") &&
  //       mergedSystemPrompt.trim()
  //     ) {
  //       try {
  //         const metadataJson = JSON.parse(queryItem.prompt);
  //         metadataJson.system_prompt = mergedSystemPrompt;
  //         return {
  //           ...queryItem,
  //           prompt: JSON.stringify(metadataJson), // raw JSON
  //         };
  //       } catch (e) {
  //         return queryItem;
  //       }
  //     }
  //     return queryItem;
  //   });

  //   const seenColumns = new Set();
  //   const duplicateColumns = new Set();
  //   const emptyColumns = [];

  //   mergedItems.forEach((queryItem) => {
  //     if (!queryItem.column || queryItem.column.trim() === "") {
  //       emptyColumns.push(queryItem.column);
  //     }

  //     if (
  //       queryItem.column.toLowerCase() !== "metadata" &&
  //       seenColumns.has(queryItem.column)
  //     ) {
  //       duplicateColumns.add(queryItem.column);
  //     } else {
  //       seenColumns.add(queryItem.column);
  //     }

  //     if (queryItem.isTablePrompt && queryItem.children) {
  //       queryItem.children.forEach((child) => {
  //         if (!child.column || child.column.trim() === "") {
  //           emptyColumns.push(child.column);
  //         }
  //         if (
  //           child.column.toLowerCase() !== "metadata" &&
  //           seenColumns.has(child.column)
  //         ) {
  //           duplicateColumns.add(child.column);
  //         } else {
  //           seenColumns.add(child.column);
  //         }
  //       });
  //     }
  //   });

  //   if (emptyColumns.length > 0) {
  //     setInvalidColumns([`Empty column name(s) found.`]);
  //     return;
  //   }

  //   if (duplicateColumns.size > 0) {
  //     setInvalidColumns([
  //       `Duplicate columns found: ${Array.from(duplicateColumns).join(
  //         ", "
  //       )}. Columns must be unique, except for 'metadata'.`,
  //     ]);
  //     return;
  //   }

  //   let sqlQueries = [];

  //   const generateQueryForItem = (queryItem) => {
  //     let sanitizedPrompt = escapeQuotes(queryItem.prompt);
  //     const sanitizedColumn = sanitizeColumnName(queryItem.column);
  //     const columnType = queryItem.isTablePrompt ? "table" : "common";
  //     const promptOrder = queryItem.promptOrder || 1;
  //     const parentNameValue = escapeQuotes(queryItem.name || "");

  //     // ✅ Handle JSON metadata escaping
  //     if (queryItem.column === "metadata" && queryItem.prompt) {
  //       try {
  //         const metadataJson = JSON.parse(queryItem.prompt);

  //         if (metadataJson.system_prompt) {
  //           const prompts = metadataJson.system_prompt
  //             .replace(/\|/g, "\n")
  //             .split("\n")
  //             .map((p) => p.trim())
  //             .filter((p) => p);
  //           metadataJson.system_prompt = prompts.join("\n");
  //         }

  //         const prettyJson = JSON.stringify(metadataJson, null, 2); // Pretty print
  //         const newlinesEscaped = prettyJson.replace(/\n/g, "\\r\\n"); // Escape newlines
  //         sanitizedPrompt = newlinesEscaped.replace(/"/g, '\\"'); // Escape double quotes
  //       } catch (err) {
  //         console.error("Error parsing metadata JSON:", err);
  //       }
  //     }

  //     let systemPromptVal =
  //       formData.systemPrompt || queryItem.systemPrompt || "";
  //     if (systemPromptVal) {
  //       const prompts = systemPromptVal
  //         .replace(/\|/g, "\n")
  //         .split("\n")
  //         .map((p) => p.trim())
  //         .filter((p) => p);
  //       systemPromptVal = escapeQuotes(prompts.join(" | "));
  //     }

  //     if (queryItem.isTablePrompt && queryItem.children?.length > 0) {
  //       const parentValueType = escapeQuotes(queryItem.dataType || "string");
  //       const parentMandatoryValue = queryItem.isMandatory ? "true" : "false";

  //       const childPrompts = queryItem.children
  //         .map((child) => escapeQuotes(child.prompt))
  //         .join(" | ");
  //       const childColumns = queryItem.children
  //         .map((child) => sanitizeColumnName(child.column))
  //         .join(", ");
  //       const childValueTypes = queryItem.children
  //         .map((child) => escapeQuotes(child.dataType || "string"))
  //         .join(",");
  //       const childMandatoryValues = queryItem.children
  //         .map((child) => (child.isMandatory ? "true" : "false"))
  //         .join(",");
  //       const childNames = queryItem.children
  //         .map((child) => escapeQuotes(child.name || ""))
  //         .join(", ");

  //       const combinedPrompt = systemPromptVal
  //         ? `${systemPromptVal} | ${sanitizedPrompt} | ${childPrompts}`
  //         : `${sanitizedPrompt} | ${childPrompts}`;
  //       const fullName = [parentNameValue, childNames]
  //         .filter(Boolean)
  //         .join(", ");
  //       const combinedValueTypes = [parentValueType, childValueTypes]
  //         .filter(Boolean)
  //         .join(",");
  //       const combinedMandatoryValues = [
  //         parentMandatoryValue,
  //         childMandatoryValues,
  //       ]
  //         .filter(Boolean)
  //         .join(",");

  //       const tableQuery = `INSERT INTO llm_parser_prompt (
  //         id, prompt, db_column, column_type, parser_id, date_created, date_updated, value_type, mandatory_value, prompt_order, name
  //       ) VALUES (
  //         NULL, '${combinedPrompt}', '${sanitizedColumn}, ${childColumns}', 'table', '${escapeQuotes(
  //         formData.parser_id
  //       )}', NOW(), NOW(), '${combinedValueTypes}', '${combinedMandatoryValues}', ${promptOrder}, '${fullName}'
  //       );`;
  //       sqlQueries.push(tableQuery);
  //     } else {
  //       const valueType = escapeQuotes(queryItem.dataType || "string");
  //       const mandatoryValue = queryItem.isMandatory ? "true" : "false";
  //       const fullPrompt =
  //         systemPromptVal && queryItem.column !== "metadata"
  //           ? `${systemPromptVal} | ${sanitizedPrompt}`
  //           : sanitizedPrompt;

  //       const query = `INSERT INTO llm_parser_prompt (
  //         id, prompt, db_column, column_type, parser_id, date_created, date_updated, value_type, mandatory_value, prompt_order, name
  //       ) VALUES (
  //         NULL, '${fullPrompt}', '${sanitizedColumn}', '${columnType}', '${escapeQuotes(
  //         formData.parser_id
  //       )}', NOW(), NOW(), '${valueType}', '${mandatoryValue}', ${promptOrder}, '${parentNameValue}'
  //       );`;
  //       sqlQueries.push(query);
  //     }
  //   };

  //   mergedItems.forEach((queryItem) => generateQueryForItem(queryItem));
  //   const combinedSqlQueries = sqlQueries.join("\n\n");

  //   setGeneratedQuery(combinedSqlQueries);
  //   setShowForm(false);
  // };

  const generateSqlQuery = (e) => {
    e.preventDefault();

    if (!formData.parser_id) {
      setErrors({ parser_id: "Parser ID is required." });
      return;
    }

    if (!item || !Array.isArray(item) || item.length === 0) {
      setGeneratedQuery("No valid data available.");
      return;
    }

    const mergedSystemPrompt = systemPrompt || "";
    console.log("systemPrompt in generateSqlQuery:", mergedSystemPrompt);

    // Merge systemPrompt into metadata
    const mergedItems = item.map((queryItem) => {
      if (
        queryItem.column === "metadata" &&
        queryItem.prompt &&
        queryItem.prompt.trim().startsWith("{") &&
        mergedSystemPrompt.trim()
      ) {
        try {
          const metadataJson = JSON.parse(queryItem.prompt);
          metadataJson.system_prompt = mergedSystemPrompt;
          return {
            ...queryItem,
            prompt: JSON.stringify(metadataJson),
          };
        } catch (e) {
          return queryItem;
        }
      }
      return queryItem;
    });

    // Validate empty or duplicate column names
    const seenColumns = new Set();
    const duplicateColumns = new Set();
    const emptyColumns = [];

    mergedItems.forEach((queryItem) => {
      if (!queryItem.column || queryItem.column.trim() === "") {
        emptyColumns.push(queryItem.column);
      }

      if (
        queryItem.column.toLowerCase() !== "metadata" &&
        seenColumns.has(queryItem.column)
      ) {
        duplicateColumns.add(queryItem.column);
      } else {
        seenColumns.add(queryItem.column);
      }

      if (queryItem.isTablePrompt && queryItem.children) {
        queryItem.children.forEach((child) => {
          if (!child.column || child.column.trim() === "") {
            emptyColumns.push(child.column);
          }
          if (
            child.column.toLowerCase() !== "metadata" &&
            seenColumns.has(child.column)
          ) {
            duplicateColumns.add(child.column);
          } else {
            seenColumns.add(child.column);
          }
        });
      }
    });

    if (emptyColumns.length > 0) {
      setInvalidColumns([`Empty column name(s) found.`]);
      return;
    }

    if (duplicateColumns.size > 0) {
      setInvalidColumns([
        `Duplicate columns found: ${Array.from(duplicateColumns).join(
          ", "
        )}. Columns must be unique, except for 'metadata'.`,
      ]);
      return;
    }

    let sqlQueries = [];

    const escapeQuotes = (str) =>
      str.replace(/'/g, "\\'").replace(/\r?\n/g, "\\n");
    const sanitizeColumnName = (col) =>
      col.trim().replace(/\s+/g, "_").toLowerCase();

    const generateQueryForItem = (queryItem) => {
      let sanitizedPrompt = escapeQuotes(queryItem.prompt || "");
      const sanitizedColumn = sanitizeColumnName(queryItem.column);
      const columnType = queryItem.isTablePrompt ? "table" : "common";
      const promptOrder = queryItem.promptOrder || 1;
      const parentNameValue = escapeQuotes(queryItem.name || "");

      // 🔥 Special handling for metadata
      if (queryItem.column === "metadata" && queryItem.prompt) {
        try {
          const metadataJson = JSON.parse(queryItem.prompt);

          // Handle system_prompt newlines before stringifying
          if (metadataJson.system_prompt) {
            // Replace actual newlines with \\n (which will become \\\\n after JSON.stringify and SQL escaping)
            metadataJson.system_prompt = metadataJson.system_prompt.replace(
              /\n/g,
              "\\\\n"
            );
          }

          // Stringify with proper formatting and escape for SQL
          sanitizedPrompt = JSON.stringify(metadataJson, null, 2)
            .replace(/\n\s*/g, "  ") // Replace newlines and indentation with double spaces
            .replace(/^{\s*/, "{") // Remove spaces after opening brace
            .replace(/\s*}$/, "}") // Remove spaces before closing brace
            .replace(/"/g, '\\"') // Escape double quotes
            .replace(/'/g, "\\'"); // Escape single quotes

          queryItem.name = "metadata"; // force column's name
        } catch (err) {
          console.error("Error parsing metadata JSON:", err);
        }
      }

      let systemPromptVal =
        formData.systemPrompt || queryItem.systemPrompt || "";
      if (systemPromptVal) {
        const prompts = systemPromptVal
          .replace(/\|/g, "\n")
          .split("\n")
          .map((p) => p.trim())
          .filter((p) => p);
        systemPromptVal = escapeQuotes(prompts.join(" | "));
      }

      if (queryItem.isTablePrompt && queryItem.children?.length > 0) {
        const parentValueType = escapeQuotes(queryItem.dataType || "string");
        const parentMandatoryValue = queryItem.isMandatory ? "true" : "false";

        const childPrompts = queryItem.children
          .map((child) => escapeQuotes(child.prompt))
          .join(" | ");
        const childColumns = queryItem.children
          .map((child) => sanitizeColumnName(child.column))
          .join(", ");
        const childValueTypes = queryItem.children
          .map((child) => escapeQuotes(child.dataType || "string"))
          .join(",");
        const childMandatoryValues = queryItem.children
          .map((child) => (child.isMandatory ? "true" : "false"))
          .join(",");
        const childNames = queryItem.children
          .map((child) => escapeQuotes(child.name || ""))
          .join(", ");

        const combinedPrompt = systemPromptVal
          ? `${systemPromptVal} | ${sanitizedPrompt} | ${childPrompts}`
          : `${sanitizedPrompt} | ${childPrompts}`;

        const fullName = [parentNameValue, childNames]
          .filter(Boolean)
          .join(", ");
        const combinedValueTypes = [parentValueType, childValueTypes].join(",");
        const combinedMandatoryValues = [
          parentMandatoryValue,
          childMandatoryValues,
        ].join(",");

        sqlQueries.push(`INSERT INTO llm_parser_prompt (
            id, prompt, db_column, column_type, parser_id, date_created, date_updated, value_type, mandatory_value, prompt_order, name
          ) VALUES (
            NULL, '${combinedPrompt}', '${sanitizedColumn}, ${childColumns}', 'table', '${escapeQuotes(
          formData.parser_id
        )}', NOW(), NOW(), '${combinedValueTypes}', '${combinedMandatoryValues}', ${promptOrder}, '${fullName}'
          );`);
      } else {
        const valueType = escapeQuotes(queryItem.dataType || "string");
        const mandatoryValue = queryItem.isMandatory ? "true" : "false";
        const fullPrompt =
          systemPromptVal && queryItem.column !== "metadata"
            ? `${systemPromptVal} | ${sanitizedPrompt}`
            : sanitizedPrompt;

        sqlQueries.push(`INSERT INTO llm_parser_prompt (
            id, prompt, db_column, column_type, parser_id, date_created, date_updated, value_type, mandatory_value, prompt_order, name
          ) VALUES (
            NULL, '${fullPrompt}', '${sanitizedColumn}', '${columnType}', '${escapeQuotes(
          queryItem.column === "metadata" ? "issue" : formData.parser_id
        )}', NOW(), NOW(), '${valueType}', '${mandatoryValue}', ${
          queryItem.column === "metadata" ? 1 : promptOrder
        }, '${queryItem.column === "metadata" ? "metadata" : parentNameValue}'
          );`);
      }
    };

    mergedItems.forEach((queryItem) => generateQueryForItem(queryItem));
    setGeneratedQuery(sqlQueries.join("\n\n"));
    setShowForm(false);
  };

  const handleDownload = () => {
    const blob = new Blob([generatedQuery], { type: "text/sql" });
    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");

    const fileName = `parser_config_${formData.parser_id}.sql`;

    link.href = downloadUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleEditDetails = () => {
    setShowForm(true);
  };

  const closePopup = () => {
    setInvalidColumns([]);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm  flex justify-center items-center z-50"
      onClick={closeModal}
    >
      <div
        className="bg-white p-6 rounded-lg shadow-lg w-2/3"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-xl font-bold mb-4">
          {showForm ? "Enter Parser ID" : "Generated SQL Query"}
        </h3>

        {showForm ? (
          <SqlForm
            formData={formData}
            errors={errors}
            handleInputChange={handleInputChange}
            generateSqlQuery={generateSqlQuery}
          />
        ) : (
          <SqlQueryDisplay
            generatedQuery={generatedQuery}
            handleDownload={handleDownload}
            handleEditDetails={handleEditDetails}
            closeModal={closeModal}
          />
        )}

        {invalidColumns.length > 0 && (
          <Popup
            message={`Invalid DB Columns Found: ${invalidColumns.join(
              ", "
            )}. Please type valid column names.`}
            closePopup={closePopup}
          />
        )}
      </div>
    </div>
  );
};

const SqlForm = ({ formData, errors, handleInputChange, generateSqlQuery }) => (
  <form
    onSubmit={generateSqlQuery}
    className="bg-white p-6 rounded-md shadow-md"
  >
    <div className="mb-4">
      <label
        htmlFor="parser_id"
        className="block text-gray-800 font-medium mb-2"
      >
        Parser ID
      </label>
      <input
        id="parser_id"
        type="text"
        name="parser_id"
        value={formData.parser_id}
        onChange={handleInputChange}
        className={`w-full p-3 border ${
          errors.parser_id ? "border-red-500" : "border-gray-300"
        } rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500`}
        placeholder="Enter parser ID"
      />
      {errors.parser_id && (
        <p className="text-red-500 text-sm mt-1">{errors.parser_id}</p>
      )}
    </div>

    <div className="flex justify-end">
      <button
        type="submit"
        className="px-5 py-2 bg-blue-600 hover:bg-blue-700 transition text-white font-semibold rounded-md"
      >
        Generate SQL
      </button>
    </div>
  </form>
);

const SqlQueryDisplay = ({
  generatedQuery,
  handleDownload,
  handleEditDetails,
  closeModal,
}) => (
  <div className="p-4 bg-white rounded-lg shadow-lg">
    <textarea
      className="w-full h-40 p-3 border border-gray-300 rounded-md mb-6 font-mono text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
      readOnly
      value={generatedQuery}
    />

    <div className="flex flex-wrap justify-end gap-3">
      <button
        onClick={handleDownload}
        className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition"
      >
        Download SQL Script
      </button>
      <button
        onClick={handleEditDetails}
        className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition"
      >
        Edit Details
      </button>
      <button
        onClick={closeModal}
        className="px-4 py-2 bg-red-500 text-white rounded-md hover:bg-red-600 transition"
      >
        Close
      </button>
    </div>
  </div>
);

const Popup = ({ message, closePopup }) => (
  <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
    <div className="bg-white p-6 rounded-lg shadow-lg w-1/3">
      <h3 className="text-lg font-semibold mb-4">Error</h3>
      <p className="mb-4">{message}</p>
      <button
        onClick={closePopup}
        className="px-4 py-2 bg-red-500 text-white rounded-md"
      >
        Close
      </button>
    </div>
  </div>
);

export default ParentTableSqlGenerator;
