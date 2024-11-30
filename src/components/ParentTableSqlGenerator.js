import React, { useState } from "react";
// import SqlForm from "./SqlForm";
// import SqlQueryDisplay from "./SqlQueryDisplay";

const PromptSqlGenerator = ({ isOpen, closeModal, item }) => {
  const [formData, setFormData] = useState({ parser_id: "" });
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
          delete updatedErrors[name];
          return updatedErrors;
        });
      }
      return updatedFormData;
    });
  };

  const escapeSingleQuotes = (str) => {
    return str
      .toLowerCase() // Convert to lowercase
      .replace(/\s+/g, "") // Remove all spaces
      .replace(/[^a-z0-9]/g, "") // Remove any character that is not a lowercase letter or number
      .replace(/'/g, "''"); // Escape single quotes
  };

  const generateSqlQuery = (e) => {
    e.preventDefault();

    if (!item || !Array.isArray(item)) {
      setGeneratedQuery("No valid data available.");
      return;
    }

    let sqlQueries = [];

    // Function to generate SQL query for each prompt, including children if necessary
    const generateQueryForItem = (queryItem) => {
      // Escape single quotes in prompt and column
      const sanitizedPrompt = queryItem.prompt;
      const sanitizedColumn = escapeSingleQuotes(queryItem.column);

      // Determine the column type based on whether it's a table prompt
      const columnType = queryItem.isTablePrompt ? "table" : "common";

      // Start SQL query for the current prompt
      let query = `INSERT INTO llm_parser_prompt (id, prompt, db_column, column_type, parser_id, date_created, date_updated) 
      VALUES (null, '${sanitizedPrompt}', '${sanitizedColumn}', '${columnType}', '${formData.parser_id}', now(), now())`;

      // If it's a table prompt with children, add those to the same query
      if (
        queryItem.isTablePrompt &&
        queryItem.children &&
        queryItem.children.length > 0
      ) {
        queryItem.children.forEach((child) => {
          const sanitizedChildPrompt = escapeSingleQuotes(child.prompt);
          const sanitizedChildColumn = escapeSingleQuotes(child.column);

          // Set the columnType for children as "table" since they're part of the table prompt
          const childColumnType = "table"; // Children also have columnType as "table"

          // Add each child inside the same query with column_type 'table'
          query += `, (null, '${sanitizedChildPrompt}', '${sanitizedChildColumn}', '${childColumnType}', '${formData.parser_id}', now(), now())`;
        });
      }

      // Push the query for the current prompt and its children (if any)
      sqlQueries.push(query);
    };

    // Process each prompt object in the array and generate a separate query
    item.forEach((queryItem) => {
      generateQueryForItem(queryItem);
    });

    // Join all queries with a newline separator to display them together
    const combinedSqlQueries = sqlQueries.join(";\n") + ";"; // Ensuring each query ends with a semicolon

    // Set the generated SQL queries
    setGeneratedQuery(combinedSqlQueries);
    setShowForm(false); // Switch to displaying the generated SQL queries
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
    setShowForm(true); // Go back to the form view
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
      </div>
    </div>
  );
};

export default PromptSqlGenerator;

const SqlForm = ({ formData, errors, handleInputChange, generateSqlQuery }) => {
  return (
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
};

const SqlQueryDisplay = ({
  generatedQuery,
  handleDownload,
  handleEditDetails,
  closeModal,
}) => {
  return (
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
};
