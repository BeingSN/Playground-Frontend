import { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate, useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import { useDebounce } from "../customHook/useDebounce";

const ParsersTableInfo = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Parse query parameters from URL
  const queryParams = new URLSearchParams(location.search);
  const tableFromUrl = queryParams.get("table") || "parser_config";
  const pageFromUrl = parseInt(queryParams.get("page") || "1", 10);
  const limitFromUrl = parseInt(queryParams.get("limit") || "7", 10);
  const searchFromUrl = queryParams.get("search") || "";

  const [data, setData] = useState({
    parser_config: [],
    llm_parser_prompt: [],
    llm_template_list: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState(tableFromUrl);
  const [searchQuery, setSearchQuery] = useState(searchFromUrl);
  const [pagination, setPagination] = useState({
    currentPage: pageFromUrl,
    totalPages: 1,
    limit: limitFromUrl,
    totalRecords: 0,
  });

  // Debounce the search query
  const debouncedSearchQuery = useDebounce(searchQuery, 500);

  const API_BASE_URL =
    window._env_?.REACT_APP_API_PARSER_AUTOMATION_ENDPOINT ||
    process.env.REACT_APP_API_PARSER_AUTOMATION_ENDPOINT;

  console.log(loading, error);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Construct API URL with conditional search parameter
        const params = new URLSearchParams();
        params.set("table", activeTab);
        params.set("page", pagination.currentPage.toString());
        params.set("limit", pagination.limit.toString());

        // Only add search param if it's not an empty string
        if (debouncedSearchQuery.trim()) {
          params.set("search", debouncedSearchQuery);
        }

        const API_URL = `${API_BASE_URL}/get-all-tables-info?${params.toString()}`;
        console.log("Fetching data from:", API_URL);

        const response = await axios.get(API_URL);
        console.log("Response received:", response.data);

        if (response.data && response.data.status === 200) {
          toast.success(`${response?.data?.message}`, {
            className:
              "bg-white text-green-600 border border-green-300 shadow-md",
            position: "top-right",
            autoClose: 3000,
            theme: "light",
            icon: "✅",
          });

          setData((prevData) => ({
            ...prevData,
            [activeTab]: response.data.data || [],
          }));

          if (response.data.pagination) {
            setPagination((prev) => ({
              ...prev,
              currentPage: response.data.pagination.currentPage || 1,
              totalPages: response.data.pagination.totalPages || 1,
              totalRecords: response.data.pagination.totalRecords || 0,
            }));
          }

          // Update URL with current state, conditionally adding search
          const urlParams = new URLSearchParams();
          urlParams.set("table", activeTab);
          urlParams.set("page", pagination.currentPage.toString());
          urlParams.set("limit", pagination.limit.toString());
          if (debouncedSearchQuery.trim()) {
            urlParams.set("search", debouncedSearchQuery);
          }

          navigate(`?${urlParams.toString()}`, { replace: true });
        } else {
          console.error("Invalid response structure:", response.data);
          setError("Invalid response structure from API");
        }
      } catch (err) {
        console.error("Error fetching data:", err);
        setError(err.message || "An error occurred while fetching data");
        toast.error(err.message || "An error occurred while fetching data", {
          position: "top-right",
          autoClose: 3000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
          theme: "dark",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [
    activeTab,
    pagination.currentPage,
    pagination.limit,
    debouncedSearchQuery,
    navigate,
    API_BASE_URL,
  ]);

  const handleTabChange = (tabName) => {
    setActiveTab(tabName);
    setPagination((prev) => ({
      ...prev,
      currentPage: 1, // Reset to first page when changing tabs
    }));
    setSearchQuery(""); // Clear search query when changing tabs
  };

  const handleSearchChange = (event) => {
    const query = event.target.value;
    setSearchQuery(query);
    setPagination((prev) => ({
      ...prev,
      currentPage: 1, // Reset to first page when searching
    }));
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      setPagination((prev) => ({
        ...prev,
        currentPage: newPage,
      }));
    }
  };

  const handleLimitChange = (event) => {
    const newLimit = parseInt(event.target.value, 10);
    setPagination((prev) => ({
      ...prev,
      limit: newLimit,
      currentPage: 1, // Reset to first page when changing limit
    }));
  };

  // Pagination render method
  const renderPagination = () => (
    <div className="flex justify-between items-center mt-6 px-2">
      <div className="flex items-center space-x-2 font-semibold">
        <span className="text-sm font-bold text-gray-600">Rows per page:</span>
        <select
          value={pagination.limit}
          onChange={handleLimitChange}
          className="border rounded px-2 py-1 text-sm"
        >
          {[5, 7, 10, 20, 50].map((limit) => (
            <option key={limit} value={limit}>
              {limit}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center space-x-1 font-semibold">
        <button
          onClick={() => handlePageChange(1)}
          disabled={pagination.currentPage === 1}
          className="px-2 py-1 border rounded disabled:opacity-50"
        >
          &laquo;
        </button>
        <button
          onClick={() => handlePageChange(pagination.currentPage - 1)}
          disabled={pagination.currentPage === 1}
          className="px-2 py-1 border rounded disabled:opacity-50"
        >
          &lsaquo;
        </button>

        <span className="px-4 py-1 text-sm">
          Page {pagination.currentPage} of {pagination.totalPages}(
          {pagination.totalRecords} items)
        </span>

        <button
          onClick={() => handlePageChange(pagination.currentPage + 1)}
          disabled={pagination.currentPage === pagination.totalPages}
          className="px-2 py-1 border rounded disabled:opacity-50"
        >
          &rsaquo;
        </button>
        <button
          onClick={() => handlePageChange(pagination.totalPages)}
          disabled={pagination.currentPage === pagination.totalPages}
          className="px-2 py-1 border rounded disabled:opacity-50"
        >
          &raquo;
        </button>
      </div>
    </div>
  );

  // Render method for Parser Configurations
  // const renderParserConfigTable = () => {
  //   const hasParserType = data.parser_config?.some(
  //     (config) => config.parser_type
  //   );

  //   return (
  //     <div className="overflow-x-auto w-full">
  //       <div className="flex justify-between items-center">
  //         <h2 className="text-xl font-bold">Parser Configurations</h2>

  //         <div className="mb-4 flex justify-end">
  //           <div className="relative w-64">
  //             <input
  //               type="text"
  //               placeholder={`Search ${activeTab.replace(/_/g, " ")}`}
  //               value={searchQuery}
  //               onChange={handleSearchChange}
  //               className="border border-gray-300 rounded-md px-3 py-2 w-full focus:outline-none"
  //             />
  //             {searchQuery && (
  //               <button
  //                 type="button"
  //                 onClick={() => setSearchQuery("")}
  //                 className="absolute top-1/2 right-3 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
  //               >
  //                 &#10005;
  //               </button>
  //             )}
  //           </div>
  //         </div>
  //       </div>
  //       {data.parser_config && data.parser_config.length > 0 ? (
  //         <>
  //           <div className="overflow-x-auto max-h-96 border rounded-lg shadow-md">
  //             <table className="table-auto bg-white border border-gray-300 w-full">
  //               <thead className="sticky top-0 bg-gray-300 text-sm">
  //                 <tr>
  //                   <th className="py-2 px-4 border">ID</th>
  //                   <th className="py-2 px-4 border">Name</th>
  //                   <th className="py-2 px-2 border">Org ID</th>
  //                   <th className="py-2 px-4 border">Status</th>
  //                   {hasParserType && (
  //                     <th className="py-2 px-4 border">Parser Type</th>
  //                   )}
  //                   <th className="py-2 px-4 border">Date Created</th>
  //                   <th className="py-2 px-4 border">Date Updated</th>
  //                   <th className="py-2 px-4 border">Service Type</th>
  //                   <th className="py-2 px-4 border">Config</th>
  //                 </tr>
  //               </thead>
  //               <tbody className="text-sm">
  //                 {data.parser_config.map((config) => {
  //                   let parsedConfig;

  //                   try {
  //                     parsedConfig =
  //                       typeof config.config === "string"
  //                         ? JSON.parse(config.config)
  //                         : config.config;
  //                   } catch (error) {
  //                     console.error("Error parsing JSON:", error);
  //                     parsedConfig = { error: "Invalid JSON" };
  //                   }

  //                   return (
  //                     <tr key={config.id} className="hover:bg-gray-50">
  //                       <td className="py-2 px-4 border text-center whitespace-normal break-words">
  //                         {config.id}
  //                       </td>
  //                       <td className="py-2 px-4 border whitespace-normal break-words">
  //                         {config.name}
  //                       </td>
  //                       <td className="py-2 px-2 border whitespace-normal break-words">
  //                         {config.org_id}
  //                       </td>
  //                       <td className="py-2 px-4 border whitespace-normal break-words">
  //                         {config.status}
  //                       </td>
  //                       {hasParserType && (
  //                         <td className="py-2 px-4 border whitespace-normal break-words">
  //                           {config.parser_type}
  //                         </td>
  //                       )}
  //                       <td className="py-2 px-4 border whitespace-normal break-words">
  //                         {config.date_created
  //                           ? new Date(config.date_created).toLocaleDateString()
  //                           : "N/A"}
  //                       </td>
  //                       <td className="py-2 px-4 border whitespace-normal break-words">
  //                         {config.date_updated
  //                           ? new Date(config.date_updated).toLocaleDateString()
  //                           : "N/A"}
  //                       </td>
  //                       <td className="py-2 px-4 border whitespace-normal break-words">
  //                         {config.service_type ? config.service_type : "N/A"}
  //                       </td>
  //                       <td className="py-2 px-4 border">
  //                         <div className="text-xs bg-gray-50 p-2 rounded whitespace-normal break-words">
  //                           {parsedConfig && typeof parsedConfig === "object"
  //                             ? Object.entries(parsedConfig).map(
  //                                 ([key, value]) => (
  //                                   <div
  //                                     key={key}
  //                                     className="flex border-b py-1 whitespace-normal break-words"
  //                                   >
  //                                     <span className="font-semibold mr-2">
  //                                       {key}:
  //                                     </span>
  //                                     <span className="ml-2">
  //                                       {String(value)}
  //                                     </span>
  //                                   </div>
  //                                 )
  //                               )
  //                             : "Invalid JSON"}
  //                         </div>
  //                       </td>
  //                     </tr>
  //                   );
  //                 })}
  //               </tbody>
  //             </table>
  //           </div>
  //           {renderPagination()}
  //         </>
  //       ) : (
  //         <p className="text-gray-500">No parser configurations available.</p>
  //       )}
  //     </div>
  //   );
  // };

  const renderParserConfigTable = () => {
    const hasParserType = data.parser_config?.some(
      (config) => config.parser_type
    );

    return (
      <div className="overflow-x-auto w-full">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold">Parser Configurations</h2>

          <div className="mb-4 flex justify-end">
            <div className="relative w-64">
              <input
                type="text"
                placeholder={`Search ${activeTab.replace(/_/g, " ")}`}
                value={searchQuery}
                onChange={handleSearchChange}
                className="border border-gray-300 rounded-md px-3 py-2 w-full focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute top-1/2 right-3 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  &#10005;
                </button>
              )}
            </div>
          </div>
        </div>
        {data.parser_config && data.parser_config.length > 0 ? (
          <>
            <div className="overflow-x-auto max-h-96 border rounded-lg shadow-md">
              <table
                className="bg-white border border-gray-300 w-full"
                style={{ minWidth: "1200px" }}
              >
                <thead className="sticky top-0 bg-gray-300 text-sm">
                  <tr>
                    <th className="py-2 px-4 border min-w-[80px]">ID</th>
                    <th className="py-2 px-4 border min-w-[120px]">Name</th>
                    <th className="py-2 px-2 border min-w-[80px]">Org ID</th>
                    <th className="py-2 px-4 border min-w-[80px]">Status</th>
                    {hasParserType && (
                      <th className="py-2 px-4 border min-w-[100px]">
                        Parser Type
                      </th>
                    )}
                    <th className="py-2 px-4 border min-w-[120px]">
                      Date Created
                    </th>
                    <th className="py-2 px-4 border min-w-[120px]">
                      Date Updated
                    </th>
                    <th className="py-2 px-4 border min-w-[100px]">
                      Service Type
                    </th>
                    <th className="py-2 px-4 border min-w-[300px]">Config</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {data.parser_config.map((config) => {
                    let parsedConfig;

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
                        <td className="py-2 px-4 border text-center break-all min-w-[80px]">
                          {config.id}
                        </td>
                        <td className="py-2 px-4 border break-words min-w-[120px]">
                          {config.name}
                        </td>
                        <td className="py-2 px-2 border break-all min-w-[80px]">
                          {config.org_id}
                        </td>
                        <td className="py-2 px-4 border break-words min-w-[80px]">
                          {config.status}
                        </td>
                        {hasParserType && (
                          <td className="py-2 px-4 border break-words min-w-[100px]">
                            {config.parser_type}
                          </td>
                        )}
                        <td className="py-2 px-4 border break-words min-w-[120px]">
                          {config.date_created
                            ? new Date(config.date_created).toLocaleDateString()
                            : "N/A"}
                        </td>
                        <td className="py-2 px-4 border break-words min-w-[120px]">
                          {config.date_updated
                            ? new Date(config.date_updated).toLocaleDateString()
                            : "N/A"}
                        </td>
                        <td className="py-2 px-4 border break-words min-w-[100px]">
                          {config.service_type ? config.service_type : "N/A"}
                        </td>
                        <td className="py-2 px-4 border min-w-[300px]">
                          <div className="text-xs bg-gray-50 p-2 rounded">
                            {parsedConfig && typeof parsedConfig === "object"
                              ? Object.entries(parsedConfig).map(
                                  ([key, value]) => (
                                    <div
                                      key={key}
                                      className="border-b py-1 last:border-b-0"
                                    >
                                      <div className="font-semibold text-gray-700 mb-1">
                                        {key}:
                                      </div>
                                      <div className="text-gray-600 text-xs leading-relaxed whitespace-nowrap">
                                        {String(value)}
                                      </div>
                                    </div>
                                  )
                                )
                              : "Invalid JSON"}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {renderPagination()}
          </>
        ) : (
          <p className="text-gray-500">No parser configurations available.</p>
        )}
      </div>
    );
  };

  // Render method for LLM Parser Prompts
  const renderLlmParserPromptTable = () => (
    <div className="overflow-x-auto w-full">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold">LLM Parser Prompt</h2>

        <div className="mb-4 flex justify-end">
          <input
            type="text"
            placeholder={`Search ${activeTab.replace(/_/g, " ")}`}
            value={searchQuery}
            onChange={handleSearchChange}
            className="border border-gray-300 rounded-md px-3 py-2 w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>
      {data.llm_parser_prompt && data.llm_parser_prompt.length > 0 ? (
        <>
          <div className="overflow-x-auto max-h-96">
            <table className="table-auto bg-white border border-gray-300 w-full">
              <thead className="sticky top-0 bg-gray-200 text-sm">
                <tr>
                  <th className="py-2 px-4 border">ID</th>
                  <th className="py-2 px-4 border">Prompt</th>
                  <th className="py-2 px-4 border">DB Column</th>
                  <th className="py-2 px-4 border">Column Type</th>
                  <th className="py-2 px-4 border">Parser ID</th>
                  <th className="py-2 px-4 border">Date Created</th>
                  <th className="py-2 px-4 border">Date Updated</th>
                  {/* Dynamic columns rendering remains the same */}
                  {data.llm_parser_prompt[0] &&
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
              <tbody className="overflow-y-auto">
                {data.llm_parser_prompt.map((prompt) => (
                  <tr key={prompt.id} className="hover:bg-gray-50">
                    <td className="py-2 px-4 border whitespace-normal break-words">
                      {prompt.id}
                    </td>
                    <td className="py-2 px-4 border">
                      <pre className="whitespace-pre-wrap text-xs break-words">
                        {prompt.prompt}
                      </pre>
                    </td>
                    <td className="py-2 px-4 border whitespace-normal break-words">
                      {prompt.db_column}
                    </td>
                    <td className="py-2 px-4 border whitespace-normal break-words">
                      {prompt.column_type}
                    </td>
                    <td className="py-2 px-4 border whitespace-normal break-words">
                      {prompt.parser_id}
                    </td>
                    <td className="py-2 px-4 border whitespace-normal break-words">
                      {prompt.date_created
                        ? new Date(prompt.date_created).toLocaleDateString()
                        : "N/A"}
                    </td>
                    <td className="py-2 px-4 border whitespace-normal break-words">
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
                          className="py-2 px-4 border whitespace-normal break-words"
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
          {renderPagination()}
        </>
      ) : (
        <p className="text-gray-500">No LLM parser prompts available.</p>
      )}
    </div>
  );

  // Render method for LLM Templates
  const renderLlmTemplateListTable = () => (
    <div className="overflow-x-auto w-full">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold">LLM Templates</h2>

        <div className="mb-4 flex justify-end">
          <input
            type="text"
            placeholder={`Search ${activeTab.replace(/_/g, " ")}`}
            value={searchQuery}
            onChange={handleSearchChange}
            className="border border-gray-300 rounded-md px-3 py-2 w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>
      {data.llm_template_list && data.llm_template_list.length > 0 ? (
        <>
          <div className="overflow-x-auto max-h-96">
            <table className="table-auto bg-white border border-gray-300 w-full">
              <thead className="sticky top-0 bg-gray-200 text-sm">
                <tr>
                  <th className="py-2 px-4 border">ID</th>
                  <th className="py-2 px-4 border">Template Name</th>
                  <th className="py-2 px-4 border">Matching Text</th>
                  <th className="py-2 px-4 border">Template Prompt</th>
                  <th className="py-2 px-4 border">Parser ID</th>
                  <th className="py-2 px-4 border">Date Created</th>
                  <th className="py-2 px-4 border">Date Updated</th>
                  {/* Dynamic columns rendering remains the same */}
                  {data.llm_template_list[0] &&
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
              <tbody className="overflow-y-auto">
                {data.llm_template_list.map((template) => (
                  <tr key={template.id} className="hover:bg-gray-50">
                    <td className="py-2 px-4 border whitespace-normal break-words">
                      {template.id}
                    </td>
                    <td className="py-2 px-4 border whitespace-normal break-words">
                      {template.template_name}
                    </td>
                    <td className="py-2 px-4 border whitespace-normal break-words">
                      {template.template_matching_text}
                    </td>
                    <td className="py-2 px-4 border">
                      <textarea
                        readOnly
                        className="w-full h-24 p-2 border border-gray-300 rounded resize-none bg-gray-100 whitespace-normal break-words"
                        value={template.template_prompt || "N/A"}
                      />
                    </td>
                    <td className="py-2 px-4 border whitespace-normal break-words">
                      {template.parser_id}
                    </td>
                    <td className="py-2 px-4 border whitespace-normal break-words">
                      {template.date_created
                        ? new Date(template.date_created).toLocaleDateString()
                        : "N/A"}
                    </td>
                    <td className="py-2 px-4 border whitespace-normal break-words">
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
                          className="py-2 px-4 border whitespace-normal break-words"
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
          {renderPagination()}
        </>
      ) : (
        <p className="text-gray-500">No LLM templates available.</p>
      )}
    </div>
  );

  return (
    <div className="container mx-auto px-4 py-1">
      <div className="flex justify-center mb-10">
        <h1 className="text-lg font-semibold">Stage Database Information</h1>
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b border-gray-300 mb-6 text-black">
        <button
          className={`py-2 px-6 text-md transition-all duration-200 border-b-2 ${
            activeTab === "parser_config"
              ? "bg-blue-500 text-white border-blue-500 text-md font-semibold"
              : "border-transparent text-gray-600 hover:text-blue-500 text-md hover:border-blue-500"
          }`}
          onClick={() => handleTabChange("parser_config")}
        >
          Parser Configurations
        </button>
        <button
          className={`py-2 px-6 text-md transition-all duration-200 border-b-2 ${
            activeTab === "llm_template_list"
              ? "bg-blue-500 text-white text-md border-blue-500 font-semibold"
              : "border-transparent text-gray-600 text-md hover:text-blue-500 hover:border-blue-500"
          }`}
          onClick={() => handleTabChange("llm_template_list")}
        >
          LLM Templates
        </button>
        <button
          className={`py-2 px-6 transition-all text-md duration-200 border-b-2 ${
            activeTab === "llm_parser_prompt"
              ? "bg-blue-500 text-white text-md border-blue-500 font-semibold"
              : "border-transparent text-gray-600 text-md hover:text-blue-500 hover:border-blue-500"
          }`}
          onClick={() => handleTabChange("llm_parser_prompt")}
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

// import { useState, useEffect } from "react";
// import axios from "axios";
// import { useNavigate, useLocation } from "react-router-dom";
// import { toast } from "react-toastify";
// import { useDebounce } from "../customHook/useDebounce";
// // import { useDebounce } from "./useDebounce"; // Adjust the import path as needed

// const ParsersTableInfo = () => {
//   const navigate = useNavigate();
//   const location = useLocation();

//   // Parse query parameters from URL
//   const queryParams = new URLSearchParams(location.search);
//   const tableFromUrl = queryParams.get("table") || "parser_config";
//   const pageFromUrl = parseInt(queryParams.get("page") || "1", 10);
//   const limitFromUrl = parseInt(queryParams.get("limit") || "7", 10);
//   const searchFromUrl = queryParams.get("search") || "";

//   const [data, setData] = useState({
//     parser_config: [],
//     llm_parser_prompt: [],
//     llm_template_list: [],
//   });
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState(null);
//   const [activeTab, setActiveTab] = useState(tableFromUrl);
//   const [searchQuery, setSearchQuery] = useState(searchFromUrl);
//   const [pagination, setPagination] = useState({
//     currentPage: pageFromUrl,
//     totalPages: 1,
//     limit: limitFromUrl,
//     totalRecords: 0,
//   });

//   // Debounce the search query
//   const debouncedSearchQuery = useDebounce(searchQuery, 500);

//   const API_BASE_URL = process.env.REACT_APP_API_PARSER_AUTOMATION_ENDPOINT;

//   console.log(loading, error);

//   useEffect(() => {
//     const fetchData = async () => {
//       setLoading(true);
//       try {
//         // Construct API URL with conditional search parameter
//         const params = new URLSearchParams();
//         params.set("table", activeTab);
//         params.set("page", pagination.currentPage.toString());
//         params.set("limit", pagination.limit.toString());

//         // Only add search param if it's not an empty string
//         if (debouncedSearchQuery.trim()) {
//           params.set("search", debouncedSearchQuery);
//         }

//         const API_URL = `${API_BASE_URL}/get-all-tables-info?${params.toString()}`;
//         console.log("Fetching data from:", API_URL);

//         const response = await axios.get(API_URL);
//         console.log("Response received:", response.data);

//         if (response.data && response.data.status === 200) {
//           toast.success(`${response?.data?.message}`, {
//             className:
//               "bg-white text-green-600 border border-green-300 shadow-md",
//             position: "top-right",
//             autoClose: 3000,
//             theme: "light",
//             icon: "✅",
//           });

//           setData((prevData) => ({
//             ...prevData,
//             [activeTab]: response.data.data || [],
//           }));

//           if (response.data.pagination) {
//             setPagination((prev) => ({
//               ...prev,
//               currentPage: response.data.pagination.currentPage || 1,
//               totalPages: response.data.pagination.totalPages || 1,
//               totalRecords: response.data.pagination.totalRecords || 0,
//             }));
//           }

//           // Update URL with current state, conditionally adding search
//           const urlParams = new URLSearchParams();
//           urlParams.set("table", activeTab);
//           urlParams.set("page", pagination.currentPage.toString());
//           urlParams.set("limit", pagination.limit.toString());
//           if (debouncedSearchQuery.trim()) {
//             urlParams.set("search", debouncedSearchQuery);
//           }

//           navigate(`?${urlParams.toString()}`, { replace: true });
//         } else {
//           console.error("Invalid response structure:", response.data);
//           setError("Invalid response structure from API");
//         }
//       } catch (err) {
//         console.error("Error fetching data:", err);
//         setError(err.message || "An error occurred while fetching data");
//         toast.error(err.message || "An error occurred while fetching data", {
//           position: "top-right",
//           autoClose: 3000,
//           hideProgressBar: false,
//           closeOnClick: true,
//           pauseOnHover: true,
//           draggable: true,
//           theme: "dark",
//         });
//       } finally {
//         setLoading(false);
//       }
//     };

//     fetchData();
//   }, [
//     activeTab,
//     pagination.currentPage,
//     pagination.limit,
//     debouncedSearchQuery,
//     navigate,
//     API_BASE_URL,
//   ]);

//   const handleTabChange = (tabName) => {
//     setActiveTab(tabName);
//     setPagination((prev) => ({
//       ...prev,
//       currentPage: 1, // Reset to first page when changing tabs
//     }));
//     setSearchQuery(""); // Clear search query when changing tabs
//   };

//   const handleSearchChange = (event) => {
//     const query = event.target.value;
//     setSearchQuery(query);
//     setPagination((prev) => ({
//       ...prev,
//       currentPage: 1, // Reset to first page when searching
//     }));
//   };

//   const handlePageChange = (newPage) => {
//     if (newPage >= 1 && newPage <= pagination.totalPages) {
//       setPagination((prev) => ({
//         ...prev,
//         currentPage: newPage,
//       }));
//     }
//   };

//   const handleLimitChange = (event) => {
//     const newLimit = parseInt(event.target.value, 10);
//     setPagination((prev) => ({
//       ...prev,
//       limit: newLimit,
//       currentPage: 1, // Reset to first page when changing limit
//     }));
//   };

//   // Pagination render method
//   const renderPagination = () => (
//     <div className="flex justify-between items-center mt-6 px-2">
//       <div className="flex items-center space-x-2 font-semibold">
//         <span className="text-sm font-bold text-gray-600">Rows per page:</span>
//         <select
//           value={pagination.limit}
//           onChange={handleLimitChange}
//           className="border rounded px-2 py-1 text-sm"
//         >
//           {[5, 7, 10, 20, 50].map((limit) => (
//             <option key={limit} value={limit}>
//               {limit}
//             </option>
//           ))}
//         </select>
//       </div>

//       <div className="flex items-center space-x-1 font-semibold">
//         <button
//           onClick={() => handlePageChange(1)}
//           disabled={pagination.currentPage === 1}
//           className="px-2 py-1 border rounded disabled:opacity-50"
//         >
//           &laquo;
//         </button>
//         <button
//           onClick={() => handlePageChange(pagination.currentPage - 1)}
//           disabled={pagination.currentPage === 1}
//           className="px-2 py-1 border rounded disabled:opacity-50"
//         >
//           &lsaquo;
//         </button>

//         <span className="px-4 py-1 text-sm">
//           Page {pagination.currentPage} of {pagination.totalPages}(
//           {pagination.totalRecords} items)
//         </span>

//         <button
//           onClick={() => handlePageChange(pagination.currentPage + 1)}
//           disabled={pagination.currentPage === pagination.totalPages}
//           className="px-2 py-1 border rounded disabled:opacity-50"
//         >
//           &rsaquo;
//         </button>
//         <button
//           onClick={() => handlePageChange(pagination.totalPages)}
//           disabled={pagination.currentPage === pagination.totalPages}
//           className="px-2 py-1 border rounded disabled:opacity-50"
//         >
//           &raquo;
//         </button>
//       </div>
//     </div>
//   );

//   // Render method for Parser Configurations
//   const renderParserConfigTable = () => {
//     const hasParserType = data.parser_config?.some(
//       (config) => config.parser_type
//     );

//     return (
//       <div className="overflow-x-auto w-full">
//         <div className="flex justify-between items-center">
//           <h2 className="text-xl font-bold">Parser Configurations</h2>

//           <div className="mb-4 flex justify-end">
//             <div className="relative w-64">
//               <input
//                 type="text"
//                 placeholder={`Search ${activeTab.replace(/_/g, " ")}`}
//                 value={searchQuery}
//                 onChange={handleSearchChange}
//                 className="border border-gray-300 rounded-md px-3 py-2 w-full focus:outline-none "
//               />
//               {/* Cross (X) Icon */}
//               {searchQuery && (
//                 <button
//                   type="button"
//                   onClick={() => setSearchQuery("")}
//                   className="absolute top-1/2 right-3 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
//                 >
//                   &#10005; {/* Unicode for "x" */}
//                 </button>
//               )}
//             </div>
//           </div>
//         </div>
//         {data.parser_config && data.parser_config.length > 0 ? (
//           <>
//             <div className="overflow-x-auto max-h-96 border rounded-lg shadow-md">
//               <table className="table-fixed bg-white border border-gray-300 w-full">
//                 <thead className="sticky top-0 bg-gray-300 text-sm">
//                   <tr>
//                     <th className="py-2 px-4 border">ID</th>
//                     <th className="py-2 px-4 border">Name</th>
//                     <th className="py-2 px-2 border">Organization ID</th>
//                     <th className="py-2 px-4 border">Status</th>
//                     {hasParserType && (
//                       <th className="py-2 px-4 border">Parser Type</th>
//                     )}
//                     <th className="py-2 px-4 border">Date Created</th>
//                     <th className="py-2 px-4 border">Date Updated</th>
//                     <th className="py-2 px-4 border w-64">Config</th>
//                   </tr>
//                 </thead>
//                 <tbody className="text-sm">
//                   {data.parser_config.map((config) => {
//                     let parsedConfig;

//                     try {
//                       parsedConfig =
//                         typeof config.config === "string"
//                           ? JSON.parse(config.config)
//                           : config.config;
//                     } catch (error) {
//                       console.error("Error parsing JSON:", error);
//                       parsedConfig = { error: "Invalid JSON" };
//                     }

//                     return (
//                       <tr key={config.id} className="hover:bg-gray-50">
//                         <td className="py-2 px-4 border text-center">
//                           {config.id}
//                         </td>
//                         <td className="py-2 px-4 border">{config.name}</td>
//                         <td className="py-2 px-2 border">{config.org_id}</td>
//                         <td className="py-2 px-4 border">{config.status}</td>
//                         {hasParserType && (
//                           <td className="py-2 px-4 border">
//                             {config.parser_type}
//                           </td>
//                         )}
//                         <td className="py-2 px-4 border">
//                           {config.date_created
//                             ? new Date(config.date_created).toLocaleDateString()
//                             : "N/A"}
//                         </td>
//                         <td className="py-2 px-4 border">
//                           {config.date_updated
//                             ? new Date(config.date_updated).toLocaleDateString()
//                             : "N/A"}
//                         </td>
//                         <td className="py-2 px-4 border w-64 max-w-xs">
//                           <div className="text-xs bg-gray-50 p-2 rounded">
//                             {parsedConfig && typeof parsedConfig === "object"
//                               ? Object.entries(parsedConfig).map(
//                                   ([key, value]) => (
//                                     <div
//                                       key={key}
//                                       className="flex justify-between border-b py-1"
//                                     >
//                                       <span className="font-semibold">
//                                         {key}:
//                                       </span>
//                                       <span className="ml-2 break-all">
//                                         {String(value)}
//                                       </span>
//                                     </div>
//                                   )
//                                 )
//                               : "Invalid JSON"}
//                           </div>
//                         </td>
//                       </tr>
//                     );
//                   })}
//                 </tbody>
//               </table>
//             </div>
//             {renderPagination()}
//           </>
//         ) : (
//           <p className="text-gray-500">No parser configurations available.</p>
//         )}
//       </div>
//     );
//   };

//   // Render method for LLM Parser Prompts
//   const renderLlmParserPromptTable = () => (
//     <div className="overflow-x-auto w-full">
//       <div className="flex justify-between items-center">
//         <h2 className="text-xl font-bold">LLM Parser Prompt</h2>

//         <div className="mb-4 flex justify-end">
//           <input
//             type="text"
//             placeholder={`Search ${activeTab.replace(/_/g, " ")}`}
//             value={searchQuery}
//             onChange={handleSearchChange}
//             className="border border-gray-300 rounded-md px-3 py-2 w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
//           />
//         </div>
//       </div>
//       {data.llm_parser_prompt && data.llm_parser_prompt.length > 0 ? (
//         <>
//           <div className="overflow-x-auto max-h-96">
//             <table
//               className="table-fixed bg-white border border-gray-300"
//               style={{ minWidth: "100%" }}
//             >
//               <thead className="sticky top-0 bg-gray-200 text-sm">
//                 <tr>
//                   <th className="py-2 px-4 border">ID</th>
//                   <th className="py-2 px-4 border w-64">Prompt</th>
//                   <th className="py-2 px-4 border">DB Column</th>
//                   <th className="py-2 px-4 border">Column Type</th>
//                   <th className="py-2 px-4 border">Parser ID</th>
//                   <th className="py-2 px-4 border">Date Created</th>
//                   <th className="py-2 px-4 border">Date Updated</th>
//                   {/* Dynamic Columns */}
//                   {data.llm_parser_prompt[0] &&
//                     Object.keys(data.llm_parser_prompt[0])
//                       .filter(
//                         (key) =>
//                           ![
//                             "id",
//                             "prompt",
//                             "db_column",
//                             "column_type",
//                             "parser_id",
//                             "date_created",
//                             "date_updated",
//                           ].includes(key)
//                       )
//                       .map((key) => (
//                         <th key={key} className="py-2 px-4 border">
//                           {key
//                             .replace(/_/g, " ")
//                             .replace(/\b\w/g, (l) => l.toUpperCase())}
//                         </th>
//                       ))}
//                 </tr>
//               </thead>
//               <tbody className="overflow-y-auto">
//                 {data.llm_parser_prompt.map((prompt) => (
//                   <tr key={prompt.id} className="hover:bg-gray-50">
//                     <td className="py-2 px-4 border">{prompt.id}</td>
//                     <td className="py-2 px-4 border w-64 break-words">
//                       <pre className="whitespace-pre-wrap text-xs">
//                         {prompt.prompt}
//                       </pre>
//                     </td>
//                     <td className="py-2 px-4 border">{prompt.db_column}</td>
//                     <td className="py-2 px-4 border">{prompt.column_type}</td>
//                     <td className="py-2 px-4 border">{prompt.parser_id}</td>
//                     <td className="py-2 px-4 border">
//                       {prompt.date_created
//                         ? new Date(prompt.date_created).toLocaleDateString()
//                         : "N/A"}
//                     </td>
//                     <td className="py-2 px-4 border">
//                       {prompt.date_updated
//                         ? new Date(prompt.date_updated).toLocaleDateString()
//                         : "N/A"}
//                     </td>
//                     {/* Dynamic Columns */}
//                     {Object.keys(prompt)
//                       .filter(
//                         (key) =>
//                           ![
//                             "id",
//                             "prompt",
//                             "db_column",
//                             "column_type",
//                             "parser_id",
//                             "date_created",
//                             "date_updated",
//                           ].includes(key)
//                       )
//                       .map((key) => (
//                         <td
//                           key={key}
//                           className="py-2 px-4 border break-words max-w-xs overflow-hidden"
//                         >
//                           {typeof prompt[key] === "object"
//                             ? JSON.stringify(prompt[key])
//                             : String(prompt[key] || "N/A")}
//                         </td>
//                       ))}
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//           {renderPagination()}
//         </>
//       ) : (
//         <p className="text-gray-500">No LLM parser prompts available.</p>
//       )}
//     </div>
//   );

//   // Render method for LLM Templates
//   const renderLlmTemplateListTable = () => (
//     <div className="overflow-x-auto w-full">
//       <div className="flex justify-between items-center">
//         <h2 className="text-xl font-bold">LLM Templates</h2>

//         <div className="mb-4 flex justify-end">
//           <input
//             type="text"
//             placeholder={`Search ${activeTab.replace(/_/g, " ")}`}
//             value={searchQuery}
//             onChange={handleSearchChange}
//             className="border border-gray-300 rounded-md px-3 py-2 w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
//           />
//         </div>
//       </div>
//       {data.llm_template_list && data.llm_template_list.length > 0 ? (
//         <>
//           <div className="overflow-x-auto max-h-96">
//             <table
//               className="table-fixed bg-white border border-gray-300"
//               style={{ minWidth: "100%" }}
//             >
//               <thead className="sticky top-0 bg-gray-200 text-sm">
//                 <tr>
//                   <th className="py-2 px-4 border">ID</th>
//                   <th className="py-2 px-4 border w-64">Template Name</th>
//                   <th className="py-2 px-4 border">Matching Text</th>
//                   <th className="py-2 px-4 border w-96">Template Prompt</th>
//                   <th className="py-2 px-4 border">Parser ID</th>
//                   <th className="py-2 px-4 border">Date Created</th>
//                   <th className="py-2 px-4 border">Date Updated</th>
//                   {/* Dynamic Columns */}
//                   {data.llm_template_list[0] &&
//                     Object.keys(data.llm_template_list[0])
//                       .filter(
//                         (key) =>
//                           ![
//                             "id",
//                             "template_name",
//                             "template_matching_text",
//                             "template_prompt",
//                             "parser_id",
//                             "date_created",
//                             "date_updated",
//                           ].includes(key)
//                       )
//                       .map((key) => (
//                         <th key={key} className="py-2 px-4 border">
//                           {key
//                             .replace(/_/g, " ")
//                             .replace(/\b\w/g, (l) => l.toUpperCase())}
//                         </th>
//                       ))}
//                 </tr>
//               </thead>
//               <tbody className="overflow-y-auto">
//                 {data.llm_template_list.map((template) => (
//                   <tr key={template.id} className="hover:bg-gray-50">
//                     <td className="py-2 px-4 border">{template.id}</td>
//                     <td className="py-2 px-4 border w-64 break-words">
//                       {template.template_name}
//                     </td>
//                     <td className="py-2 px-4 border">
//                       {template.template_matching_text}
//                     </td>
//                     <td className="py-2 px-4 border w-96">
//                       <textarea
//                         readOnly
//                         className="w-full h-24 p-2 border border-gray-300 rounded resize-none bg-gray-100"
//                         value={template.template_prompt || "N/A"}
//                       />
//                     </td>
//                     <td className="py-2 px-4 border">{template.parser_id}</td>
//                     <td className="py-2 px-4 border">
//                       {template.date_created
//                         ? new Date(template.date_created).toLocaleDateString()
//                         : "N/A"}
//                     </td>
//                     <td className="py-2 px-4 border">
//                       {template.date_updated
//                         ? new Date(template.date_updated).toLocaleDateString()
//                         : "N/A"}
//                     </td>
//                     {/* Dynamic Columns */}
//                     {Object.keys(template)
//                       .filter(
//                         (key) =>
//                           ![
//                             "id",
//                             "template_name",
//                             "template_matching_text",
//                             "template_prompt",
//                             "parser_id",
//                             "date_created",
//                             "date_updated",
//                           ].includes(key)
//                       )
//                       .map((key) => (
//                         <td
//                           key={key}
//                           className="py-2 px-4 border break-words max-w-xs overflow-hidden"
//                         >
//                           {typeof template[key] === "object"
//                             ? JSON.stringify(template[key])
//                             : String(template[key] || "N/A")}
//                         </td>
//                       ))}
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//           {renderPagination()}
//         </>
//       ) : (
//         <p className="text-gray-500">No LLM templates available.</p>
//       )}
//     </div>
//   );

//   return (
//     <div className="container mx-auto px-4 py-1">
//       <div className="flex justify-center mb-10">
//         <h1 className="text-lg font-semibold">Stage Database Information</h1>
//       </div>

//       {/* Tab Navigation */}
//       <div className="flex border-b border-gray-300 mb-6 text-black">
//         <button
//           className={`py-2 px-6 text-md transition-all duration-200 border-b-2 ${
//             activeTab === "parser_config"
//               ? "bg-blue-500 text-white border-blue-500 text-md font-semibold"
//               : "border-transparent text-gray-600 hover:text-blue-500 text-md hover:border-blue-500"
//           }`}
//           onClick={() => handleTabChange("parser_config")}
//         >
//           Parser Configurations
//         </button>
//         <button
//           className={`py-2 px-6 text-md transition-all duration-200 border-b-2 ${
//             activeTab === "llm_template_list"
//               ? "bg-blue-500 text-white text-md border-blue-500 font-semibold"
//               : "border-transparent text-gray-600 text-md hover:text-blue-500 hover:border-blue-500"
//           }`}
//           onClick={() => handleTabChange("llm_template_list")}
//         >
//           LLM Templates
//         </button>
//         <button
//           className={`py-2 px-6 transition-all text-md duration-200 border-b-2 ${
//             activeTab === "llm_parser_prompt"
//               ? "bg-blue-500 text-white text-md border-blue-500 font-semibold"
//               : "border-transparent text-gray-600 text-md hover:text-blue-500 hover:border-blue-500"
//           }`}
//           onClick={() => handleTabChange("llm_parser_prompt")}
//         >
//           LLM Parser Prompts
//         </button>
//       </div>

//       {/* Search Input */}

//       {/* Tab Content */}
//       {activeTab === "parser_config" && renderParserConfigTable()}
//       {activeTab === "llm_parser_prompt" && renderLlmParserPromptTable()}
//       {activeTab === "llm_template_list" && renderLlmTemplateListTable()}
//     </div>
//   );
// };

// export default ParsersTableInfo;
