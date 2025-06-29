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
    const defaultSortBy = "id"; // ✅ Define default sort column
    const defaultSortOrder = "asc"; // ✅ Changed to ascending order

    const fetchData = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        params.set("table", activeTab);
        params.set("page", pagination.currentPage.toString());
        params.set("limit", pagination.limit.toString());
        params.set("sortBy", defaultSortBy);
        params.set("sortOrder", defaultSortOrder);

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

          const urlParams = new URLSearchParams();
          urlParams.set("table", activeTab);
          urlParams.set("page", pagination.currentPage.toString());
          urlParams.set("limit", pagination.limit.toString());
          urlParams.set("sortBy", defaultSortBy);
          urlParams.set("sortOrder", defaultSortOrder);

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

  // const renderParserConfigTable = () => {
  //   const hasParserType = data.parser_config?.some(
  //     (config) => config.parser_type
  //   );

  //   return (
  //     <div className="overflow-x-auto w-full">
  //       <div className="flex justify-between items-center">
  //         <h2 className="text-xl font-bold">Parser Configurations</h2>

  //         <div className="mb-4 flex justify-center items-center">
  //           <div className="w-64">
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
  //             <table
  //               className="bg-white border border-gray-300 w-full"
  //               style={{ minWidth: "1200px" }}
  //             >
  //               <thead className="sticky top-0 bg-gray-300 text-sm">
  //                 <tr>
  //                   <th className="py-2 px-4 border min-w-[80px]">ID</th>
  //                   <th className="py-2 px-4 border min-w-[120px]">Name</th>
  //                   <th className="py-2 px-2 border min-w-[80px]">Org ID</th>
  //                   <th className="py-2 px-4 border min-w-[80px]">Status</th>
  //                   {hasParserType && (
  //                     <th className="py-2 px-4 border min-w-[100px]">
  //                       Parser Type
  //                     </th>
  //                   )}
  //                   <th className="py-2 px-4 border min-w-[120px]">
  //                     Date Created
  //                   </th>
  //                   <th className="py-2 px-4 border min-w-[120px]">
  //                     Date Updated
  //                   </th>
  //                   <th className="py-2 px-4 border min-w-[100px]">
  //                     Service Type
  //                   </th>
  //                   <th className="py-2 px-4 border min-w-[300px]">Config</th>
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
  //                       <td className="py-2 px-4 border text-center break-all min-w-[80px]">
  //                         {config.id}
  //                       </td>
  //                       <td className="py-2 px-4 border break-words min-w-[120px]">
  //                         {config.name}
  //                       </td>
  //                       <td className="py-2 px-2 border break-all min-w-[80px]">
  //                         {config.org_id}
  //                       </td>
  //                       <td className="py-2 px-4 border break-words min-w-[80px]">
  //                         {config.status}
  //                       </td>
  //                       {hasParserType && (
  //                         <td className="py-2 px-4 border break-words min-w-[100px]">
  //                           {config.parser_type}
  //                         </td>
  //                       )}
  //                       <td className="py-2 px-4 border break-words min-w-[120px]">
  //                         {config.date_created
  //                           ? new Date(config.date_created).toLocaleDateString()
  //                           : "N/A"}
  //                       </td>
  //                       <td className="py-2 px-4 border break-words min-w-[120px]">
  //                         {config.date_updated
  //                           ? new Date(config.date_updated).toLocaleDateString()
  //                           : "N/A"}
  //                       </td>
  //                       <td className="py-2 px-4 border break-words min-w-[100px]">
  //                         {config.service_type ? config.service_type : "N/A"}
  //                       </td>
  //                       <td className="py-2 px-4 border min-w-[300px]">
  //                         <div className="text-xs bg-gray-50 p-2 rounded">
  //                           {parsedConfig && typeof parsedConfig === "object"
  //                             ? Object.entries(parsedConfig).map(
  //                                 ([key, value]) => (
  //                                   <div
  //                                     key={key}
  //                                     className="border-b py-1 last:border-b-0"
  //                                   >
  //                                     <div className="font-semibold text-gray-700 mb-1">
  //                                       {key}:
  //                                     </div>
  //                                     <div className="text-gray-600 text-xs leading-relaxed whitespace-nowrap">
  //                                       {String(value)}
  //                                     </div>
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

  // const renderLlmParserPromptTable = () => (
  //   <div className="w-full px-4">
  //     <div className="flex justify-between items-center mb-4">
  //       <h2 className="text-xl font-bold">LLM Parser Prompt</h2>

  //       <div className="flex justify-end">
  //         <div className="relative w-64">
  //           <input
  //             type="text"
  //             placeholder={`Search ${activeTab.replace(/_/g, " ")}`}
  //             value={searchQuery}
  //             onChange={handleSearchChange}
  //             className="border border-gray-300 rounded-md px-3 py-2 w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
  //           />
  //           {searchQuery && (
  //             <button
  //               type="button"
  //               onClick={() => setSearchQuery("")}
  //               className="absolute top-1/2 right-3 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
  //             >
  //               &#10005;
  //             </button>
  //           )}
  //         </div>
  //       </div>
  //     </div>
  //     {data.llm_parser_prompt && data.llm_parser_prompt.length > 0 ? (
  //       <>
  //         <div className="w-full overflow-x-auto max-h-96 border rounded-lg shadow-md">
  //           <table
  //             className="bg-white border border-gray-300 w-full"
  //             style={{ minWidth: "1100px" }}
  //           >
  //             {/* Table Headers */}
  //             <thead className="bg-gray-100 text-sm font-medium">
  //               <tr>
  //                 <th className="py-2 px-4 border text-center min-w-[80px]">
  //                   ID
  //                 </th>
  //                 <th className="py-2 px-4 border min-w-[300px]">Prompt</th>
  //                 <th className="py-2 px-4 border min-w-[150px]">Name</th>
  //                 <th className="py-2 px-4 border min-w-[120px]">DB Column</th>
  //                 <th className="py-2 px-4 border min-w-[120px]">
  //                   Column Type
  //                 </th>
  //                 <th className="py-2 px-4 border min-w-[100px]">Parser ID</th>
  //                 <th className="py-2 px-4 border min-w-[120px]">
  //                   Date Created
  //                 </th>
  //                 <th className="py-2 px-4 border min-w-[120px]">
  //                   Date Updated
  //                 </th>

  //                 {/* Dynamic Headers */}
  //                 {data.llm_parser_prompt[0] &&
  //                   Object.keys(data.llm_parser_prompt[0])
  //                     .filter(
  //                       (key) =>
  //                         ![
  //                           "id",
  //                           "prompt",
  //                           "name",
  //                           "db_column",
  //                           "column_type",
  //                           "parser_id",
  //                           "date_created",
  //                           "date_updated",
  //                         ].includes(key)
  //                     )
  //                     .map((key) => (
  //                       <th
  //                         key={key}
  //                         className="py-2 px-4 border min-w-[150px]"
  //                       >
  //                         {key
  //                           .replace(/_/g, " ")
  //                           .replace(/\b\w/g, (l) => l.toUpperCase())}
  //                       </th>
  //                     ))}
  //               </tr>
  //             </thead>

  //             <tbody className="text-sm">
  //               {data.llm_parser_prompt.map((prompt) => (
  //                 <tr key={prompt.id} className="hover:bg-gray-50">
  //                   <td className="py-2 px-4 border text-center break-all min-w-[80px]">
  //                     {prompt.id}
  //                   </td>
  //                   <td className="py-2 px-4 border min-w-[300px]">
  //                     <div className="text-xs bg-gray-50 p-2 rounded max-h-32 overflow-y-auto">
  //                       <pre className="whitespace-pre-wrap break-words text-xs leading-relaxed">
  //                         {prompt.prompt}
  //                       </pre>
  //                     </div>
  //                   </td>

  //                   {/* Name column - positioned before DB Column */}
  //                   <td className="py-2 px-4 border break-words min-w-[150px]">
  //                     <div className="break-words overflow-wrap-anywhere">
  //                       <span className="break-all">
  //                         {String(prompt.name || "N/A")}
  //                       </span>
  //                     </div>
  //                   </td>

  //                   <td className="py-2 px-4 border break-words min-w-[120px]">
  //                     {prompt.db_column}
  //                   </td>
  //                   <td className="py-2 px-4 border break-words min-w-[120px]">
  //                     {prompt.column_type}
  //                   </td>
  //                   <td className="py-2 px-4 border break-all min-w-[100px]">
  //                     {prompt.parser_id}
  //                   </td>
  //                   <td className="py-2 px-4 border break-words min-w-[120px]">
  //                     {prompt.date_created
  //                       ? new Date(prompt.date_created).toLocaleDateString()
  //                       : "N/A"}
  //                   </td>
  //                   <td className="py-2 px-4 border break-words min-w-[120px]">
  //                     {prompt.date_updated
  //                       ? new Date(prompt.date_updated).toLocaleDateString()
  //                       : "N/A"}
  //                   </td>

  //                   {/* Dynamic Columns */}
  //                   {Object.keys(prompt)
  //                     .filter(
  //                       (key) =>
  //                         ![
  //                           "id",
  //                           "prompt",
  //                           "name",
  //                           "db_column",
  //                           "column_type",
  //                           "parser_id",
  //                           "date_created",
  //                           "date_updated",
  //                         ].includes(key)
  //                     )
  //                     .map((key) => (
  //                       <td
  //                         key={key}
  //                         className="py-2 px-4 border min-w-[150px]"
  //                       >
  //                         <div className="break-words overflow-wrap-anywhere">
  //                           {typeof prompt[key] === "object" ? (
  //                             <div className="text-xs bg-gray-50 p-2 rounded break-words">
  //                               {JSON.stringify(prompt[key], null, 2)}
  //                             </div>
  //                           ) : (
  //                             <span className="break-all">
  //                               {String(prompt[key] || "N/A")}
  //                             </span>
  //                           )}
  //                         </div>
  //                       </td>
  //                     ))}
  //                 </tr>
  //               ))}
  //             </tbody>
  //           </table>
  //         </div>
  //         {renderPagination()}
  //       </>
  //     ) : (
  //       <p className="text-gray-500">No LLM parser prompts available.</p>
  //     )}
  //   </div>
  // );

  // // Render method for LLM Templates
  // const renderLlmTemplateListTable = () => (
  //   <div className="overflow-x-auto w-full">
  //     <div className="flex justify-between items-center">
  //       <h2 className="text-xl font-bold">LLM Templates</h2>

  //       <div className="mb-4 flex justify-end">
  //         <input
  //           type="text"
  //           placeholder={`Search ${activeTab.replace(/_/g, " ")}`}
  //           value={searchQuery}
  //           onChange={handleSearchChange}
  //           className="border border-gray-300 rounded-md px-3 py-2 w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
  //         />
  //       </div>
  //     </div>
  //     {data.llm_template_list && data.llm_template_list.length > 0 ? (
  //       <>
  //         <div className="overflow-x-auto max-h-96">
  //           <table className="table-auto bg-white border border-gray-300 w-full">
  //             <thead className="sticky top-0 bg-gray-200 text-sm">
  //               <tr>
  //                 <th className="py-2 px-4 border">ID</th>
  //                 <th className="py-2 px-4 border">Template Name</th>
  //                 <th className="py-2 px-4 border">Matching Text</th>
  //                 <th className="py-2 px-4 border">Template Prompt</th>
  //                 <th className="py-2 px-4 border">Parser ID</th>
  //                 <th className="py-2 px-4 border">Date Created</th>
  //                 <th className="py-2 px-4 border">Date Updated</th>
  //                 {/* Dynamic columns rendering remains the same */}
  //                 {data.llm_template_list[0] &&
  //                   Object.keys(data.llm_template_list[0])
  //                     .filter(
  //                       (key) =>
  //                         ![
  //                           "id",
  //                           "template_name",
  //                           "template_matching_text",
  //                           "template_prompt",
  //                           "parser_id",
  //                           "date_created",
  //                           "date_updated",
  //                         ].includes(key)
  //                     )
  //                     .map((key) => (
  //                       <th key={key} className="py-2 px-4 border">
  //                         {key
  //                           .replace(/_/g, " ")
  //                           .replace(/\b\w/g, (l) => l.toUpperCase())}
  //                       </th>
  //                     ))}
  //               </tr>
  //             </thead>
  //             <tbody className="overflow-y-auto">
  //               {data.llm_template_list.map((template) => (
  //                 <tr key={template.id} className="hover:bg-gray-50">
  //                   <td className="py-2 px-4 border whitespace-normal break-words">
  //                     {template.id}
  //                   </td>
  //                   <td className="py-2 px-4 border whitespace-normal break-words">
  //                     {template.template_name}
  //                   </td>
  //                   <td className="py-2 px-4 border whitespace-normal break-words">
  //                     {template.template_matching_text}
  //                   </td>
  //                   <td className="py-2 px-4 border">
  //                     <textarea
  //                       readOnly
  //                       className="w-full h-24 p-2 border border-gray-300 rounded resize-none bg-gray-100 whitespace-normal break-words"
  //                       value={template.template_prompt || "N/A"}
  //                     />
  //                   </td>
  //                   <td className="py-2 px-4 border whitespace-normal break-words">
  //                     {template.parser_id}
  //                   </td>
  //                   <td className="py-2 px-4 border whitespace-normal break-words">
  //                     {template.date_created
  //                       ? new Date(template.date_created).toLocaleDateString()
  //                       : "N/A"}
  //                   </td>
  //                   <td className="py-2 px-4 border whitespace-normal break-words">
  //                     {template.date_updated
  //                       ? new Date(template.date_updated).toLocaleDateString()
  //                       : "N/A"}
  //                   </td>
  //                   {/* Dynamic Columns */}
  //                   {Object.keys(template)
  //                     .filter(
  //                       (key) =>
  //                         ![
  //                           "id",
  //                           "template_name",
  //                           "template_matching_text",
  //                           "template_prompt",
  //                           "parser_id",
  //                           "date_created",
  //                           "date_updated",
  //                         ].includes(key)
  //                     )
  //                     .map((key) => (
  //                       <td
  //                         key={key}
  //                         className="py-2 px-4 border whitespace-normal break-words"
  //                       >
  //                         {typeof template[key] === "object"
  //                           ? JSON.stringify(template[key])
  //                           : String(template[key] || "N/A")}
  //                       </td>
  //                     ))}
  //                 </tr>
  //               ))}
  //             </tbody>
  //           </table>
  //         </div>
  //         {renderPagination()}
  //       </>
  //     ) : (
  //       <p className="text-gray-500">No LLM templates available.</p>
  //     )}
  //   </div>
  // );

  const renderParserConfigTable = () => {
    const hasParserType = data.parser_config?.some(
      (config) => config.parser_type
    );

    return (
      <div className="w-full px-6 py-4">
        {/* Header Section */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-md font-semibold text-gray-900 mb-1">
              Parser Configurations
            </h2>
            <p className="text-sm text-gray-600">
              Manage and configure your parser configuration
            </p>
          </div>

          <div className="flex justify-end">
            <div className="relative w-72">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg
                  className="h-4 w-4 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>
              <input
                type="text"
                placeholder={`Search ${activeTab.replace(/_/g, " ")}`}
                value={searchQuery}
                onChange={handleSearchChange}
                className="block w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-lg bg-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors duration-200"
                >
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              )}
            </div>
          </div>
        </div>

        {data.parser_config && data.parser_config.length > 0 ? (
          <>
            {/* Table Container */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <div className="max-h-[600px] overflow-y-auto">
                  <table
                    className="w-full divide-y divide-gray-200"
                    style={{ minWidth: "1300px" }}
                  >
                    {/* Enhanced Table Headers */}
                    <thead className="bg-gray-50 sticky top-0 z-10">
                      <tr>
                        <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200 min-w-[80px]">
                          ID
                        </th>
                        <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200 min-w-[180px]">
                          Name
                        </th>
                        <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200 min-w-[120px]">
                          Org ID
                        </th>
                        <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200 min-w-[100px]">
                          Status
                        </th>
                        {hasParserType && (
                          <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200 min-w-[120px]">
                            Parser Type
                          </th>
                        )}
                        <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200 min-w-[140px]">
                          Date Created
                        </th>
                        <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200 min-w-[140px]">
                          Date Updated
                        </th>
                        <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200 min-w-[120px]">
                          Service Type
                        </th>
                        <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider min-w-[300px]">
                          Config
                        </th>
                      </tr>
                    </thead>

                    {/* Enhanced Table Body */}
                    <tbody className="bg-white divide-y divide-gray-100">
                      {data.parser_config.map((config, rowIndex) => {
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
                          <tr
                            key={config.id}
                            className={`hover:bg-blue-50 transition-colors duration-150 ${
                              rowIndex % 2 === 0 ? "bg-white" : "bg-gray-50/50"
                            }`}
                          >
                            <td className="px-4 py-4 border-r border-gray-100 min-w-[80px]">
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                {config.id}
                              </span>
                            </td>
                            <td className="px-4 py-4 border-r border-gray-100 min-w-[180px]">
                              <div className="font-medium text-gray-900 break-words">
                                {config.name}
                              </div>
                            </td>
                            <td className="px-4 py-4 border-r border-gray-100 min-w-[120px]">
                              <span className="text-sm font-mono text-gray-700 break-all">
                                {config.org_id}
                              </span>
                            </td>
                            <td className="px-4 py-4 border-r border-gray-100 min-w-[100px]">
                              <span
                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${
                                  config.status?.toLowerCase() === "active"
                                    ? "bg-green-100 text-green-800"
                                    : config.status?.toLowerCase() ===
                                      "inactive"
                                    ? "bg-red-100 text-red-800"
                                    : "bg-gray-100 text-gray-800"
                                }`}
                              >
                                {config.status || "Unknown"}
                              </span>
                            </td>
                            {hasParserType && (
                              <td className="px-4 py-4 border-r border-gray-100 min-w-[120px]">
                                <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-purple-100 text-purple-800">
                                  {config.parser_type || "N/A"}
                                </span>
                              </td>
                            )}
                            <td className="px-4 py-4 border-r border-gray-100 min-w-[140px]">
                              <span className="text-sm text-gray-600">
                                {config.date_created
                                  ? new Date(
                                      config.date_created
                                    ).toLocaleDateString("en-US", {
                                      year: "numeric",
                                      month: "short",
                                      day: "numeric",
                                    })
                                  : "N/A"}
                              </span>
                            </td>
                            <td className="px-4 py-4 border-r border-gray-100 min-w-[140px]">
                              <span className="text-sm text-gray-600">
                                {config.date_updated
                                  ? new Date(
                                      config.date_updated
                                    ).toLocaleDateString("en-US", {
                                      year: "numeric",
                                      month: "short",
                                      day: "numeric",
                                    })
                                  : "N/A"}
                              </span>
                            </td>
                            <td className="px-4 py-4 border-r border-gray-100 min-w-[120px]">
                              <span
                                className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium ${
                                  config.service_type
                                    ? "bg-indigo-100 text-indigo-800"
                                    : "bg-gray-100 text-gray-500"
                                }`}
                              >
                                {config.service_type || "N/A"}
                              </span>
                            </td>
                            <td className="px-4 py-4 min-w-[300px]">
                              <div className="bg-gray-50 rounded-lg border border-gray-200 p-3 max-h-44 overflow-y-auto">
                                {parsedConfig &&
                                typeof parsedConfig === "object" ? (
                                  <div className="space-y-2">
                                    {Object.entries(parsedConfig).map(
                                      ([key, value]) => (
                                        <div
                                          key={key}
                                          className="flex flex-col space-y-1 pb-2 border-b border-gray-200 last:border-b-0 last:pb-0"
                                        >
                                          <div className="flex items-center space-x-2">
                                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-700">
                                              {key}
                                            </span>
                                          </div>
                                          <div className="text-xs text-gray-700 font-mono bg-white rounded px-2 py-1 border border-gray-200 break-all">
                                            {typeof value === "object"
                                              ? JSON.stringify(value, null, 2)
                                              : String(value)}
                                          </div>
                                        </div>
                                      )
                                    )}
                                  </div>
                                ) : (
                                  <div className="flex items-center space-x-2">
                                    <svg
                                      className="h-4 w-4 text-red-400"
                                      fill="none"
                                      stroke="currentColor"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
                                      />
                                    </svg>
                                    <span className="text-xs text-red-600 font-medium">
                                      Invalid JSON Configuration
                                    </span>
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            {renderPagination()}
          </>
        ) : (
          <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
            <svg
              className="mx-auto h-12 w-12 text-gray-400 mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1}
                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1}
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
            <p className="text-gray-500 text-lg">
              No parser configurations available.
            </p>
            <p className="text-gray-400 text-sm mt-2">
              Create your first parser configuration to get started.
            </p>
          </div>
        )}
      </div>
    );
  };
  const renderLlmParserPromptTable = () => (
    <div className="w-full px-6 py-4">
      {/* Header Section */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-md font-semibold text-gray-900 mb-1">
            LLM Parser Prompt
          </h2>
          <p className="text-sm text-gray-600">
            Manage and view your llm parser prompts
          </p>
        </div>

        <div className="flex justify-end">
          <div className="relative w-72">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg
                className="h-4 w-4 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
            <input
              type="text"
              placeholder={`Search ${activeTab.replace(/_/g, " ")}`}
              value={searchQuery}
              onChange={handleSearchChange}
              className="block w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-lg bg-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors duration-200"
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            )}
          </div>
        </div>
      </div>

      {data.llm_parser_prompt && data.llm_parser_prompt.length > 0 ? (
        <>
          {/* Table Container */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <div className="max-h-[600px] overflow-y-auto">
                <table
                  className="w-full divide-y divide-gray-200"
                  style={{ minWidth: "1200px" }}
                >
                  {/* Enhanced Table Headers */}
                  <thead className="bg-gray-50 sticky top-0 z-10">
                    <tr>
                      <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider min-w-[80px] border-r border-gray-200">
                        ID
                      </th>
                      <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider min-w-[320px] border-r border-gray-200">
                        Prompt
                      </th>
                      <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider min-w-[160px] border-r border-gray-200">
                        Name
                      </th>
                      <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider min-w-[140px] border-r border-gray-200">
                        DB Column
                      </th>
                      <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider min-w-[140px] border-r border-gray-200">
                        Column Type
                      </th>
                      <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider min-w-[120px] border-r border-gray-200">
                        Parser ID
                      </th>
                      <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider min-w-[140px] border-r border-gray-200">
                        Date Created
                      </th>
                      <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider min-w-[140px] border-r border-gray-200">
                        Date Updated
                      </th>

                      {/* Dynamic Headers */}
                      {data.llm_parser_prompt[0] &&
                        Object.keys(data.llm_parser_prompt[0])
                          .filter(
                            (key) =>
                              ![
                                "id",
                                "prompt",
                                "name",
                                "db_column",
                                "column_type",
                                "parser_id",
                                "date_created",
                                "date_updated",
                              ].includes(key)
                          )
                          .map((key, index, array) => (
                            <th
                              key={key}
                              className={`px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider min-w-[160px] ${
                                index < array.length - 1
                                  ? "border-r border-gray-200"
                                  : ""
                              }`}
                            >
                              {key
                                .replace(/_/g, " ")
                                .replace(/\b\w/g, (l) => l.toUpperCase())}
                            </th>
                          ))}
                    </tr>
                  </thead>

                  {/* Enhanced Table Body */}
                  <tbody className="bg-white divide-y divide-gray-100">
                    {data.llm_parser_prompt.map((prompt, rowIndex) => (
                      <tr
                        key={prompt.id}
                        className={`hover:bg-blue-50 transition-colors duration-150 ${
                          rowIndex % 2 === 0 ? "bg-white" : "bg-gray-50/50"
                        }`}
                      >
                        <td className="px-4 py-4 text-sm font-medium text-gray-900 min-w-[80px] border-r border-gray-100">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            {prompt.id}
                          </span>
                        </td>
                        <td className="px-4 py-4 min-w-[320px] border-r border-gray-100">
                          <div className="bg-gray-50 rounded-lg p-3 border border-gray-200 max-h-36 overflow-y-auto">
                            <pre className="whitespace-pre-wrap break-words text-xs leading-relaxed text-gray-700 font-mono">
                              {prompt.prompt}
                            </pre>
                          </div>
                        </td>

                        <td className="px-4 py-4 min-w-[160px] border-r border-gray-100">
                          <div className="break-words overflow-wrap-anywhere">
                            <span className="text-sm text-gray-900 font-medium">
                              {String(prompt.name || "N/A")}
                            </span>
                          </div>
                        </td>

                        <td className="px-4 py-4 text-sm text-gray-700 min-w-[140px] border-r border-gray-100">
                          <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-green-100 text-green-800">
                            {prompt.db_column}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-700 min-w-[140px] border-r border-gray-100">
                          <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-purple-100 text-purple-800">
                            {prompt.column_type}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-900 font-mono min-w-[120px] border-r border-gray-100">
                          {prompt.parser_id}
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-600 min-w-[140px] border-r border-gray-100">
                          {prompt.date_created
                            ? new Date(prompt.date_created).toLocaleDateString(
                                "en-US",
                                {
                                  year: "numeric",
                                  month: "short",
                                  day: "numeric",
                                }
                              )
                            : "N/A"}
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-600 min-w-[140px] border-r border-gray-100">
                          {prompt.date_updated
                            ? new Date(prompt.date_updated).toLocaleDateString(
                                "en-US",
                                {
                                  year: "numeric",
                                  month: "short",
                                  day: "numeric",
                                }
                              )
                            : "N/A"}
                        </td>

                        {/* Dynamic Columns */}
                        {Object.keys(prompt)
                          .filter(
                            (key) =>
                              ![
                                "id",
                                "prompt",
                                "name",
                                "db_column",
                                "column_type",
                                "parser_id",
                                "date_created",
                                "date_updated",
                              ].includes(key)
                          )
                          .map((key, index, array) => (
                            <td
                              key={key}
                              className={`px-4 py-4 text-sm min-w-[160px] ${
                                index < array.length - 1
                                  ? "border-r border-gray-100"
                                  : ""
                              }`}
                            >
                              <div className="break-words overflow-wrap-anywhere">
                                {typeof prompt[key] === "object" ? (
                                  <div className="bg-gray-50 rounded-md p-2 border border-gray-200 text-xs font-mono text-gray-700">
                                    <pre className="whitespace-pre-wrap">
                                      {JSON.stringify(prompt[key], null, 2)}
                                    </pre>
                                  </div>
                                ) : (
                                  <span className="text-gray-900">
                                    {String(prompt[key] || "N/A")}
                                  </span>
                                )}
                              </div>
                            </td>
                          ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          {renderPagination()}
        </>
      ) : (
        <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
          <svg
            className="mx-auto h-12 w-12 text-gray-400 mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <p className="text-gray-500 text-lg">
            No LLM parser prompts available.
          </p>
        </div>
      )}
    </div>
  );

  // Enhanced LLM Templates Table
  const renderLlmTemplateListTable = () => (
    <div className="w-full px-6 py-4">
      {/* Header Section */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-md font-semibold text-gray-900 mb-1">
            LLM Templates
          </h2>
          <p className="text-sm text-gray-600">
            Manage and view your template configurations
          </p>
        </div>

        <div className="flex justify-end">
          <div className="relative w-72">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg
                className="h-4 w-4 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
            <input
              type="text"
              placeholder={`Search ${activeTab.replace(/_/g, " ")}`}
              value={searchQuery}
              onChange={handleSearchChange}
              className="block w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg bg-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
            />
          </div>
        </div>
      </div>

      {data.llm_template_list && data.llm_template_list.length > 0 ? (
        <>
          {/* Table Container */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <div className="max-h-[600px] overflow-y-auto">
                <table className="w-full divide-y divide-gray-200 min-w-[1400px]">
                  {/* Enhanced Headers */}
                  <thead className="bg-gray-50 sticky top-0 z-10">
                    <tr>
                      <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200 min-w-[80px]">
                        ID
                      </th>
                      <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200 min-w-[180px]">
                        Template Name
                      </th>
                      <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200 min-w-[200px]">
                        Matching Text
                      </th>
                      <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200 min-w-[300px]">
                        Template Prompt
                      </th>
                      <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200 min-w-[120px]">
                        Parser ID
                      </th>
                      <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200 min-w-[140px]">
                        Date Created
                      </th>
                      <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200 min-w-[140px]">
                        Date Updated
                      </th>
                      {/* Dynamic columns */}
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
                          .map((key, index, array) => (
                            <th
                              key={key}
                              className={`px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider min-w-[160px] ${
                                index < array.length - 1
                                  ? "border-r border-gray-200"
                                  : ""
                              }`}
                            >
                              {key
                                .replace(/_/g, " ")
                                .replace(/\b\w/g, (l) => l.toUpperCase())}
                            </th>
                          ))}
                    </tr>
                  </thead>

                  {/* Enhanced Body */}
                  <tbody className="bg-white divide-y divide-gray-100">
                    {data.llm_template_list.map((template, rowIndex) => (
                      <tr
                        key={template.id}
                        className={`hover:bg-blue-50 transition-colors duration-150 ${
                          rowIndex % 2 === 0 ? "bg-white" : "bg-gray-50/50"
                        }`}
                      >
                        <td className="px-4 py-4 border-r border-gray-100 min-w-[80px]">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            {template.id}
                          </span>
                        </td>
                        <td className="px-4 py-4 border-r border-gray-100 min-w-[180px]">
                          <div className="font-medium text-gray-900 break-words">
                            {template.template_name}
                          </div>
                        </td>
                        <td className="px-4 py-4 border-r border-gray-100 min-w-[200px]">
                          <div className="text-sm text-gray-700 break-words">
                            {template.template_matching_text}
                          </div>
                        </td>
                        <td className="px-4 py-4 border-r border-gray-100 min-w-[300px]">
                          <div className="bg-gray-50 rounded-lg border border-gray-200 p-3">
                            <textarea
                              readOnly
                              className="w-full h-24 text-xs bg-transparent border-none resize-none focus:outline-none text-gray-700 font-mono leading-relaxed"
                              value={template.template_prompt || "N/A"}
                            />
                          </div>
                        </td>
                        <td className="px-4 py-4 border-r border-gray-100 min-w-[120px]">
                          <span className="text-sm font-mono text-gray-900">
                            {template.parser_id}
                          </span>
                        </td>
                        <td className="px-4 py-4 border-r border-gray-100 min-w-[140px]">
                          <span className="text-sm text-gray-600">
                            {template.date_created
                              ? new Date(
                                  template.date_created
                                ).toLocaleDateString("en-US", {
                                  year: "numeric",
                                  month: "short",
                                  day: "numeric",
                                })
                              : "N/A"}
                          </span>
                        </td>
                        <td className="px-4 py-4 border-r border-gray-100 min-w-[140px]">
                          <span className="text-sm text-gray-600">
                            {template.date_updated
                              ? new Date(
                                  template.date_updated
                                ).toLocaleDateString("en-US", {
                                  year: "numeric",
                                  month: "short",
                                  day: "numeric",
                                })
                              : "N/A"}
                          </span>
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
                          .map((key, index, array) => (
                            <td
                              key={key}
                              className={`px-4 py-4 text-sm min-w-[160px] ${
                                index < array.length - 1
                                  ? "border-r border-gray-100"
                                  : ""
                              }`}
                            >
                              <div className="break-words overflow-wrap-anywhere">
                                {typeof template[key] === "object" ? (
                                  <div className="bg-gray-50 rounded-md p-2 border border-gray-200 text-xs font-mono text-gray-700">
                                    <pre className="whitespace-pre-wrap">
                                      {JSON.stringify(template[key], null, 2)}
                                    </pre>
                                  </div>
                                ) : (
                                  <span className="text-gray-900">
                                    {String(template[key] || "N/A")}
                                  </span>
                                )}
                              </div>
                            </td>
                          ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          {renderPagination()}
        </>
      ) : (
        <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-300">
          <svg
            className="mx-auto h-12 w-12 text-gray-400 mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <p className="text-gray-500 text-lg">No LLM templates available.</p>
        </div>
      )}
    </div>
  );
  return (
    <div className="container mx-auto px-4 py-1">
      <div className="">
        {/* Title */}
        <div className="flex justify-center mb-10">
          <h1 className="text-lg font-semibold">Stage Database Information</h1>
        </div>

        {/* Tab Navigation */}
        <div className="flex justify-center space-x-4 border-b border-gray-300 mb-6 text-black">
          <button
            className={`py-2 px-6 text-md transition-all duration-200 border-b-2 ${
              activeTab === "parser_config"
                ? "bg-blue-500 text-white border-blue-500 font-semibold"
                : "border-transparent text-gray-600 hover:text-blue-500 hover:border-blue-500"
            }`}
            onClick={() => handleTabChange("parser_config")}
          >
            Parser Configurations
          </button>
          <button
            className={`py-2 px-6 text-md transition-all duration-200 border-b-2 ${
              activeTab === "llm_template_list"
                ? "bg-blue-500 text-white border-blue-500 font-semibold"
                : "border-transparent text-gray-600 hover:text-blue-500 hover:border-blue-500"
            }`}
            onClick={() => handleTabChange("llm_template_list")}
          >
            LLM Templates
          </button>
          <button
            className={`py-2 px-6 text-md transition-all duration-200 border-b-2 ${
              activeTab === "llm_parser_prompt"
                ? "bg-blue-500 text-white border-blue-500 font-semibold"
                : "border-transparent text-gray-600 hover:text-blue-500 hover:border-blue-500"
            }`}
            onClick={() => handleTabChange("llm_parser_prompt")}
          >
            LLM Parser Prompts
          </button>
        </div>

        {/* Tab Content */}
        <div className="overflow-x-auto">
          {activeTab === "parser_config" && renderParserConfigTable()}
          {activeTab === "llm_template_list" && renderLlmTemplateListTable()}
          {activeTab === "llm_parser_prompt" && renderLlmParserPromptTable()}
        </div>
      </div>
    </div>
  );
};

export default ParsersTableInfo;
