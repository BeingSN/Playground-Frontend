import { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate, useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import { useDebounce } from "../customHook/useDebounce";
import { DeleteConfirmationModal } from "./Modals/DeleteConfirmationModal";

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
    browser_prompts: [],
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

  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [updateFormData, setUpdateFormData] = useState({
    template_name: "",
    template_matching_text: "",
  });
  const [selectedConfig, setSelectedConfig] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState({
    isOpen: false,
    id: null,
  });

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedPrompt, setSelectedPrompt] = useState(null);

  const fetchData = async () => {
    const defaultSortBy = "id";
    const defaultSortOrder = "asc";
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
        setTimeout(() => {
          toast.success(`${response?.data?.message}`, {
            className:
              "bg-white text-green-600 border border-green-300 shadow-md",
            position: "top-right",
            autoClose: 3000,
            theme: "light",
            icon: "✅",
          });
        }, 2000);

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

  useEffect(
    () => {
      fetchData();
    },
    // eslint-disable-next-line
    [
      activeTab,
      pagination.currentPage,
      pagination.limit,
      debouncedSearchQuery,
      navigate,
      API_BASE_URL,
    ]
  );

  const handleTabChange = (tabName) => {
    setActiveTab(tabName);
    setPagination((prev) => ({
      ...prev,
      currentPage: 1, // Reset to first page when changing tabs
    }));
    setSearchQuery(""); // Clear search query when changing tabs

    // Update URL immediately
    const urlParams = new URLSearchParams();
    urlParams.set("table", tabName);
    urlParams.set("page", "1");
    urlParams.set("limit", pagination.limit.toString());
    urlParams.set("sortBy", "id");
    urlParams.set("sortOrder", "asc");
    navigate(`?${urlParams.toString()}`, { replace: true });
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

  //tables
  const renderParserConfigTable = () => {
    const API_BASE_URL =
      window._env_?.REACT_APP_API_PARSER_AUTOMATION_ENDPOINT ||
      process.env.REACT_APP_API_PARSER_AUTOMATION_ENDPOINT;

    const hasParserType = data.parser_config?.some(
      (config) => config.parser_type
    );

    // Handle delete operation
    const handleDeleteConfig = async (configId) => {
      setConfirmDelete({ isOpen: true, id: configId });
    };

    const confirmDeleteHandler = async () => {
      const configId = confirmDelete.id;
      setIsLoading(true);
      setConfirmDelete({ isOpen: false, id: null });

      try {
        const response = await fetch(`${API_BASE_URL}/delete-stagedbData`, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            tableName: "parser_config",
            id: configId,
          }),
        });

        if (response.ok) {
          toast.success("Configuration deleted successfully!");
          await fetchData();
        } else {
          throw new Error("Failed to delete configuration");
        }
      } catch (error) {
        console.error("Delete error:", error);
        toast.error("Failed to delete configuration.");
      } finally {
        setIsLoading(false);
      }
    };

    // Handle edit modal open
    const handleEditConfig = (config) => {
      let parsedConfig;
      try {
        parsedConfig =
          typeof config.config === "string"
            ? JSON.parse(config.config)
            : config.config;
      } catch (error) {
        console.error("Error parsing config:", error);
        parsedConfig = {};
      }

      setSelectedConfig(config);
      setUpdateFormData({
        name: config.name || "",
        table: parsedConfig.table || "",
        fileNameColumn: parsedConfig.fileNameColumn || "",
        originalConfig: parsedConfig,
      });
      setEditModalOpen(true);
    };

    // Handle update form change
    const handleUpdateFormChange = (field, value) => {
      setUpdateFormData((prev) => ({
        ...prev,
        [field]: value,
      }));
    };

    // Handle update submission
    const handleUpdateSubmit = async () => {
      if (!selectedConfig) return;

      setIsLoading(true);
      try {
        // Create updated config object
        const updatedConfig = {
          ...updateFormData.originalConfig,
          table: updateFormData.table,
          fileNameColumn: updateFormData.fileNameColumn,
        };

        const response = await fetch(`${API_BASE_URL}/update-stagedbData`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            tableName: "parser_config",
            id: selectedConfig.id,
            updates: {
              name: updateFormData.name,
              config: JSON.stringify(updatedConfig),
            },
          }),
        });

        if (response.ok) {
          toast.success("Configuration updated successfully!");
          setEditModalOpen(false);
          setSelectedConfig(null);
          await fetchData();
        } else {
          throw new Error("Failed to update configuration");
        }
      } catch (error) {
        console.error("Update error:", error);
        toast.error("Failed to update configuration.");
      } finally {
        setIsLoading(false);
      }
    };

    // Close modal
    const closeModal = () => {
      setEditModalOpen(false);
      setSelectedConfig(null);
      setUpdateFormData({
        name: "",
        table: "",
        fileNameColumn: "",
        originalConfig: {},
      });
    };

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
                    style={{ minWidth: "1500px" }}
                  >
                    {/* Enhanced Table Headers */}
                    <thead className="bg-gray-200 sticky top-0 z-10">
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
                        <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200 min-w-[300px]">
                          Config
                        </th>
                        <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider min-w-[200px]">
                          Actions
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
                            <td className="px-4 py-4 border-r border-gray-100 min-w-[300px]">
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
                            {/* Actions Column */}
                            <td className="px-4 py-4 min-w-[200px]">
                              <div className="flex space-x-2">
                                <button
                                  onClick={() => handleEditConfig(config)}
                                  disabled={isLoading}
                                  className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                                >
                                  <svg
                                    className="w-3 h-3 mr-1"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                                    />
                                  </svg>
                                  Update
                                </button>
                                <button
                                  onClick={() => handleDeleteConfig(config.id)}
                                  disabled={isLoading}
                                  className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                                >
                                  <svg
                                    className="w-3 h-3 mr-1"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                    />
                                  </svg>
                                  Delete
                                </button>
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

        {/* Delete Confirmation Modal */}
        <DeleteConfirmationModal
          isOpen={confirmDelete.isOpen}
          title="Confirm Deletion"
          message="Are you sure you want to delete this configuration? This action cannot be undone."
          onCancel={() => setConfirmDelete({ isOpen: false, id: null })}
          onConfirm={confirmDeleteHandler}
        />

        {/* Update Modal */}
        {editModalOpen && selectedConfig && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center">
            <div className="relative bg-white rounded-lg shadow-xl max-w-6xl w-full mx-4 max-h-[90vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">
                  Update Configuration - ID: {selectedConfig.id}
                </h3>
                <button
                  onClick={closeModal}
                  className="text-gray-400 hover:text-gray-600 focus:outline-none"
                >
                  <svg
                    className="w-6 h-6"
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
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-6">
                {/* Editable Fields Section */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Name Field */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Name *
                    </label>
                    <input
                      type="text"
                      value={updateFormData.name}
                      onChange={(e) =>
                        handleUpdateFormChange("name", e.target.value)
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter configuration name"
                    />
                  </div>

                  {/* Table Field */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Table *
                    </label>
                    <input
                      type="text"
                      value={updateFormData.table || ""}
                      onChange={(e) =>
                        handleUpdateFormChange("table", e.target.value)
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter table name"
                    />
                  </div>

                  {/* File Name Column Field */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      File Name Column *
                    </label>
                    <input
                      type="text"
                      value={updateFormData.fileNameColumn}
                      onChange={(e) =>
                        handleUpdateFormChange("fileNameColumn", e.target.value)
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter file name column"
                    />
                  </div>
                </div>

                {/* Read-only Config Display */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Current Configuration (Read-only)
                  </label>
                  <div className="bg-gray-50 rounded-lg border border-gray-200 p-4 max-h-60 overflow-y-auto">
                    {updateFormData.originalConfig &&
                    Object.keys(updateFormData.originalConfig).length > 0 ? (
                      <div className="space-y-3">
                        {Object.entries(updateFormData.originalConfig).map(
                          ([key, value]) => (
                            <div key={key} className="flex flex-col space-y-1">
                              <div className="flex items-center space-x-2">
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${"bg-blue-100 text-blue-700"}`}
                                >
                                  {key}
                                  {(key === "table" ||
                                    key === "fileNameColumn") && (
                                    <span className="ml-1 text-xs">
                                      (Editable)
                                    </span>
                                  )}
                                </span>
                              </div>
                              <div className="text-sm text-gray-700 font-mono bg-white rounded px-3 py-2 border border-gray-200">
                                {typeof value === "object"
                                  ? JSON.stringify(value, null, 2)
                                  : String(value)}
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    ) : (
                      <p className="text-gray-500 text-sm">
                        No configuration data available
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end px-6 py-4 border-t border-gray-200 space-x-3">
                <button
                  onClick={closeModal}
                  disabled={isLoading}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateSubmit}
                  disabled={
                    isLoading ||
                    !updateFormData.name.trim() ||
                    !updateFormData.table.trim() ||
                    !updateFormData.fileNameColumn.trim()
                  }
                  className="px-4 py-2 border border-transparent rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                >
                  {isLoading && (
                    <svg
                      className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                  )}
                  {isLoading ? "Updating..." : "Update Configuration"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderLlmParserPromptTable = () => {
    const API_BASE_URL =
      window._env_?.REACT_APP_API_PARSER_AUTOMATION_ENDPOINT ||
      process.env.REACT_APP_API_PARSER_AUTOMATION_ENDPOINT;

    // Handle delete operation
    const handleDeletePrompt = async (promptId) => {
      setConfirmDelete({ isOpen: true, id: promptId });
    };

    const confirmDeleteHandler = async () => {
      const promptId = confirmDelete.id;
      setIsLoading(true);
      setConfirmDelete({ isOpen: false, id: null });

      try {
        const response = await fetch(`${API_BASE_URL}/delete-stagedbData`, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            tableName: "llm_parser_prompt",
            id: promptId,
          }),
        });

        if (response.ok) {
          toast.success("Prompt deleted successfully!");
          // setModalInfo({
          //   isOpen: true,
          //   title: "Success",
          //   message: "The prompt was deleted successfully.",
          // });
          await fetchData();
        } else {
          throw new Error("Failed to delete prompt");
        }
      } catch (error) {
        console.error("Delete error:", error);
        toast.error("Failed to delete prompt.");
        // setModalInfo({
        //   isOpen: true,
        //   title: "Error",
        //   message: "Something went wrong while deleting the prompt.",
        // });
      } finally {
        setIsLoading(false);
      }
    };

    // Handle edit modal open
    const handleEditPrompt = (prompt) => {
      setSelectedPrompt(prompt);
      setUpdateFormData({
        prompt: prompt.prompt || "",
        name: prompt.name || "",
        db_column: prompt.db_column || "",
      });
      setEditModalOpen(true);
    };

    // Handle update form change
    const handleUpdateFormChange = (field, value) => {
      setUpdateFormData((prev) => ({
        ...prev,
        [field]: value,
      }));
    };

    // Handle update submission
    const handleUpdateSubmit = async () => {
      if (!selectedPrompt) return;

      setIsLoading(true);
      try {
        const response = await fetch(`${API_BASE_URL}/update-stagedbData`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            tableName: "llm_parser_prompt",
            id: selectedPrompt.id,
            updates: {
              prompt: updateFormData.prompt,
              name: updateFormData.name,
              db_column: updateFormData.db_column,
            },
          }),
        });

        if (response.ok) {
          toast.success("Prompt updated successfully!");
          // setModalInfo({
          //   isOpen: true,
          //   title: "Success",
          //   message: "The prompt has been updated successfully!",
          // });
          setEditModalOpen(false);
          setSelectedPrompt(null);
          await fetchData();
        } else {
          throw new Error("Failed to update prompt");
        }
      } catch (error) {
        console.error("Update error:", error);
        toast.error("Failed to update prompt.");
        // setModalInfo({
        //   isOpen: true,
        //   title: "Error",
        //   message:
        //     "Something went wrong while updating the prompt. Please try again.",
        // });
      } finally {
        setIsLoading(false);
      }
    };

    // Close modal
    const closeModal = () => {
      setEditModalOpen(false);
      setSelectedPrompt(null);
      setUpdateFormData({
        prompt: "",
        name: "",
        db_column: "",
      });
    };

    // Format date helper function
    const formatDate = (dateString) => {
      if (!dateString) return "N/A";
      try {
        return new Date(dateString).toLocaleDateString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
      } catch (error) {
        return "Invalid Date";
      }
    };

    return (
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
                className="block w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg bg-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
              />
            </div>
          </div>
        </div>

        {data.llm_parser_prompt && data.llm_parser_prompt.length > 0 ? (
          <>
            {/* Table Container */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <div className="max-h-[600px] overflow-y-auto">
                  <table className="w-full divide-y divide-gray-200 min-w-[1800px]">
                    {/* Enhanced Headers */}
                    <thead className="bg-gray-200 sticky top-0 z-10">
                      <tr>
                        <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200 min-w-[80px]">
                          ID
                        </th>
                        <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200 min-w-[150px]">
                          Name
                        </th>

                        <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200 min-w-[300px]">
                          Prompt
                        </th>

                        <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200 min-w-[150px]">
                          DB Column
                        </th>
                        <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200 min-w-[120px]">
                          Column Type
                        </th>
                        <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200 min-w-[100px]">
                          Parser ID
                        </th>
                        <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200 min-w-[140px]">
                          Date Created
                        </th>
                        <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200 min-w-[140px]">
                          Date Updated
                        </th>
                        <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200 min-w-[110px]">
                          Prompt Order
                        </th>
                        <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200 min-w-[110px]">
                          Value Type
                        </th>
                        <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-r border-gray-200 min-w-[130px]">
                          Mandatory Value
                        </th>
                        <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider min-w-[200px]">
                          Actions
                        </th>
                      </tr>
                    </thead>

                    {/* Enhanced Body */}
                    <tbody className="bg-white divide-y divide-gray-100">
                      {data.llm_parser_prompt.map((prompt, rowIndex) => (
                        <tr
                          key={prompt.id}
                          className={`hover:bg-blue-50 transition-colors duration-150 ${
                            rowIndex % 2 === 0 ? "bg-white" : "bg-gray-50/50"
                          }`}
                        >
                          <td className="px-4 py-4 border-r border-gray-100 min-w-[80px]">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                              {prompt.id}
                            </span>
                          </td>
                          <td className="px-4 py-4 border-r border-gray-100 min-w-[150px]">
                            <div className="font-medium text-gray-900 break-words">
                              {prompt.name || "N/A"}
                            </div>
                          </td>

                          <td className="px-4 py-4 border-r border-gray-100 min-w-[300px]">
                            <div className="bg-gray-50 rounded-lg border border-gray-200 p-3">
                              <textarea
                                readOnly
                                className="w-full h-24 text-xs bg-transparent border-none resize-none focus:outline-none text-gray-700 font-mono leading-relaxed"
                                value={prompt.prompt || "N/A"}
                              />
                            </div>
                          </td>

                          <td className="px-4 py-4 border-r border-gray-100 min-w-[150px]">
                            <span className="text-sm font-mono text-gray-900">
                              {prompt.db_column || "N/A"}
                            </span>
                          </td>
                          <td className="px-4 py-4 border-r border-gray-100 min-w-[120px]">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              {prompt.column_type || "N/A"}
                            </span>
                          </td>
                          <td className="px-4 py-4 border-r border-gray-100 min-w-[100px]">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                              {prompt.parser_id || "N/A"}
                            </span>
                          </td>
                          <td className="px-4 py-4 border-r border-gray-100 min-w-[140px]">
                            <span className="text-xs text-gray-600">
                              {formatDate(prompt.date_created)}
                            </span>
                          </td>
                          <td className="px-4 py-4 border-r border-gray-100 min-w-[140px]">
                            <span className="text-xs text-gray-600">
                              {formatDate(prompt.date_updated)}
                            </span>
                          </td>
                          <td className="px-4 py-4 border-r border-gray-100 min-w-[110px]">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium  text-gray-800">
                              {prompt.prompt_order !== undefined
                                ? prompt.prompt_order
                                : "N/A"}
                            </span>
                          </td>
                          <td className="px-4 py-4 border-r border-gray-100 min-w-[110px]">
                            <span className="inline-flex items-center justify-center px-3.5 py-1 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800 leading-none">
                              {prompt.value_type || "N/A"}
                            </span>
                          </td>

                          <td className="px-4 py-4 border-r border-gray-100 min-w-[130px]">
                            {(() => {
                              const mandatoryValue = prompt.mandatory_value;

                              // Handle null/undefined case
                              if (
                                !mandatoryValue &&
                                mandatoryValue !== false &&
                                mandatoryValue !== 0
                              ) {
                                return (
                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                    N/A
                                  </span>
                                );
                              }

                              // Convert to string and check if it contains comma (multiple values)
                              const valueStr = String(mandatoryValue).trim();
                              const hasMultipleValues = valueStr.includes(",");

                              if (hasMultipleValues) {
                                // Multiple values - use blue background
                                return (
                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-sky-200 text-gray-800">
                                    {mandatoryValue}
                                  </span>
                                );
                              } else {
                                // Single value - check if it's true/false
                                const lowerValue = valueStr.toLowerCase();
                                if (lowerValue === "true") {
                                  return (
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-200 text-gray-800">
                                      {mandatoryValue}
                                    </span>
                                  );
                                } else if (lowerValue === "false") {
                                  return (
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-gray-800">
                                      {mandatoryValue}
                                    </span>
                                  );
                                } else {
                                  // Other single values
                                  return (
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-gray-800">
                                      {valueStr}
                                    </span>
                                  );
                                }
                              }
                            })()}
                          </td>

                          {/* Actions Column */}
                          <td className="px-4 py-4 min-w-[200px]">
                            <div className="flex space-x-2">
                              <button
                                onClick={() => handleEditPrompt(prompt)}
                                disabled={isLoading}
                                className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                              >
                                <svg
                                  className="w-3 h-3 mr-1"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                                  />
                                </svg>
                                Update
                              </button>
                              <button
                                onClick={() => handleDeletePrompt(prompt.id)}
                                disabled={isLoading}
                                className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                              >
                                <svg
                                  className="w-3 h-3 mr-1"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                  />
                                </svg>
                                Delete
                              </button>
                            </div>
                          </td>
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

        {/* Delete Confirmation Modal */}
        <DeleteConfirmationModal
          isOpen={confirmDelete.isOpen}
          title="Confirm Deletion"
          message="Are you sure you want to delete this prompt? This action cannot be undone."
          onCancel={() => setConfirmDelete({ isOpen: false, id: null })}
          onConfirm={confirmDeleteHandler}
        />

        {/* Update Modal - Only editable fields: Prompt, Name, DB Column */}
        {editModalOpen && selectedPrompt && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center">
            <div className="relative bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">
                  Update Prompt - ID: {selectedPrompt.id}
                </h3>
                <button
                  onClick={closeModal}
                  className="text-gray-400 hover:text-gray-600 focus:outline-none"
                >
                  <svg
                    className="w-6 h-6"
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
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Read-only ID Field */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      ID
                    </label>
                    <input
                      type="text"
                      value={selectedPrompt.id}
                      readOnly
                      className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-500 cursor-not-allowed"
                    />
                  </div>

                  {/* Editable Name Field */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Name *
                    </label>
                    <input
                      type="text"
                      value={updateFormData.name}
                      onChange={(e) =>
                        handleUpdateFormChange("name", e.target.value)
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter name"
                    />
                  </div>

                  {/* Editable DB Column Field */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      DB Column *
                    </label>
                    <input
                      type="text"
                      value={updateFormData.db_column}
                      onChange={(e) =>
                        handleUpdateFormChange("db_column", e.target.value)
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter DB column"
                    />
                  </div>
                </div>

                {/* Editable Prompt Field - Full Width */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Prompt *
                  </label>
                  <textarea
                    value={updateFormData.prompt}
                    onChange={(e) =>
                      handleUpdateFormChange("prompt", e.target.value)
                    }
                    rows={6}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
                    placeholder="Enter prompt"
                  />
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end px-6 py-4 border-t border-gray-200 space-x-3">
                <button
                  onClick={closeModal}
                  disabled={isLoading}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateSubmit}
                  disabled={
                    isLoading ||
                    !updateFormData.name.trim() ||
                    !updateFormData.db_column.trim() ||
                    !updateFormData.prompt.trim()
                  }
                  className="px-4 py-2 border border-transparent rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                >
                  {isLoading && (
                    <svg
                      className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                  )}
                  {isLoading ? "Updating..." : "Update Prompt"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderLlmTemplateListTable = () => {
    const API_BASE_URL =
      window._env_?.REACT_APP_API_PARSER_AUTOMATION_ENDPOINT ||
      process.env.REACT_APP_API_PARSER_AUTOMATION_ENDPOINT;

    const handleDelete = async (templateId) => {
      setConfirmDelete({ isOpen: true, templateId });
    };

    const confirmDeleteHandler = async () => {
      const templateId = confirmDelete.templateId;
      setIsLoading(true);
      setConfirmDelete({ isOpen: false, templateId: null });

      try {
        const response = await fetch(`${API_BASE_URL}/delete-stagedbData`, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            tableName: "llm_template_list",
            id: templateId,
          }),
        });

        if (response.ok) {
          toast.success("Template deleted successfully!");
          // setModalInfo({
          //   isOpen: true,
          //   title: "Success",
          //   message: "The template was deleted successfully.",
          // });
          await fetchData();
        } else {
          throw new Error("Failed to delete template");
        }
      } catch (error) {
        console.error("Delete error:", error);
        toast.error("Failed to delete template.");
        // setModalInfo({
        //   isOpen: true,
        //   title: "Error",
        //   message: "Something went wrong while deleting the template.",
        // });
      } finally {
        setIsLoading(false);
      }
    };

    // Handle update modal open
    const handleUpdateClick = (template) => {
      setSelectedTemplate(template);
      setUpdateFormData({
        template_name: template.template_name || "",
        template_matching_text: template.template_matching_text || "",
      });
      setIsUpdateModalOpen(true);
    };

    // Handle update form change
    const handleUpdateFormChange = (field, value) => {
      setUpdateFormData((prev) => ({
        ...prev,
        [field]: value,
      }));
    };

    // Handle update submission
    const handleUpdateSubmit = async () => {
      if (!selectedTemplate) return;

      setIsLoading(true);
      try {
        const response = await fetch(`${API_BASE_URL}/update-stagedbData`, {
          method: "put",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            tableName: "llm_template_list",
            id: selectedTemplate.id,
            updates: {
              template_name: updateFormData.template_name,
              template_matching_text: updateFormData.template_matching_text,
            },
          }),
        });

        if (response.ok) {
          toast.success("Template updated successfully!");
          // setModalInfo({
          //   isOpen: true,
          //   title: "Success",
          //   message: "The template has been updated successfully!",
          // });
          setIsUpdateModalOpen(false);
          setSelectedTemplate(null);
          await fetchData();
        } else {
          throw new Error("Failed to update template");
        }
      } catch (error) {
        console.error("Update error:", error);
        toast.error("Failed to update template.");
        // setModalInfo({
        //   isOpen: true,
        //   title: "Error",
        //   message:
        //     "Something went wrong while updating the template. Please try again.",
        // });
      } finally {
        setIsLoading(false);
      }
    };

    // Close modal
    const closeModal = () => {
      setIsUpdateModalOpen(false);
      setSelectedTemplate(null);
      setUpdateFormData({
        template_name: "",
        template_matching_text: "",
      });
    };

    return (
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
                  <table className="w-full divide-y divide-gray-200 min-w-[1600px]">
                    {/* Enhanced Headers */}
                    <thead className="bg-gray-200 sticky top-0 z-10">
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
                        {/* Actions Column */}
                        <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider min-w-[200px]">
                          Actions
                        </th>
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
                          {/* Actions Column */}
                          <td className="px-4 py-4 min-w-[200px]">
                            <div className="flex space-x-2">
                              <button
                                onClick={() => handleUpdateClick(template)}
                                disabled={isLoading}
                                className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                              >
                                <svg
                                  className="w-3 h-3 mr-1"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                                  />
                                </svg>
                                Update
                              </button>
                              <button
                                onClick={() => handleDelete(template.id)}
                                disabled={isLoading}
                                className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                              >
                                <svg
                                  className="w-3 h-3 mr-1"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                  />
                                </svg>
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}

                      <DeleteConfirmationModal
                        isOpen={confirmDelete.isOpen}
                        title="Confirm Deletion"
                        message="Are you sure you want to delete this data? This action cannot be undone."
                        onCancel={() =>
                          setConfirmDelete({ isOpen: false, templateId: null })
                        }
                        onConfirm={confirmDeleteHandler}
                      />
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

        {/* Update Modal */}
        {isUpdateModalOpen && selectedTemplate && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center">
            <div className="relative bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">
                  Update Template - ID: {selectedTemplate.id}
                </h3>
                <button
                  onClick={closeModal}
                  className="text-gray-400 hover:text-gray-600 focus:outline-none"
                >
                  <svg
                    className="w-6 h-6"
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
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Editable Fields */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Template Name *
                    </label>
                    <input
                      type="text"
                      value={updateFormData.template_name}
                      onChange={(e) =>
                        handleUpdateFormChange("template_name", e.target.value)
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter template name"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Matching Text *
                    </label>
                    <input
                      type="text"
                      value={updateFormData.template_matching_text}
                      onChange={(e) =>
                        handleUpdateFormChange(
                          "template_matching_text",
                          e.target.value
                        )
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter matching text"
                    />
                  </div>

                  {/* Read-only Fields */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      ID
                    </label>
                    <input
                      type="text"
                      value={selectedTemplate.id}
                      readOnly
                      className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-500 cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Parser ID
                    </label>
                    <input
                      type="text"
                      value={selectedTemplate.parser_id || "N/A"}
                      readOnly
                      className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-500 cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Date Created
                    </label>
                    <input
                      type="text"
                      value={
                        selectedTemplate.date_created
                          ? new Date(
                              selectedTemplate.date_created
                            ).toLocaleDateString()
                          : "N/A"
                      }
                      readOnly
                      className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-500 cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Date Updated
                    </label>
                    <input
                      type="text"
                      value={
                        selectedTemplate.date_updated
                          ? new Date(
                              selectedTemplate.date_updated
                            ).toLocaleDateString()
                          : "N/A"
                      }
                      readOnly
                      className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-500 cursor-not-allowed"
                    />
                  </div>
                </div>

                {/* Template Prompt - Full Width */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Template Prompt
                  </label>
                  <textarea
                    value={selectedTemplate.template_prompt || "N/A"}
                    readOnly
                    rows={6}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-500 cursor-not-allowed font-mono text-sm"
                  />
                </div>

                {/* Dynamic Fields */}
                {Object.keys(selectedTemplate)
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
                    <div key={key}>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        {key
                          .replace(/_/g, " ")
                          .replace(/\b\w/g, (l) => l.toUpperCase())}
                      </label>
                      {typeof selectedTemplate[key] === "object" ? (
                        <textarea
                          value={JSON.stringify(selectedTemplate[key], null, 2)}
                          readOnly
                          rows={4}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-500 cursor-not-allowed font-mono text-sm"
                        />
                      ) : (
                        <input
                          type="text"
                          value={String(selectedTemplate[key] || "N/A")}
                          readOnly
                          className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-500 cursor-not-allowed"
                        />
                      )}
                    </div>
                  ))}
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end px-6 py-4 border-t border-gray-200 space-x-3">
                <button
                  onClick={closeModal}
                  disabled={isLoading}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateSubmit}
                  disabled={
                    isLoading ||
                    !updateFormData.template_name.trim() ||
                    !updateFormData.template_matching_text.trim()
                  }
                  className="px-4 py-2 border border-transparent rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                >
                  {isLoading && (
                    <svg
                      className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                  )}
                  {isLoading ? "Updating..." : "Update Template"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderBrowserPromptTable = () => {
    const API_BASE_URL =
      window._env_?.REACT_APP_API_PARSER_AUTOMATION_ENDPOINT ||
      process.env.REACT_APP_API_PARSER_AUTOMATION_ENDPOINT;

    const handleDelete = async (promptId) => {
      setConfirmDelete({ isOpen: true, templateId: promptId });
    };

    const confirmDeleteHandler = async () => {
      const promptId = confirmDelete.templateId;
      setIsLoading(true);
      setConfirmDelete({ isOpen: false, templateId: null });

      try {
        const response = await fetch(`${API_BASE_URL}/delete-stagedbData`, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            tableName: "browser_prompts",
            id: promptId,
          }),
        });

        if (response.ok) {
          toast.success("Browser prompt deleted successfully!");
          await fetchData();
        } else {
          throw new Error("Failed to delete browser prompt");
        }
      } catch (error) {
        console.error("Delete error:", error);
        toast.error("Failed to delete browser prompt.");
      } finally {
        setIsLoading(false);
      }
    };

    // Handle update modal open
    const handleUpdateClick = (prompt) => {
      setSelectedTemplate(prompt);
      setUpdateFormData({
        prompt: prompt.prompt || "",
        use_case: prompt.use_case || "",
        prompt_order: prompt.prompt_order ?? "",
      });
      setIsUpdateModalOpen(true);
    };

    // Handle update form change
    const handleUpdateFormChange = (field, value) => {
      setUpdateFormData((prev) => ({
        ...prev,
        [field]: value,
      }));
    };

    // Handle update submission
    const handleUpdateSubmit = async () => {
      if (!selectedTemplate) return;

      setIsLoading(true);
      try {
        const response = await fetch(`${API_BASE_URL}/update-stagedbData`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            tableName: "browser_prompts",
            id: selectedTemplate.id,
            updates: {
              prompt: updateFormData.prompt,
              use_case: updateFormData.use_case,
              prompt_order: updateFormData.prompt_order,
            },
          }),
        });

        if (response.ok) {
          toast.success("Browser prompt updated successfully!");
          setIsUpdateModalOpen(false);
          setSelectedTemplate(null);
          await fetchData();
        } else {
          throw new Error("Failed to update browser prompt");
        }
      } catch (error) {
        console.error("Update error:", error);
        toast.error("Failed to update browser prompt.");
      } finally {
        setIsLoading(false);
      }
    };

    // Close modal
    const closeModal = () => {
      setIsUpdateModalOpen(false);
      setSelectedTemplate(null);
      setUpdateFormData({
        prompt: "",
        use_case: "",
        prompt_order: "",
      });
    };

    // Define the column order
    const getColumnOrder = () => {
      const desiredOrder = ["id", "use_case", "prompt", "prompt_order"];
      const allKeys = data.browser_prompts[0]
        ? Object.keys(data.browser_prompts[0])
        : [];

      // Start with desired order, then add any remaining keys
      const orderedKeys = [...desiredOrder];
      allKeys.forEach((key) => {
        if (!orderedKeys.includes(key)) {
          orderedKeys.push(key);
        }
      });

      return orderedKeys.filter((key) => allKeys.includes(key));
    };

    return (
      <div className="w-full px-6 py-4">
        {/* Header Section */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-md font-semibold text-gray-900 mb-1">
              Browser Prompts
            </h2>
            <p className="text-sm text-gray-600">
              Manage and view your browser prompt configurations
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

        {data.browser_prompts && data.browser_prompts.length > 0 ? (
          <>
            {/* Table Container */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <div className="max-h-[600px] overflow-y-auto">
                  <table className="w-full divide-y divide-gray-200 min-w-[800px]">
                    {/* Headers with custom order */}
                    <thead className="bg-gray-200 sticky top-0 z-10">
                      <tr>
                        {/* Render columns in specific order */}
                        {getColumnOrder().map((key, index, array) => (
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
                        {/* Actions Column */}
                        <th className="px-4 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider min-w-[200px]">
                          Actions
                        </th>
                      </tr>
                    </thead>

                    {/* Body with custom order */}
                    <tbody className="bg-white divide-y divide-gray-100">
                      {data.browser_prompts.map((prompt, rowIndex) => (
                        <tr
                          key={prompt.id}
                          className={`hover:bg-blue-50 transition-colors duration-150 ${
                            rowIndex % 2 === 0 ? "bg-white" : "bg-gray-50/50"
                          }`}
                        >
                          {/* Render data columns in specific order */}
                          {getColumnOrder().map((key, index, array) => (
                            <td
                              key={key}
                              className={`px-4 py-4 text-sm min-w-[160px] ${
                                index < array.length - 1
                                  ? "border-r border-gray-100"
                                  : ""
                              }`}
                            >
                              <div className="break-words overflow-wrap-anywhere">
                                {/* Special formatting for ID */}
                                {key === "id" ? (
                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                    {prompt[key]}
                                  </span>
                                ) : /* Special formatting for prompt and use_case fields */
                                key === "prompt" || key === "use_case" ? (
                                  <div className="bg-gray-50 rounded-lg border border-gray-200 p-3">
                                    <textarea
                                      readOnly
                                      className="w-full h-24 text-xs bg-transparent border-none resize-none focus:outline-none text-gray-700 font-mono leading-relaxed"
                                      value={prompt[key] || "N/A"}
                                    />
                                  </div>
                                ) : typeof prompt[key] === "object" ? (
                                  <div className="bg-gray-50 rounded-md p-2 border border-gray-200 text-xs font-mono text-gray-700">
                                    <pre className="whitespace-pre-wrap">
                                      {JSON.stringify(prompt[key], null, 2)}
                                    </pre>
                                  </div>
                                ) : (
                                  <span className="text-gray-900 font-medium">
                                    {String(prompt[key] ?? "N/A")}
                                  </span>
                                )}
                              </div>
                            </td>
                          ))}
                          {/* Actions Column */}
                          <td className="px-4 py-4 min-w-[200px]">
                            <div className="flex space-x-2">
                              <button
                                onClick={() => handleUpdateClick(prompt)}
                                disabled={isLoading}
                                className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                              >
                                <svg
                                  className="w-3 h-3 mr-1"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                                  />
                                </svg>
                                Update
                              </button>
                              <button
                                onClick={() => handleDelete(prompt.id)}
                                disabled={isLoading}
                                className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                              >
                                <svg
                                  className="w-3 h-3 mr-1"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                  />
                                </svg>
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}

                      <DeleteConfirmationModal
                        isOpen={confirmDelete.isOpen}
                        title="Confirm Deletion"
                        message="Are you sure you want to delete this browser prompt? This action cannot be undone."
                        onCancel={() =>
                          setConfirmDelete({ isOpen: false, templateId: null })
                        }
                        onConfirm={confirmDeleteHandler}
                      />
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
                d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              />
            </svg>
            <p className="text-gray-500 text-lg">
              No browser prompts available.
            </p>
          </div>
        )}

        {/* Update Modal */}
        {isUpdateModalOpen && selectedTemplate && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center">
            <div className="relative bg-white rounded-lg shadow-xl max-w-6xl w-full mx-4 max-h-[90vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">
                  Update Browser Prompt - ID: {selectedTemplate.id}
                </h3>
                <button
                  onClick={closeModal}
                  className="text-gray-400 hover:text-gray-600 focus:outline-none"
                >
                  <svg
                    className="w-6 h-6"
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
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-6">
                <div className="grid grid-cols-1 gap-6">
                  {/* Dynamic Fields - All fields rendered in custom order */}
                  {getColumnOrder().map((key) => (
                    <div key={key} className="flex flex-col">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        {key
                          .replace(/_/g, " ")
                          .replace(/\b\w/g, (l) => l.toUpperCase())}
                        {(key === "prompt" || key === "use_case") && " *"}
                      </label>
                      <div className="flex-shrink-0">
                        {/* Editable fields */}
                        {key === "prompt" ? (
                          <textarea
                            value={updateFormData.prompt}
                            onChange={(e) =>
                              handleUpdateFormChange("prompt", e.target.value)
                            }
                            rows={8}
                            className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm resize-y min-h-[120px] max-h-[400px]"
                            placeholder="Enter browser prompt"
                            style={{ resize: "vertical" }}
                          />
                        ) : key === "use_case" ? (
                          <textarea
                            value={updateFormData.use_case}
                            onChange={(e) =>
                              handleUpdateFormChange("use_case", e.target.value)
                            }
                            rows={4}
                            className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm resize-y min-h-[80px] max-h-[300px]"
                            placeholder="Enter use case"
                            style={{ resize: "vertical" }}
                          />
                        ) : key === "prompt_order" ? (
                          <input
                            type="number"
                            value={updateFormData.prompt_order}
                            onChange={(e) =>
                              handleUpdateFormChange(
                                "prompt_order",
                                e.target.value
                              )
                            }
                            className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                            placeholder="Enter prompt order"
                          />
                        ) : /* Read-only fields */
                        typeof selectedTemplate[key] === "object" ? (
                          <textarea
                            value={JSON.stringify(
                              selectedTemplate[key],
                              null,
                              2
                            )}
                            readOnly
                            rows={4}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-500 cursor-not-allowed font-mono text-sm resize-none"
                          />
                        ) : (
                          <input
                            type="text"
                            value={String(selectedTemplate[key] ?? "N/A")}
                            readOnly
                            className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-500 cursor-not-allowed"
                          />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end px-6 py-4 border-t border-gray-200 space-x-3">
                <button
                  onClick={closeModal}
                  disabled={isLoading}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateSubmit}
                  disabled={
                    isLoading ||
                    !updateFormData.prompt.trim() ||
                    !updateFormData.use_case.trim()
                  }
                  className="px-4 py-2 border border-transparent rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                >
                  {isLoading && (
                    <svg
                      className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                  )}
                  {isLoading ? "Updating..." : "Update Prompt"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="container  px-4 py-1">
      <div className="">
        {/* Title */}
        <div className="flex justify-center mb-10">
          <h1 className="text-md font-semibold">Stage Database Information</h1>
        </div>

        {/* Tab Navigation */}
        <div className="flex justify-center space-x-4 border-b border-gray-200 mb-6 text-black">
          {[
            { id: "parser_config", label: "Parser Configurations" },
            { id: "llm_template_list", label: "LLM Templates" },
            { id: "llm_parser_prompt", label: "LLM Parser Prompts" },
            { id: "browser_prompts", label: "Browser Use Prompts" },
          ].map((tab) => (
            <button
              key={tab.id}
              className={`py-2 px-6 text-sm md:text-md rounded-t-lg transition-all duration-300 ease-in-out border-b-2 focus:outline-none ${
                activeTab === tab.id
                  ? "bg-blue-500 text-white border-blue-500 shadow-md -mb-px font-semibold"
                  : "text-gray-600 border-transparent hover:text-blue-500 hover:border-blue-400"
              }`}
              onClick={() => handleTabChange(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="overflow-x-auto">
          {activeTab === "parser_config" && renderParserConfigTable()}
          {activeTab === "llm_template_list" && renderLlmTemplateListTable()}
          {activeTab === "llm_parser_prompt" && renderLlmParserPromptTable()}
          {activeTab === "browser_prompts" && renderBrowserPromptTable()}
        </div>
      </div>
    </div>
  );
};

export default ParsersTableInfo;
