// import React, { useState } from "react";

// const PromptSqlGenerator = ({ isOpen, closeModal, item }) => {
//   console.log("data in generate sql", item);

//   const [formData, setFormData] = useState({
//     parser_id: "",
//   });

//   const [generatedQuery, setGeneratedQuery] = useState("");
//   const [errors, setErrors] = useState({});
//   const [showForm, setShowForm] = useState(true);

//   // Handle input change and error removal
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

//   // Validate parser_id form field
//   const validateForm = () => {
//     const newErrors = {};
//     if (!formData.parser_id) {
//       newErrors.parser_id = "Parser ID is required";
//     }
//     setErrors(newErrors);
//     return Object.keys(newErrors).length === 0;
//   };

//   // Validate the alias using regex
//   const validateAlias = (alias) => {
//     const regex = /^[a-zA-Z0-9_\s\/\-]+$/; // Allows letters, numbers, underscores, spaces, slashes, and hyphens
//     return regex.test(alias);
//   };

//   // Helper function to clean column name (db_column)
//   const cleanColumnName = (columnName) => {
//     // Ensure db column is in lowercase and only contains valid characters
//     return columnName
//       .toLowerCase()
//       .replace(/[^a-z0-9_]+/g, "")
//       .replace(/^[0-9]+/, ""); // Prevents starting with a number
//   };

//   // Escape single and double quotes inside the prompt string
//   const escapeQuotes = (text) => {
//     return text.replace(/(["'])/g, "\\$1"); // Escape single or double quotes
//   };

//   // Function to validate aliases in queries
//   const validateDbColumns = (queries) => {
//     let isValid = true;
//     let errors = [];

//     queries.forEach((queryItem) => {
//       if (queryItem.Text && queryItem.Alias) {
//         if (!validateAlias(queryItem.Alias)) {
//           isValid = false;
//           errors.push(`Invalid alias: ${queryItem.Alias}`);
//         }
//       } else if (queryItem.Table) {
//         const tableQuery = queryItem.Table.query;
//         if (!validateAlias(tableQuery.Alias)) {
//           isValid = false;
//           errors.push(`Invalid alias: ${tableQuery.Alias}`);
//         }

//         queryItem.Table.queries.forEach((subQuery) => {
//           if (!validateAlias(subQuery.Alias)) {
//             isValid = false;
//             errors.push(`Invalid alias: ${subQuery.Alias}`);
//           }
//         });
//       }
//     });

//     return { isValid, errors };
//   };

//   // Main function to generate SQL query
//   const generateSqlQuery = (item, e) => {
//     e.preventDefault(); // Prevent form submission

//     // Ensure form is valid
//     if (!validateForm()) {
//       return;
//     }

//     const { isValid, errors } = validateDbColumns(item.query);
//     if (!isValid) {
//       alert(errors.join("\n"));
//       return;
//     }

//     let sqlQueries = [];
//     item.query.forEach((queryItem) => {
//       const finalColumnType = queryItem.Table ? "Table" : "Common";

//       if (queryItem.Text && queryItem.Alias) {
//         // Escape single and double quotes inside the prompt text
//         const prompt = escapeQuotes(queryItem.Text);
//         const dbColumn = cleanColumnName(queryItem.Alias); // Clean the db column name
//         const query = `
//           INSERT INTO llm_parser_prompt (id, prompt, db_column, column_type, parser_id, date_created, date_updated)
//           VALUES (null, "${prompt}", "${dbColumn}", "${finalColumnType.toLowerCase()}", "${
//           formData.parser_id
//         }", now(), now());
//         `;
//         sqlQueries.push(query);
//       } else if (queryItem.Table) {
//         const tableQuery = queryItem.Table.query;
//         const tablePrompt = escapeQuotes(tableQuery.Text); // Escape quotes in table prompt
//         const tableAlias = cleanColumnName(tableQuery.Alias);

//         const tableQueries = queryItem.Table.queries
//           .map((subQuery) => escapeQuotes(subQuery.Text)) // Escape quotes for subqueries
//           .join(" | ");
//         const tableAliases = queryItem.Table.queries
//           .map((subQuery) => cleanColumnName(subQuery.Alias)) // Clean aliases for subqueries
//           .join(", ");

//         const tablePromptFinal = `${tablePrompt} | ${tableQueries}`;
//         const tableDbColumnsFinal = `${tableAlias}, ${tableAliases}`;
//         const query = `
//           INSERT INTO llm_parser_prompt (id, prompt, db_column, column_type, parser_id, date_created, date_updated)
//           VALUES (null, "${tablePromptFinal}", "${tableDbColumnsFinal}", "${finalColumnType.toLowerCase()}", "${
//           formData.parser_id
//         }", now(), now());
//         `;
//         sqlQueries.push(query);
//       }
//     });

//     setGeneratedQuery(sqlQueries.join("\n"));
//     setShowForm(false); // Switch to the SQL query view
//   };

//   // Handle downloading the generated SQL
//   const handleDownload = () => {
//     const blob = new Blob([generatedQuery], { type: "text/sql" });
//     const downloadUrl = URL.createObjectURL(blob);
//     const link = document.createElement("a");
//     link.href = downloadUrl;
//     link.download = "parser_config.sql";
//     document.body.appendChild(link);
//     link.click();
//     document.body.removeChild(link);
//     closeModal(); // Close the modal after download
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
//         role="dialog"
//         aria-labelledby="sql-generator-modal"
//       >
//         <h3 id="sql-generator-modal" className="text-xl font-bold mb-4">
//           {generatedQuery ? "Generated SQL Query" : "Enter Parser ID"}
//         </h3>

//         {showForm ? (
//           <form onSubmit={(e) => generateSqlQuery(item, e)}>
//             <div className="mb-4">
//               <label
//                 htmlFor="parser_id"
//                 className="block text-gray-700 font-semibold mb-2"
//               >
//                 Parser ID
//               </label>
//               <input
//                 id="parser_id"
//                 type="text"
//                 name="parser_id"
//                 value={formData.parser_id}
//                 onChange={handleInputChange}
//                 className={`w-full p-2 border ${
//                   errors.parser_id ? "border-red-500" : "border-gray-300"
//                 } rounded-md`}
//               />
//               {errors.parser_id && (
//                 <span className="text-red-500 text-sm mt-1">
//                   {errors.parser_id}
//                 </span>
//               )}
//             </div>
//             <div className="flex justify-end">
//               <button
//                 type="submit"
//                 className="px-4 py-2 bg-blue-500 text-white rounded-md mr-2"
//               >
//                 Generate SQL
//               </button>
//             </div>
//           </form>
//         ) : (
//           <>
//             <textarea
//               className="w-full h-40 p-2 border border-gray-300 rounded-md mb-4"
//               readOnly
//               value={generatedQuery}
//             />
//             <div className="flex justify-end">
//               <button
//                 onClick={handleDownload}
//                 className="px-4 py-2 bg-blue-500 text-white rounded-md mr-2"
//               >
//                 Download SQL Script
//               </button>
//               <button
//                 onClick={() => setShowForm(true)}
//                 className="px-4 py-2 bg-gray-700 text-white rounded-md mr-2"
//               >
//                 Edit Details
//               </button>
//               <button
//                 onClick={closeModal}
//                 className="px-4 py-2 bg-gray-700 text-white rounded-md"
//               >
//                 Close
//               </button>
//             </div>
//           </>
//         )}
//       </div>
//     </div>
//   );
// };

// export default PromptSqlGenerator;
import React, { useState, useEffect } from "react";

// Popup modal for invalid column name
const InvalidColumnNameModal = ({
  isOpen,
  onClose,
  columnName,
  onFixColumn,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-gray-500 bg-opacity-75 flex justify-center items-center z-50"
      onClick={onClose}
    >
      <div
        className="bg-white p-6 rounded-lg shadow-lg w-2/3"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-labelledby="invalid-column-modal"
      >
        <h3 id="invalid-column-modal" className="text-xl font-bold mb-4">
          Invalid Column Name
        </h3>
        <p className="mb-4">
          The column name "{columnName}" is not a valid MySQL column name. It
          must:
          <ul>
            <li>Start with a letter or an underscore.</li>
            <li>Contain only letters, numbers, or underscores.</li>
            <li>
              Not start with a number or contain spaces or special characters.
            </li>
          </ul>
        </p>
        <div className="flex justify-end">
          <button
            onClick={onFixColumn}
            className="px-4 py-2 bg-blue-500 text-white rounded-md mr-2"
          >
            Fix Column Name
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-700 text-white rounded-md"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

const PromptSqlGenerator = ({ isOpen, closeModal, item }) => {
  const [formData, setFormData] = useState({
    parser_id: "",
  });

  const [generatedQuery, setGeneratedQuery] = useState("");
  const [errors, setErrors] = useState({});
  const [showForm, setShowForm] = useState(true);
  const [invalidColumnModalOpen, setInvalidColumnModalOpen] = useState(false);
  const [invalidColumnName, setInvalidColumnName] = useState("");

  useEffect(() => {
    if (isOpen) {
      setFormData({ parser_id: "" });
      setErrors({});
      setGeneratedQuery("");
      setShowForm(true);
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

  const validateForm = () => {
    const newErrors = {};
    if (!formData.parser_id) {
      newErrors.parser_id = "Parser ID is required";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Ensure db_column is a valid MySQL column name
  const isValidColumnName = (columnName) => {
    // Regular expression to check MySQL column name validity
    const columnRegex = /^[a-zA-Z_][a-zA-Z0-9_]*$/;
    return columnRegex.test(columnName);
  };

  const cleanColumnName = (columnName) => {
    return columnName
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, "")
      .replace(/^[0-9]+/, "");
  };

  // Escape quotes in the prompt
  const escapeQuotes = (text) => {
    return text.replace(/(["'])/g, "\\$1");
  };

  const generateSqlQuery = (item, e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    let sqlQueries = [];
    let hasInvalidColumn = false;

    item.forEach((queryItem) => {
      const finalColumnType = queryItem.isTablePrompt ? "Table" : "Common";

      if (queryItem.prompt && queryItem.column) {
        const dbColumn = queryItem.column;
        if (!isValidColumnName(dbColumn)) {
          hasInvalidColumn = true;
          setInvalidColumnName(dbColumn); // Store the invalid column name for display
          setInvalidColumnModalOpen(true); // Open the invalid column modal
          return;
        }

        const prompt = escapeQuotes(queryItem.prompt); // Escape quotes in the prompt
        const cleanedColumn = cleanColumnName(dbColumn); // Clean column name to be valid MySQL column
        const query = `
          INSERT INTO llm_parser_prompt (id, prompt, db_column, column_type, parser_id, date_created, date_updated) 
          VALUES (null, "${prompt}", "${cleanedColumn}", "${finalColumnType.toLowerCase()}", "${
          formData.parser_id
        }", now(), now());
        `;
        sqlQueries.push(query);
      }
    });

    if (!hasInvalidColumn) {
      setGeneratedQuery(sqlQueries.join("\n"));
      setShowForm(false);
    }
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
    closeModal();
  };

  const closeInvalidColumnModal = () => {
    setInvalidColumnModalOpen(false);
    setInvalidColumnName("");
  };

  const fixColumnName = () => {
    setInvalidColumnModalOpen(false);
    // Logic to fix the column name (e.g., user manually fixes it or the system auto-corrects)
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
        role="dialog"
        aria-labelledby="sql-generator-modal"
      >
        <h3 id="sql-generator-modal" className="text-xl font-bold mb-4">
          {generatedQuery ? "Generated SQL Query" : "Enter Parser ID"}
        </h3>

        {showForm ? (
          <form onSubmit={(e) => generateSqlQuery(item, e)}>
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
                <span className="text-red-500 text-sm mt-1">
                  {errors.parser_id}
                </span>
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
        ) : (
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
                onClick={() => setShowForm(true)}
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
        )}
      </div>

      <InvalidColumnNameModal
        isOpen={invalidColumnModalOpen}
        onClose={closeInvalidColumnModal}
        columnName={invalidColumnName}
        onFixColumn={fixColumnName}
      />
    </div>
  );
};

export default PromptSqlGenerator;
