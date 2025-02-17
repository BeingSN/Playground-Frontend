// import React, { useEffect, useState } from "react";

// const ParentTableSqlGenerator = ({ isOpen, closeModal, item }) => {
//   const [formData, setFormData] = useState({ parser_id: "" });
//   const [generatedQuery, setGeneratedQuery] = useState("");
//   const [errors, setErrors] = useState({});
//   const [showForm, setShowForm] = useState(true);
//   const [invalidColumns, setInvalidColumns] = useState([]);
//   console.log("inside item", item);

//   useEffect(() => {
//     if (isOpen) {
//       setShowForm(true); // Reset form when modal opens
//     }
//   }, [isOpen]);

//   const handleInputChange = (e) => {
//     const { name, value } = e.target;
//     setFormData((prev) => {
//       const updatedFormData = { ...prev, [name]: value };
//       if (value) {
//         setErrors((prevErrors) => {
//           const updatedErrors = { ...prevErrors };
//           delete updatedErrors[name];
//           return updatedErrors;
//         });
//       }
//       return updatedFormData;
//     });
//   };

//   // const validateColumn = (column) => {
//   //   const sanitizedColumn = column
//   //     .replace(/\s+/g, "")
//   //     .replace(/[^a-zA-Z0-9_]/g, "");
//   //   return /^[a-zA-Z_][a-zA-Z0-9_]{0,63}$/.test(sanitizedColumn);
//   // };

//   const escapeQuotes = (str) => {
//     return str
//       .replace(/\\/g, "\\\\")
//       .replace(/'/g, "\\'")
//       .replace(/"/g, '\\"')
//       .replace(/\0/g, "\\0");
//   };

//   const generateSqlQuery = (e) => {
//     e.preventDefault();

//     // Check if parser_id is provided
//     if (!formData.parser_id) {
//       setErrors({ parser_id: "Parser ID is required." });
//       return;
//     }

//     // Check if 'item' is valid
//     if (!item || !Array.isArray(item) || item.length === 0) {
//       setGeneratedQuery("No valid data available.");
//       return;
//     }

//     // Track columns to check for duplicates and empty values
//     const seenColumns = new Set(); // Track columns that have already been processed
//     const duplicateColumns = new Set(); // Track duplicate column names
//     const emptyColumns = []; // Track empty columns

//     item.forEach((queryItem) => {
//       // Check if the column is empty
//       if (!queryItem.column || queryItem.column.trim() === "") {
//         emptyColumns.push(queryItem.column);
//       }

//       // Check if the column is already in the 'seenColumns' set (i.e., duplicate)
//       if (seenColumns.has(queryItem.column)) {
//         duplicateColumns.add(queryItem.column); // Add to duplicate set if found again
//       } else {
//         seenColumns.add(queryItem.column); // Otherwise, add to 'seenColumns'
//       }

//       // If it's a table prompt and has children, check for duplicates and empty columns among children
//       if (queryItem.isTablePrompt && queryItem.children) {
//         queryItem.children.forEach((child) => {
//           if (!child.column || child.column.trim() === "") {
//             emptyColumns.push(child.column); // Add to empty columns if found
//           }
//           if (seenColumns.has(child.column)) {
//             duplicateColumns.add(child.column); // Add to duplicate set if child column is a duplicate
//           } else {
//             seenColumns.add(child.column); // Otherwise, add child column to 'seenColumns'
//           }
//         });
//       }
//     });

//     // If there are empty columns, set the error message
//     if (emptyColumns.length > 0) {
//       setInvalidColumns([
//         `Empty column name(s) found: ${emptyColumns.join(
//           ", "
//         )}. Please ensure all column names are filled in.`,
//       ]);
//       return; // Stop further processing if empty columns are found
//     }

//     // If there are duplicate columns, set the error message
//     if (duplicateColumns.size > 0) {
//       const duplicateColumnsList = Array.from(duplicateColumns).join(", ");
//       setInvalidColumns([
//         `Duplicate columns found with column name: ${duplicateColumnsList}. All columns should be unique.`,
//       ]);
//       return; // Stop further processing if duplicates are found
//     }

//     // Continue processing SQL queries only if there are no duplicates or empty columns
//     let sqlQueries = [];

//     const generateQueryForItem = (queryItem) => {
//       // Sanitize and escape input values to prevent SQL injection
//       const sanitizedPrompt = escapeQuotes(queryItem.prompt);
//       const sanitizedColumn = escapeQuotes(queryItem.column)
//         .replace(/\s+/g, "")
//         .replace(/[^a-zA-Z0-9_]/g, "")
//         .toLowerCase(); // Clean the column name

//       const columnType = queryItem.isTablePrompt ? "table" : "common"; // Determine if the column is a table prompt

//       // Generate queries for table prompts with children
//       if (queryItem.isTablePrompt && queryItem.children) {
//         const childPrompts = queryItem.children
//           .map((child) => escapeQuotes(child.prompt))
//           .join(" | ");
//         const childColumns = queryItem.children
//           .map((child) =>
//             escapeQuotes(child.column)
//               .replace(/\s+/g, "")
//               .replace(/[^a-zA-Z0-9_]/g, "")
//               .toLowerCase()
//           )
//           .join(", "); // Clean child columns

//         const tableQuery = `INSERT INTO llm_parser_prompt (id, prompt, db_column, column_type, parser_id, date_created, date_updated)
//           VALUES (null, '${sanitizedPrompt} | ${childPrompts}', '${sanitizedColumn}, ${childColumns}', '${columnType}', '${escapeQuotes(
//           formData.parser_id
//         )}', now(), now())`;
//         sqlQueries.push(tableQuery);
//       } else {
//         // Common query for non-table prompts
//         const query = `INSERT INTO llm_parser_prompt (id, prompt, db_column, column_type, parser_id, date_created, date_updated)
//           VALUES (null, '${sanitizedPrompt}', '${sanitizedColumn}', '${columnType}', '${escapeQuotes(
//           formData.parser_id
//         )}', now(), now())`;
//         sqlQueries.push(query);
//       }
//     };

//     // Generate queries for all items
//     item.forEach((queryItem) => {
//       generateQueryForItem(queryItem);
//     });

//     // Combine all SQL queries and set the final result
//     const combinedSqlQueries = sqlQueries.join(";\n") + ";";
//     setGeneratedQuery(combinedSqlQueries); // Set the final SQL queries
//     setShowForm(false); // Hide the form after query generation
//   };

//   const handleDownload = () => {
//     const blob = new Blob([generatedQuery], { type: "text/sql" });
//     const downloadUrl = URL.createObjectURL(blob);
//     const link = document.createElement("a");

//     // Use parser_id for the file name
//     const fileName = `parser_config_${formData.parser_id}.sql`;

//     link.href = downloadUrl;
//     link.download = fileName; // Set the dynamic file name
//     document.body.appendChild(link);
//     link.click();
//     document.body.removeChild(link);
//   };

//   const handleEditDetails = () => {
//     setShowForm(true);
//   };

//   const closePopup = () => {
//     setInvalidColumns([]);
//   };

//   if (!isOpen) return null;

//   return (
//     <div
//       className="fixed inset-0 bg-gray-500 bg-opacity-75 flex justify-center items-center z-50"
//       onClick={closeModal}
//     >
//       <div
//         className="bg-white p-6 rounded-lg shadow-lg w-2/3"
//         onClick={(e) => e.stopPropagation()}
//       >
//         <h3 className="text-xl font-bold mb-4">
//           {showForm ? "Enter Parser ID" : "Generated SQL Query"}
//         </h3>

//         {showForm ? (
//           <SqlForm
//             formData={formData}
//             errors={errors}
//             handleInputChange={handleInputChange}
//             generateSqlQuery={generateSqlQuery}
//           />
//         ) : (
//           <SqlQueryDisplay
//             generatedQuery={generatedQuery}
//             handleDownload={handleDownload}
//             handleEditDetails={handleEditDetails}
//             closeModal={closeModal}
//           />
//         )}

//         {invalidColumns.length > 0 && (
//           <Popup
//             message={`Invalid DB Columns Found: ${invalidColumns.join(
//               ", "
//             )}. Please type valid column names.`}
//             closePopup={closePopup}
//           />
//         )}
//       </div>
//     </div>
//   );
// };

// const SqlForm = ({ formData, errors, handleInputChange, generateSqlQuery }) => (
//   <form onSubmit={generateSqlQuery}>
//     <div className="mb-4">
//       <label
//         htmlFor="parser_id"
//         className="block text-gray-700 font-semibold mb-2"
//       >
//         Parser ID
//       </label>
//       <input
//         id="parser_id"
//         type="text"
//         name="parser_id"
//         value={formData.parser_id}
//         onChange={handleInputChange}
//         className={`w-full p-2 border ${
//           errors.parser_id ? "border-red-500" : "border-gray-300"
//         } rounded-md`}
//       />
//       {errors.parser_id && (
//         <span className="text-red-500 text-sm">{errors.parser_id}</span>
//       )}
//     </div>
//     <div className="flex justify-end">
//       <button
//         type="submit"
//         className="px-4 py-2 bg-blue-500 text-white rounded-md mr-2"
//       >
//         Generate SQL
//       </button>
//     </div>
//   </form>
// );

// const SqlQueryDisplay = ({
//   generatedQuery,
//   handleDownload,
//   handleEditDetails,
//   closeModal,
// }) => (
//   <>
//     <textarea
//       className="w-full h-40 p-2 border border-gray-300 rounded-md mb-4"
//       readOnly
//       value={generatedQuery}
//     />
//     <div className="flex justify-end">
//       <button
//         onClick={handleDownload}
//         className="px-4 py-2 bg-blue-500 text-white rounded-md mr-2"
//       >
//         Download SQL Script
//       </button>
//       <button
//         onClick={handleEditDetails}
//         className="px-4 py-2 bg-gray-700 text-white rounded-md mr-2"
//       >
//         Edit Details
//       </button>
//       <button
//         onClick={closeModal}
//         className="px-4 py-2 bg-gray-700 text-white rounded-md"
//       >
//         Close
//       </button>
//     </div>
//   </>
// );

// const Popup = ({ message, closePopup }) => (
//   <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
//     <div className="bg-white p-6 rounded-lg shadow-lg w-1/3">
//       <h3 className="text-lg font-semibold mb-4">Error</h3>
//       <p className="mb-4">{message}</p>
//       <button
//         onClick={closePopup}
//         className="px-4 py-2 bg-red-500 text-white rounded-md"
//       >
//         Close
//       </button>
//     </div>
//   </div>
// );

// export default ParentTableSqlGenerator;

import React, { useEffect, useState } from "react";

const ParentTableSqlGenerator = ({ isOpen, closeModal, item }) => {
  const [formData, setFormData] = useState({ parser_id: "" });
  const [generatedQuery, setGeneratedQuery] = useState("");
  const [errors, setErrors] = useState({});
  const [showForm, setShowForm] = useState(true);
  const [invalidColumns, setInvalidColumns] = useState([]);
  console.log("inside item", item);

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

  // const escapeQuotes = (str) => {
  //   return str
  //     .trim() // Remove leading and trailing spaces
  //     .replace(/\s+/g, " ") // Collapse multiple spaces into a single space
  //     .replace(/\\\n/g, "") // Remove trailing newline characters
  //     .replace(/\\/g, "\\\\")
  //     .replace(/'/g, "\\'")
  //     .replace(/"/g, '\\"')
  //     .replace(/\0/g, "\\0");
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

  //   const seenColumns = new Set();
  //   const duplicateColumns = new Set();
  //   const emptyColumns = [];

  //   item.forEach((queryItem) => {
  //     if (!queryItem.column || queryItem.column.trim() === "") {
  //       emptyColumns.push(queryItem.column);
  //     }

  //     // Ignore 'metadata' columns when checking for duplicates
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

  //         // Ignore 'metadata' columns when checking for duplicates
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

  //   const generateQueryForItem = (queryItem) => {
  //     const sanitizedPrompt = escapeQuotes(queryItem.prompt);
  //     const sanitizedColumn = escapeQuotes(queryItem.column)
  //       .replace(/\s+/g, "")
  //       .replace(/[^a-zA-Z0-9_]/g, "")
  //       .toLowerCase();

  //     const columnType = queryItem.isTablePrompt ? "table" : "common";

  //     if (queryItem.isTablePrompt && queryItem.children) {
  //       const childPrompts = queryItem.children
  //         .map((child) => escapeQuotes(child.prompt))
  //         .join(" | ");
  //       const childColumns = queryItem.children
  //         .map((child) =>
  //           escapeQuotes(child.column)
  //             .replace(/\s+/g, "")
  //             .replace(/[^a-zA-Z0-9_]/g, "")
  //             .toLowerCase()
  //         )
  //         .join(", ");

  //       const tableQuery = `INSERT INTO llm_parser_prompt (id, prompt, db_column, column_type, parser_id, date_created, date_updated)
  //         VALUES (null, '${sanitizedPrompt} | ${childPrompts}', '${sanitizedColumn}, ${childColumns}', '${columnType}', '${escapeQuotes(
  //         formData.parser_id
  //       )}', now(), now())`;
  //       sqlQueries.push(tableQuery);
  //     } else {
  //       const query = `INSERT INTO llm_parser_prompt (id, prompt, db_column, column_type, parser_id, date_created, date_updated)
  //         VALUES (null, '${sanitizedPrompt}', '${sanitizedColumn}', '${columnType}', '${escapeQuotes(
  //         formData.parser_id
  //       )}', now(), now())`;
  //       sqlQueries.push(query);
  //     }
  //   };

  //   item.forEach((queryItem) => {
  //     generateQueryForItem(queryItem);
  //   });

  //   const combinedSqlQueries = sqlQueries.join(";\n") + ";";
  //   setGeneratedQuery(combinedSqlQueries);
  //   setShowForm(false);
  // };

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

  const sanitizeColumnName = (column) => {
    return column
      .trim()
      .replace(/\s+/g, "") // Remove spaces
      .toLowerCase(); // Convert to lowercase
    // Removed the regex that was stripping special characters
  };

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

    const seenColumns = new Set();
    const duplicateColumns = new Set();
    const emptyColumns = [];

    item.forEach((queryItem) => {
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
      setInvalidColumns([
        `Empty column name(s) found: ${emptyColumns.join(
          ", "
        )}. Please ensure all column names are filled in.`,
      ]);
      return;
    }

    if (duplicateColumns.size > 0) {
      setInvalidColumns([
        `Duplicate columns found: ${Array.from(duplicateColumns).join(
          ", "
        )}. All columns should be unique, except for 'metadata'.`,
      ]);
      return;
    }

    let sqlQueries = [];

    const generateQueryForItem = (queryItem) => {
      const sanitizedPrompt = escapeQuotes(queryItem.prompt);
      const sanitizedColumn = sanitizeColumnName(queryItem.column);
      const columnType = queryItem.isTablePrompt ? "table" : "common";

      if (queryItem.isTablePrompt && queryItem.children) {
        const childPrompts = queryItem.children
          .map((child) => escapeQuotes(child.prompt))
          .join(" | ");
        const childColumns = queryItem.children
          .map((child) => sanitizeColumnName(child.column))
          .join(", ");

        const tableQuery = `INSERT INTO llm_parser_prompt (id, prompt, db_column, column_type, parser_id, date_created, date_updated)
          VALUES (null, '${sanitizedPrompt} | ${childPrompts}', '${sanitizedColumn}, ${childColumns}', '${columnType}', '${escapeQuotes(
          formData.parser_id
        )}', now(), now())`;
        sqlQueries.push(tableQuery);
      } else {
        const query = `INSERT INTO llm_parser_prompt (id, prompt, db_column, column_type, parser_id, date_created, date_updated)
          VALUES (null, '${sanitizedPrompt}', '${sanitizedColumn}', '${columnType}', '${escapeQuotes(
          formData.parser_id
        )}', now(), now())`;
        sqlQueries.push(query);
      }
    };

    item.forEach((queryItem) => {
      generateQueryForItem(queryItem);
    });

    const combinedSqlQueries = sqlQueries.join(";\n") + ";";
    setGeneratedQuery(combinedSqlQueries);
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
      className="fixed inset-0 bg-gray-500 bg-opacity-75 flex justify-center items-center z-50"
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
  <form onSubmit={generateSqlQuery}>
    <div className="mb-4">
      <label
        htmlFor="parser_id"
        className="block text-gray-700 font-semibold mb-2"
      >
        Parser ID
      </label>
      <input
        id="parser_id"
        type="text"
        name="parser_id"
        value={formData.parser_id}
        onChange={handleInputChange}
        className={`w-full p-2 border ${
          errors.parser_id ? "border-red-500" : "border-gray-300"
        } rounded-md`}
      />
      {errors.parser_id && (
        <span className="text-red-500 text-sm">{errors.parser_id}</span>
      )}
    </div>
    <div className="flex justify-end">
      <button
        type="submit"
        className="px-4 py-2 bg-blue-500 text-white rounded-md mr-2"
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
  <>
    <textarea
      className="w-full h-40 p-2 border border-gray-300 rounded-md mb-4"
      readOnly
      value={generatedQuery}
    />
    <div className="flex justify-end">
      <button
        onClick={handleDownload}
        className="px-4 py-2 bg-blue-500 text-white rounded-md mr-2"
      >
        Download SQL Script
      </button>
      <button
        onClick={handleEditDetails}
        className="px-4 py-2 bg-gray-700 text-white rounded-md mr-2"
      >
        Edit Details
      </button>
      <button
        onClick={closeModal}
        className="px-4 py-2 bg-gray-700 text-white rounded-md"
      >
        Close
      </button>
    </div>
  </>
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
