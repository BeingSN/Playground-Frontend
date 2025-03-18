import { useState, useEffect } from "react";
import axios from "axios";

const ParsersTableInfo = () => {
  const [data, setData] = useState({
    parser_config: [],
    llm_parser_prompt: [],
    llm_template_list: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("parser_config");

  const API_BASE_URL = process.env.REACT_APP_API_PARSER_AUTOMATION_ENDPOINT;
  const API_URL = `${API_BASE_URL}/get-all-tables-info`;

  useEffect(() => {
    const fetchData = async () => {
      try {
        console.log("Fetching data from:", API_URL);
        const response = await axios.get(API_URL);
        console.log("Response received:", response.data);

        // The actual data is nested in the "data" property of the response
        if (response.data && response.data.data) {
          setData({
            parser_config: response.data.data.parser_config || [],
            llm_parser_prompt: response.data.data.llm_parser_prompt || [],
            llm_template_list: response.data.data.llm_template_list || [],
          });
        } else {
          console.error("Invalid response structure:", response.data);
          setError("Invalid response structure from API");
        }
      } catch (err) {
        console.error("Error fetching data:", err);
        setError(err.message || "An error occurred while fetching data");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty dependency array with ESLint warning suppressed

  if (loading) return <p className="text-center text-gray-600">Loading...</p>;
  if (error) return <p className="text-center text-red-500">Error: {error}</p>;

  // Helper function to render parser_config table
  const renderParserConfigTable = () => (
    <div className="overflow-x-auto w-full">
      <h2 className="text-xl font-bold mb-4">Parser Configurations</h2>
      {data.parser_config.length > 0 ? (
        <div className="overflow-x-auto max-h-96 border rounded-lg shadow-md">
          <table className="table-fixed bg-white border border-gray-300 w-full">
            <thead className="sticky top-0 bg-gray-100 text-sm">
              <tr>
                <th className="py-2 px-4 border">ID</th>
                <th className="py-2 px-4 border">Name</th>
                <th className="py-2 px-4 border">Organization ID</th>
                <th className="py-2 px-4 border">Status</th>
                <th className="py-2 px-4 border">Date Created</th>
                <th className="py-2 px-4 border">Date Updated</th>
                <th className="py-2 px-4 border w-64">Config</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {data.parser_config.map((config) => {
                let parsedConfig;

                console.log("Raw config:", config.config);

                try {
                  parsedConfig =
                    typeof config.config === "string"
                      ? JSON.parse(config.config)
                      : config.config;
                } catch (error) {
                  console.error("Error parsing JSON:", error);
                  parsedConfig = { error: "Invalid JSON" };
                }

                return (
                  <tr key={config.id} className="hover:bg-gray-50">
                    <td className="py-2 px-4 border text-center">
                      {config.id}
                    </td>
                    <td className="py-2 px-4 border">{config.name}</td>
                    <td className="py-2 px-4 border">{config.org_id}</td>
                    <td className="py-2 px-4 border">{config.status}</td>
                    <td className="py-2 px-4 border">
                      {config.date_created
                        ? new Date(config.date_created).toLocaleDateString()
                        : "N/A"}
                    </td>
                    <td className="py-2 px-4 border">
                      {config.date_updated
                        ? new Date(config.date_updated).toLocaleDateString()
                        : "N/A"}
                    </td>
                    <td className="py-2 px-4 border w-64 max-w-xs">
                      <div className="text-xs bg-gray-50 p-2 rounded">
                        {parsedConfig && typeof parsedConfig === "object"
                          ? Object.entries(parsedConfig).map(([key, value]) => (
                              <div
                                key={key}
                                className="flex justify-between border-b py-1"
                              >
                                <span className="font-semibold">{key}:</span>
                                <span className="ml-2 break-all">
                                  {String(value)}
                                </span>
                              </div>
                            ))
                          : "Invalid JSON"}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-gray-500">No parser configurations available.</p>
      )}
    </div>
  );

  // Helper function to render llm_parser_prompt table
  const renderLlmParserPromptTable = () => (
    <div className="overflow-x-auto w-full">
      <h2 className="text-xl font-bold mb-4">LLM Parser Prompts</h2>
      {data.llm_parser_prompt.length > 0 ? (
        <div className="overflow-x-auto max-h-96">
          <table
            className="table-fixed bg-white border border-gray-300"
            style={{ minWidth: "100%" }}
          >
            <thead className="sticky top-0 bg-gray-100">
              <tr>
                <th className="py-2 px-4 border">ID</th>
                <th className="py-2 px-4 border w-64">Prompt</th>
                <th className="py-2 px-4 border">DB Column</th>
                <th className="py-2 px-4 border">Column Type</th>
                <th className="py-2 px-4 border">Parser ID</th>
                <th className="py-2 px-4 border">Date Created</th>
                <th className="py-2 px-4 border">Date Updated</th>
                {/* Dynamic Columns */}
                {Object.keys(data.llm_parser_prompt[0])
                  .filter(
                    (key) =>
                      ![
                        "id",
                        "prompt",
                        "db_column",
                        "column_type",
                        "parser_id",
                        "date_created",
                        "date_updated",
                      ].includes(key)
                  )
                  .map((key) => (
                    <th key={key} className="py-2 px-4 border">
                      {key
                        .replace(/_/g, " ")
                        .replace(/\b\w/g, (l) => l.toUpperCase())}
                    </th>
                  ))}
              </tr>
            </thead>
            <tbody className="overflow-y-auto">
              {data.llm_parser_prompt.map((prompt) => (
                <tr key={prompt.id} className="hover:bg-gray-50">
                  <td className="py-2 px-4 border">{prompt.id}</td>
                  <td className="py-2 px-4 border w-64 break-words">
                    <pre className="whitespace-pre-wrap text-xs">
                      {prompt.prompt}
                    </pre>
                  </td>
                  <td className="py-2 px-4 border">{prompt.db_column}</td>
                  <td className="py-2 px-4 border">{prompt.column_type}</td>
                  <td className="py-2 px-4 border">{prompt.parser_id}</td>
                  <td className="py-2 px-4 border">
                    {prompt.date_created
                      ? new Date(prompt.date_created).toLocaleDateString()
                      : "N/A"}
                  </td>
                  <td className="py-2 px-4 border">
                    {prompt.date_updated
                      ? new Date(prompt.date_updated).toLocaleDateString()
                      : "N/A"}
                  </td>
                  {/* Dynamic Columns */}
                  {Object.keys(prompt)
                    .filter(
                      (key) =>
                        ![
                          "id",
                          "prompt",
                          "db_column",
                          "column_type",
                          "parser_id",
                          "date_created",
                          "date_updated",
                        ].includes(key)
                    )
                    .map((key) => (
                      <td
                        key={key}
                        className="py-2 px-4 border break-words max-w-xs overflow-hidden"
                      >
                        {typeof prompt[key] === "object"
                          ? JSON.stringify(prompt[key])
                          : String(prompt[key] || "N/A")}
                      </td>
                    ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-gray-500">No LLM parser prompts available.</p>
      )}
    </div>
  );

  // Helper function to render llm_template_list table
  const renderLlmTemplateListTable = () => (
    <div className="overflow-x-auto w-full">
      <h2 className="text-xl font-bold mb-4">LLM Templates</h2>
      {data.llm_template_list.length > 0 ? (
        <div className="overflow-x-auto max-h-96">
          <table
            className="table-fixed bg-white border border-gray-300"
            style={{ minWidth: "100%" }}
          >
            <thead className="sticky top-0 bg-gray-100">
              <tr>
                <th className="py-2 px-4 border">ID</th>
                <th className="py-2 px-4 border w-64">Template Name</th>
                <th className="py-2 px-4 border">Matching Text</th>
                <th className="py-2 px-4 border w-96">Template Prompt</th>
                <th className="py-2 px-4 border">Parser ID</th>
                <th className="py-2 px-4 border">Date Created</th>
                <th className="py-2 px-4 border">Date Updated</th>
                {/* Dynamic Columns */}
                {Object.keys(data.llm_template_list[0])
                  .filter(
                    (key) =>
                      ![
                        "id",
                        "template_name",
                        "template_matching_text",
                        "template_prompt",
                        "parser_id",
                        "date_created",
                        "date_updated",
                      ].includes(key)
                  )
                  .map((key) => (
                    <th key={key} className="py-2 px-4 border">
                      {key
                        .replace(/_/g, " ")
                        .replace(/\b\w/g, (l) => l.toUpperCase())}
                    </th>
                  ))}
              </tr>
            </thead>
            <tbody className="overflow-y-auto">
              {data.llm_template_list.map((template) => (
                <tr key={template.id} className="hover:bg-gray-50">
                  <td className="py-2 px-4 border">{template.id}</td>
                  <td className="py-2 px-4 border w-64 break-words">
                    {template.template_name}
                  </td>
                  <td className="py-2 px-4 border">
                    {template.template_matching_text}
                  </td>
                  <td className="py-2 px-4 border w-96">
                    <textarea
                      readOnly
                      className="w-full h-24 p-2 border border-gray-300 rounded resize-none bg-gray-100"
                      value={template.template_prompt || "N/A"}
                    />
                  </td>
                  <td className="py-2 px-4 border">{template.parser_id}</td>
                  <td className="py-2 px-4 border">
                    {template.date_created
                      ? new Date(template.date_created).toLocaleDateString()
                      : "N/A"}
                  </td>
                  <td className="py-2 px-4 border">
                    {template.date_updated
                      ? new Date(template.date_updated).toLocaleDateString()
                      : "N/A"}
                  </td>
                  {/* Dynamic Columns */}
                  {Object.keys(template)
                    .filter(
                      (key) =>
                        ![
                          "id",
                          "template_name",
                          "template_matching_text",
                          "template_prompt",
                          "parser_id",
                          "date_created",
                          "date_updated",
                        ].includes(key)
                    )
                    .map((key) => (
                      <td
                        key={key}
                        className="py-2 px-4 border break-words max-w-xs overflow-hidden"
                      >
                        {typeof template[key] === "object"
                          ? JSON.stringify(template[key])
                          : String(template[key] || "N/A")}
                      </td>
                    ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-gray-500">No LLM templates available.</p>
      )}
    </div>
  );

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-center mb-12">
        <h1 className="text-2xl font-bold">Stage DB Information</h1>
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b mb-6">
        <button
          className={`py-2 px-4 mr-2 ${
            activeTab === "parser_config"
              ? "border-b-2 border-blue-500 font-bold"
              : ""
          }`}
          onClick={() => setActiveTab("parser_config")}
        >
          Parser Configurations
        </button>
        <button
          className={`py-2 px-4 ${
            activeTab === "llm_template_list"
              ? "border-b-2 border-blue-500 font-bold"
              : ""
          }`}
          onClick={() => setActiveTab("llm_template_list")}
        >
          LLM Templates
        </button>
        <button
          className={`py-2 px-4 mr-2 ${
            activeTab === "llm_parser_prompt"
              ? "border-b-2 border-blue-500 font-bold"
              : ""
          }`}
          onClick={() => setActiveTab("llm_parser_prompt")}
        >
          LLM Parser Prompts
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === "parser_config" && renderParserConfigTable()}
      {activeTab === "llm_parser_prompt" && renderLlmParserPromptTable()}
      {activeTab === "llm_template_list" && renderLlmTemplateListTable()}
    </div>
  );
};

export default ParsersTableInfo;
