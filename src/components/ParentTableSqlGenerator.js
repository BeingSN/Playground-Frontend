import React, { useEffect, useState } from "react";
// import SqlForm from "./SqlForm";
// import SqlQueryDisplay from "./SqlQueryDisplay";

const ParentTableSqlGenerator = ({ isOpen, closeModal, item }) => {
  const [formData, setFormData] = useState({ parser_id: "" });
  const [generatedQuery, setGeneratedQuery] = useState("");
  const [errors, setErrors] = useState({});
  const [showForm, setShowForm] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setShowForm(true); // Reset to show the form whenever the modal opens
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

  const generateSqlQuery = (e) => {
    e.preventDefault();

    if (!item || !Array.isArray(item)) {
      setGeneratedQuery("No valid data available.");
      return;
    }

    let sqlQueries = [];
    const generateQueryForItem = (queryItem) => {
      const sanitizedPrompt = queryItem.prompt.replace(/"/g, '\\"');
      const sanitizedColumn = queryItem.column
        .replace(/\s+/g, "")
        .toLowerCase();
      const columnType = queryItem.isTablePrompt ? "table" : "common";

      let query = `INSERT INTO llm_parser_prompt (id, prompt, db_column, column_type, parser_id, date_created, date_updated)
      VALUES (null, "${sanitizedPrompt}", "${sanitizedColumn}", "${columnType}", "${formData.parser_id}", now(), now())`;

      if (
        queryItem.isTablePrompt &&
        queryItem.children &&
        queryItem.children.length > 0
      ) {
        queryItem.children.forEach((child) => {
          const sanitizedChildPrompt = child.prompt.replace(/"/g, '\\"');
          const sanitizedChildColumn = child.column
            .replace(/\s+/g, "")
            .toLowerCase();

          query += `, (null, "${sanitizedChildPrompt}", "${sanitizedChildColumn}", "table", "${formData.parser_id}", now(), now())`;
        });
      }

      sqlQueries.push(query);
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

export default ParentTableSqlGenerator;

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
