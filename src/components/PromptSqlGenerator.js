// import React, { useState } from "react";

// const PromptSqlGenerator = ({ isOpen, closeModal, item }) => {
//   debugger;
//   console.log("data in generate sql", item);
//   // console.log("columnType", columnType);
//   const [formData, setFormData] = useState({
//     parser_id: "",
//   });

//   const [generatedQuery, setGeneratedQuery] = useState("");
//   const [errors, setErrors] = useState({}); // To hold error messages for validation
//   const [showForm, setShowForm] = useState(true); // Toggle between form and generated query

//   const handleInputChange = (e) => {
//     const { name, value } = e.target;
//     setFormData((prev) => {
//       const updatedFormData = { ...prev, [name]: value };
//       // If the field has value, remove the error for that field
//       if (value) {
//         setErrors((prevErrors) => {
//           const updatedErrors = { ...prevErrors };
//           delete updatedErrors[name]; // Remove the error for this field
//           return updatedErrors;
//         });
//       }
//       return updatedFormData;
//     });
//   };
//   // eslint-disable-next-line no-unused-vars
//   const validateForm = () => {
//     const newErrors = {};
//     // Check if the parser_id field is empty
//     if (!formData.parser_id) {
//       newErrors.parser_id = "Parser ID is required";
//     }
//     setErrors(newErrors);
//     return Object.keys(newErrors).length === 0;
//   };

//   const validateAlias = (alias) => {
//     const regex = /^[a-zA-Z0-9_]+$/;
//     return regex.test(alias);
//   };

//   // Helper function to clean column name (db_column)
//   const cleanColumnName = (columnName) => {
//     return columnName
//       .toLowerCase() // Convert to lowercase
//       .replace(/[^a-z0-9_]+/g, ""); // Remove any special characters or spaces
//   };

//   // Function to validate all aliases in the query
//   const validateDbColumns = (queries) => {
//     let isValid = true;
//     let errors = [];

//     queries.forEach((queryItem) => {
//       if (queryItem.Text && queryItem.Alias) {
//         // Validate alias for standard query
//         if (!validateAlias(queryItem.Alias)) {
//           isValid = false;
//           errors.push(`Invalid alias: ${queryItem.Alias}`);
//         }
//       } else if (queryItem.Table) {
//         // Validate main table alias
//         const tableQuery = queryItem.Table.query;
//         if (!validateAlias(tableQuery.Alias)) {
//           isValid = false;
//           errors.push(`Invalid alias: ${tableQuery.Alias}`);
//         }

//         // Validate sub-query aliases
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

//   // The main function to generate SQL query
//   const generateSqlQuery = (item, e) => {
//     e.preventDefault(); // Prevent form submission

//     // If validation fails, show errors
//     const { isValid, errors } = validateDbColumns(item.query);
//     if (!isValid) {
//       alert(errors.join("\n")); // Display errors if validation fails
//       return;
//     }

//     let sqlQueries = [];

//     // Iterate over the query object
//     item.query.forEach((queryItem) => {
//       // Determine columnType based on query type
//       const finalColumnType = queryItem.Table ? "Table" : "Common"; // Automatically set columnType

//       if (queryItem.Text && queryItem.Alias) {
//         // Standard query: Text and Alias
//         const prompt = queryItem.Text;
//         const dbColumn = cleanColumnName(queryItem.Alias); // Clean db_column for MySQL compatibility
//         const query = `
//           INSERT INTO llm_parser_prompt (id, prompt, db_column, column_type, parser_id, date_created, date_updated)
//           VALUES (null, '${prompt}', '${dbColumn}', '${finalColumnType}', '${formData.parser_id}', now(), now());
//         `;
//         sqlQueries.push(query);
//       } else if (queryItem.Table) {
//         // Table query: Handle query and its nested queries
//         const tableQuery = queryItem.Table.query;
//         const tablePrompt = tableQuery.Text;
//         const tableAlias = cleanColumnName(tableQuery.Alias); // Clean main alias

//         // Concatenate the queries within the table
//         const tableQueries = queryItem.Table.queries
//           .map((subQuery) => subQuery.Text)
//           .join(" | ");
//         const tableAliases = queryItem.Table.queries
//           .map((subQuery) => cleanColumnName(subQuery.Alias))
//           .join(", "); // Clean sub-query aliases

//         const tablePromptFinal = `${tablePrompt} | ${tableQueries}`;
//         const tableDbColumnsFinal = `${tableAlias}, ${tableAliases}`;
//         const query = `
//           INSERT INTO llm_parser_prompt (id, prompt, db_column, column_type, parser_id, date_created, date_updated)
//           VALUES (null, '${tablePromptFinal}', '${tableDbColumnsFinal}', '${finalColumnType}', '${formData.parser_id}', now(), now());
//         `;
//         sqlQueries.push(query);
//       }
//     });

//     // Set the generated queries to the state
//     setGeneratedQuery(sqlQueries.join("\n")); // Join all queries by newline
//     setShowForm(false); // Switch to the SQL query view
//   };

//   const handleDownload = () => {
//     const blob = new Blob([generatedQuery], { type: "text/sql" });
//     const downloadUrl = URL.createObjectURL(blob);
//     const link = document.createElement("a");
//     link.href = downloadUrl;
//     link.download = "parser_config.sql"; // File name for the download
//     document.body.appendChild(link);
//     link.click();
//     document.body.removeChild(link);
//   };

//   // Return null if the modal isn't open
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
//           {generatedQuery ? "Generated SQL Query" : "Enter Parser ID"}
//         </h3>

//         {/* Form Section */}
//         {showForm ? (
//           <form>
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
//                 <span className="text-red-500 text-sm">{errors.parser_id}</span>
//               )}
//             </div>
//             <div className="flex justify-end">
//               <button
//                 onClick={() => generateSqlQuery(item)}
//                 className="px-4 py-2 bg-blue-500 text-white rounded-md mr-2"
//               >
//                 Generate SQL
//               </button>
//             </div>
//           </form>
//         ) : (
//           // Generated SQL and Download Section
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
//                 onClick={() => setShowForm(true)} // Go back to the form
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

import React, { useState } from "react";

const PromptSqlGenerator = ({ isOpen, closeModal, item }) => {
  console.log("data in generate sql", item);

  const [formData, setFormData] = useState({
    parser_id: "",
  });

  const [generatedQuery, setGeneratedQuery] = useState("");
  const [errors, setErrors] = useState({});
  const [showForm, setShowForm] = useState(true);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const updatedFormData = { ...prev, [name]: value };
      // If the field has value, remove the error for that field
      if (value) {
        setErrors((prevErrors) => {
          const updatedErrors = { ...prevErrors };
          delete updatedErrors[name]; // Remove the error for this field
          return updatedErrors;
        });
      }
      return updatedFormData;
    });
  };

  const validateForm = () => {
    const newErrors = {};
    // Check if the parser_id field is empty
    if (!formData.parser_id) {
      newErrors.parser_id = "Parser ID is required";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateAlias = (alias) => {
    // eslint-disable-next-line no-useless-escape
    const regex = /^[a-zA-Z0-9_\s\/\-]+$/; // Allows letters, numbers, underscores, spaces, slashes, and hyphens
    return regex.test(alias);
  };

  const cleanColumnName = (columnName) => {
    return columnName.toLowerCase().replace(/[^a-z0-9_]+/g, "");
  };

  const validateDbColumns = (queries) => {
    let isValid = true;
    let errors = [];

    queries.forEach((queryItem) => {
      if (queryItem.Text && queryItem.Alias) {
        if (!validateAlias(queryItem.Alias)) {
          isValid = false;
          errors.push(`Invalid alias: ${queryItem.Alias}`);
        }
      } else if (queryItem.Table) {
        const tableQuery = queryItem.Table.query;
        if (!validateAlias(tableQuery.Alias)) {
          isValid = false;
          errors.push(`Invalid alias: ${tableQuery.Alias}`);
        }

        queryItem.Table.queries.forEach((subQuery) => {
          if (!validateAlias(subQuery.Alias)) {
            isValid = false;
            errors.push(`Invalid alias: ${subQuery.Alias}`);
          }
        });
      }
    });

    return { isValid, errors };
  };

  const generateSqlQuery = (item, e) => {
    e.preventDefault(); // Prevent form submission

    if (!validateForm()) {
      return; // Don't proceed if form is invalid
    }

    const { isValid, errors } = validateDbColumns(item.query);
    if (!isValid) {
      alert(errors.join("\n"));
      return;
    }

    let sqlQueries = [];

    item.query.forEach((queryItem) => {
      const finalColumnType = queryItem.Table ? "Table" : "Common";

      if (queryItem.Text && queryItem.Alias) {
        // Escape double quotes inside the prompt text
        const prompt = queryItem.Text.replace(/"/g, '\\"');
        const dbColumn = cleanColumnName(queryItem.Alias).toLowerCase(); // Ensure db column is in lowercase
        const query = `
          INSERT INTO llm_parser_prompt (id, prompt, db_column, column_type, parser_id, date_created, date_updated) 
          VALUES (null, "${prompt}", "${dbColumn}", "${finalColumnType.toLowerCase()}", "${
          formData.parser_id
        }", now(), now());
        `;
        sqlQueries.push(query);
      } else if (queryItem.Table) {
        const tableQuery = queryItem.Table.query;
        // Escape double quotes inside the table prompt
        const tablePrompt = tableQuery.Text.replace(/"/g, '\\"');
        const tableAlias = cleanColumnName(tableQuery.Alias).toLowerCase();

        const tableQueries = queryItem.Table.queries
          .map((subQuery) => subQuery.Text.replace(/"/g, '\\"')) // Ensure proper quote replacement for subqueries
          .join(" | ");
        const tableAliases = queryItem.Table.queries
          .map((subQuery) => cleanColumnName(subQuery.Alias).toLowerCase()) // Convert aliases to lowercase
          .join(", ");

        const tablePromptFinal = `${tablePrompt} | ${tableQueries}`;
        const tableDbColumnsFinal = `${tableAlias}, ${tableAliases}`;
        const query = `
          INSERT INTO llm_parser_prompt (id, prompt, db_column, column_type, parser_id, date_created, date_updated) 
          VALUES (null, "${tablePromptFinal}", "${tableDbColumnsFinal}", "${finalColumnType.toLowerCase()}", "${
          formData.parser_id
        }", now(), now());
        `;
        sqlQueries.push(query);
      }
    });

    setGeneratedQuery(sqlQueries.join("\n"));
    setShowForm(false); // Switch to the SQL query view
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
    closeModal(); // Close the modal after download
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
    </div>
  );
};

export default PromptSqlGenerator;
