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
        <div className="overflow-x-scroll whitespace-nowrap">
          <table
            className="table-fixed bg-white border border-gray-300"
            style={{ minWidth: "100%" }}
          >
            <thead>
              <tr className="bg-gray-100">
                <th className="py-2 px-4 border">ID</th>
                <th className="py-2 px-4 border">Name</th>
                <th className="py-2 px-4 border">Organization ID</th>
                <th className="py-2 px-4 border">Status</th>
                <th className="py-2 px-4 border">Date Created</th>
                <th className="py-2 px-4 border">Date Updated</th>
                {/* Config object columns */}
                <th className="py-2 px-4 border">SQL</th>
                <th className="py-2 px-4 border">Table</th>
                <th className="py-2 px-4 border">Database</th>
                <th className="py-2 px-4 border">SQL URL</th>
                <th className="py-2 px-4 border">Username</th>
                <th className="py-2 px-4 border">Password</th>
                <th className="py-2 px-4 border">Show Query</th>
                <th className="py-2 px-4 border">Filename Column</th>
                <th className="py-2 px-4 border">LLM Prompt Table</th>
              </tr>
            </thead>
            <tbody>
              {data.parser_config.map((config) => (
                <tr key={config.id} className="hover:bg-gray-50">
                  <td className="py-2 px-4 border">{config.id}</td>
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
                  {/* Config object values */}
                  <td className="py-2 px-4 border">
                    {config.config?.sql || "N/A"}
                  </td>
                  <td className="py-2 px-4 border">
                    {config.config?.table || "N/A"}
                  </td>
                  <td className="py-2 px-4 border">
                    {config.config?.database || "N/A"}
                  </td>
                  <td className="py-2 px-4 border">
                    {config.config?.sqlUrl || "N/A"}
                  </td>
                  <td className="py-2 px-4 border">
                    {config.config?.userName || "N/A"}
                  </td>
                  <td className="py-2 px-4 border">
                    {config.config?.password}
                  </td>
                  <td className="py-2 px-4 border">
                    {config.config?.show_query?.toString() || "N/A"}
                  </td>
                  <td className="py-2 px-4 border">
                    {config.config?.fileNameColumn || "N/A"}
                  </td>
                  <td className="py-2 px-4 border">
                    {config.config?.llmPromptDatabaseTable || "N/A"}
                  </td>
                </tr>
              ))}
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
        <div className="overflow-x-scroll whitespace-nowrap">
          <table
            className="table-fixed bg-white border border-gray-300"
            style={{ minWidth: "100%" }}
          >
            <thead>
              <tr className="bg-gray-100">
                <th className="py-2 px-4 border">ID</th>
                <th className="py-2 px-4 border">Prompt</th>
                <th className="py-2 px-4 border">DB Column</th>
                <th className="py-2 px-4 border">Column Type</th>
                <th className="py-2 px-4 border">Parser ID</th>
                <th className="py-2 px-4 border">Date Created</th>
                <th className="py-2 px-4 border">Date Updated</th>
                {/* Add any additional columns dynamically */}
                {data.llm_parser_prompt.length > 0 &&
                  Object.keys(data.llm_parser_prompt[0])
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
            <tbody>
              {data.llm_parser_prompt.map((prompt) => (
                <tr key={prompt.id} className="hover:bg-gray-50">
                  <td className="py-2 px-4 border">{prompt.id}</td>
                  <td className="py-2 px-4 border">{prompt.prompt}</td>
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
                  {/* Add any additional columns dynamically */}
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
                      <td key={key} className="py-2 px-4 border">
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
        <div className="overflow-x-scroll whitespace-nowrap">
          <table
            className="table-fixed bg-white border border-gray-300"
            style={{ minWidth: "100%" }}
          >
            <thead>
              <tr className="bg-gray-100">
                <th className="py-2 px-4 border">ID</th>
                <th className="py-2 px-4 border">Template Name</th>
                <th className="py-2 px-4 border">Matching Text</th>
                <th className="py-2 px-4 border">Template Prompt</th>
                <th className="py-2 px-4 border">Parser ID</th>
                <th className="py-2 px-4 border">Date Created</th>
                <th className="py-2 px-4 border">Date Updated</th>
                {/* Additional columns if any */}
                {data.llm_template_list.length > 0 &&
                  Object.keys(data.llm_template_list[0])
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
            <tbody>
              {data.llm_template_list.map((template) => (
                <tr key={template.id} className="hover:bg-gray-50">
                  <td className="py-2 px-4 border">{template.id}</td>
                  <td className="py-2 px-4 border">{template.template_name}</td>
                  <td className="py-2 px-4 border">
                    {template.template_matching_text}
                  </td>
                  <td className="py-2 px-4 border max-w-xs overflow-hidden text-ellipsis">
                    {template.template_prompt ? (
                      <div
                        className="truncate"
                        title={
                          template.template_prompt.length > 80
                            ? template.template_prompt
                            : ""
                        }
                      >
                        {template.template_prompt.length > 80
                          ? `${template.template_prompt.substring(0, 80)}...`
                          : template.template_prompt}
                      </div>
                    ) : (
                      "N/A"
                    )}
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
                  {/* Additional columns if any */}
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
                      <td key={key} className="py-2 px-4 border">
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
