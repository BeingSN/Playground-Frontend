// import React, { useEffect, useState } from "react";

// const ParentTableSqlGenerator = ({ isOpen, closeModal, item }) => {
//   const [formData, setFormData] = useState({ parser_id: "" });
//   const [generatedQuery, setGeneratedQuery] = useState("");
//   const [errors, setErrors] = useState({});
//   const [showForm, setShowForm] = useState(true);
//   const [invalidColumns, setInvalidColumns] = useState([]); // To store invalid columns

//   useEffect(() => {
//     if (isOpen) {
//       setShowForm(true); // Reset to show the form whenever the modal opens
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

//   const validateColumn = (column) => {
//     const sanitizedColumn = column
//       .replace(/\s+/g, "")
//       .replace(/[^a-zA-Z0-9_]/g, "");
//     return /^[a-zA-Z_][a-zA-Z0-9_]{0,63}$/.test(sanitizedColumn);
//   };

//   const escapeQuotes = (str) => {
//     // Escape single quotes, backslashes, and double quotes
//     return str
//       .replace(/\\/g, "\\\\") // Escape backslashes first
//       .replace(/'/g, "\\'") // Escape single quotes
//       .replace(/"/g, '\\"') // Escape double quotes
//       .replace(/\0/g, "\\0"); // Escape null characters (if needed in SQL)
//   };

//   const generateSqlQuery = (e) => {
//     e.preventDefault();

//     // Validate parser_id is provided
//     if (!formData.parser_id) {
//       setErrors({ parser_id: "Parser ID is required." });
//       return;
//     }

//     if (!item || !Array.isArray(item) || item.length === 0) {
//       setGeneratedQuery("No valid data available.");
//       return;
//     }

//     const invalidCols = [];

//     // Validate each column in the item
//     item.forEach((queryItem) => {
//       if (!validateColumn(queryItem.column)) {
//         invalidCols.push(queryItem.column);
//       }

//       // Validate children columns if present
//       if (queryItem.isTablePrompt && queryItem.children) {
//         queryItem.children.forEach((child) => {
//           if (!validateColumn(child.column)) {
//             invalidCols.push(child.column);
//           }
//         });
//       }
//     });

//     // If invalid columns exist, show the popup
//     if (invalidCols.length > 0) {
//       setInvalidColumns(invalidCols);
//       return;
//     }

//     // Generate SQL queries if all columns are valid
//     let sqlQueries = [];
//     const generateQueryForItem = (queryItem) => {
//       const sanitizedPrompt = escapeQuotes(queryItem.prompt);
//       const sanitizedColumn = escapeQuotes(queryItem.column)
//         .replace(/\s+/g, "") // Remove whitespace
//         .replace(/[^a-zA-Z0-9_]/g, "") // Allow only alphanumeric and underscores
//         .toLowerCase();

//       const columnType = queryItem.isTablePrompt ? "table" : "common";

//       let query = `INSERT INTO llm_parser_prompt (id, prompt, db_column, column_type, parser_id, date_created, date_updated)
//       VALUES (null, '${sanitizedPrompt}', '${sanitizedColumn}', '${columnType}', '${escapeQuotes(
//         formData.parser_id
//       )}', now(), now())`;

//       // If there are children columns, generate additional queries
//       if (
//         queryItem.isTablePrompt &&
//         queryItem.children &&
//         queryItem.children.length > 0
//       ) {
//         queryItem.children.forEach((child) => {
//           const sanitizedChildPrompt = escapeQuotes(child.prompt);
//           const sanitizedChildColumn = escapeQuotes(child.column)
//             .replace(/\s+/g, "")
//             .replace(/[^a-zA-Z0-9_]/g, "")
//             .toLowerCase();

//           query += `, (null, '${sanitizedChildPrompt}', '${sanitizedChildColumn}', 'table', '${escapeQuotes(
//             formData.parser_id
//           )}', now(), now())`;
//         });
//       }

//       sqlQueries.push(query);
//     };

//     item.forEach((queryItem) => {
//       generateQueryForItem(queryItem);
//     });

//     const combinedSqlQueries = sqlQueries.join(";\n") + ";";
//     setGeneratedQuery(combinedSqlQueries);
//     setShowForm(false);
//   };

//   const handleDownload = () => {
//     const blob = new Blob([generatedQuery], { type: "text/sql" });
//     const downloadUrl = URL.createObjectURL(blob);
//     const link = document.createElement("a");
//     link.href = downloadUrl;
//     link.download = "parser_config.sql";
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

// const Popup = ({ message, closePopup }) => {
//   return (
//     <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
//       <div className="bg-white p-6 rounded-lg shadow-lg w-1/3">
//         <h3 className="text-lg font-semibold mb-4">Error</h3>
//         <p className="mb-4">{message}</p>
//         <button
//           onClick={closePopup}
//           className="px-4 py-2 bg-red-500 text-white rounded-md"
//         >
//           Close
//         </button>
//       </div>
//     </div>
//   );
// };

// export default ParentTableSqlGenerator;

// const SqlForm = ({ formData, errors, handleInputChange, generateSqlQuery }) => {
//   return (
//     <form onSubmit={generateSqlQuery}>
//       <div className="mb-4">
//         <label
//           htmlFor="parser_id"
//           className="block text-gray-700 font-semibold mb-2"
//         >
//           Parser ID
//         </label>
//         <input
//           id="parser_id"
//           type="text"
//           name="parser_id"
//           value={formData.parser_id}
//           onChange={handleInputChange}
//           className={`w-full p-2 border ${
//             errors.parser_id ? "border-red-500" : "border-gray-300"
//           } rounded-md`}
//         />
//         {errors.parser_id && (
//           <span className="text-red-500 text-sm">{errors.parser_id}</span>
//         )}
//       </div>
//       <div className="flex justify-end">
//         <button
//           type="submit"
//           className="px-4 py-2 bg-blue-500 text-white rounded-md mr-2"
//         >
//           Generate SQL
//         </button>
//       </div>
//     </form>
//   );
// };

// const SqlQueryDisplay = ({
//   generatedQuery,
//   handleDownload,
//   handleEditDetails,
//   closeModal,
// }) => {
//   return (
//     <>
//       <textarea
//         className="w-full h-40 p-2 border border-gray-300 rounded-md mb-4"
//         readOnly
//         value={generatedQuery}
//       />
//       <div className="flex justify-end">
//         <button
//           onClick={handleDownload}
//           className="px-4 py-2 bg-blue-500 text-white rounded-md mr-2"
//         >
//           Download SQL Script
//         </button>
//         <button
//           onClick={handleEditDetails}
//           className="px-4 py-2 bg-gray-700 text-white rounded-md mr-2"
//         >
//           Edit Details
//         </button>
//         <button
//           onClick={closeModal}
//           className="px-4 py-2 bg-gray-700 text-white rounded-md"
//         >
//           Close
//         </button>
//       </div>
//     </>
//   );
// };

import React, { useEffect, useState } from "react";

const ParentTableSqlGenerator = ({ isOpen, closeModal, item }) => {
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

  const validateColumn = (column) => {
    const sanitizedColumn = column
      .replace(/\s+/g, "")
      .replace(/[^a-zA-Z0-9_]/g, "");
    return /^[a-zA-Z_][a-zA-Z0-9_]{0,63}$/.test(sanitizedColumn);
  };

  const escapeQuotes = (str) => {
    return str
      .replace(/\\/g, "\\\\")
      .replace(/'/g, "\\'")
      .replace(/"/g, '\\"')
      .replace(/\0/g, "\\0");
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

    const invalidCols = [];

    item.forEach((queryItem) => {
      if (!validateColumn(queryItem.column)) {
        invalidCols.push(queryItem.column);
      }
      if (queryItem.isTablePrompt && queryItem.children) {
        queryItem.children.forEach((child) => {
          if (!validateColumn(child.column)) {
            invalidCols.push(child.column);
          }
        });
      }
    });

    if (invalidCols.length > 0) {
      setInvalidColumns(invalidCols);
      return;
    }

    let sqlQueries = [];

    const generateQueryForItem = (queryItem) => {
      const sanitizedPrompt = escapeQuotes(queryItem.prompt);
      const sanitizedColumn = escapeQuotes(queryItem.column)
        .replace(/\s+/g, "")
        .replace(/[^a-zA-Z0-9_]/g, "")
        .toLowerCase();

      const columnType = queryItem.isTablePrompt ? "table" : "common";

      if (queryItem.isTablePrompt && queryItem.children) {
        const childPrompts = queryItem.children
          .map((child) => escapeQuotes(child.prompt))
          .join(" | ");
        const childColumns = queryItem.children
          .map((child) =>
            escapeQuotes(child.column)
              .replace(/\s+/g, "")
              .replace(/[^a-zA-Z0-9_]/g, "")
              .toLowerCase()
          )
          .join(", ");

        const tableQuery = `INSERT INTO llm_parser_prompt (id, prompt, db_column, column_type, parser_id, date_created, date_updated)
          VALUES (null, '${sanitizedPrompt} | ${childPrompts}', '${sanitizedColumn}, ${childColumns}', '${columnType}', '${escapeQuotes(
          formData.parser_id
        )}', now(), now());`;
        sqlQueries.push(tableQuery);
      } else {
        const query = `INSERT INTO llm_parser_prompt (id, prompt, db_column, column_type, parser_id, date_created, date_updated)
          VALUES (null, '${sanitizedPrompt}', '${sanitizedColumn}', '${columnType}', '${escapeQuotes(
          formData.parser_id
        )}', now(), now());`;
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
    link.href = downloadUrl;
    link.download = "parser_config.sql";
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
