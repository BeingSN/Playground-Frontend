import React, {
  useContext,
  useMemo,
  useState,
  useRef,
  useCallback,
  useEffect,
} from "react";
import Navbar from "../components/Navbar";
import UploadFile from "../components/UploadFile";
import Prompt from "../components/Prompt";
import PromptResult from "../components/PromptResult";
import MainsResult from "../components/MainsResult";
import {
  faUser,
  faPlayCircle,
  faChevronLeft,
  faChevronRight,
  faFilePdf,
  faPenNib,
  faBars,
  faTimes,
  faTable,
  faFileImage,
  faGlobe,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import SplitPdf from "../components/SplitPdf";
import { GlobalStateContext } from "../Context/appContext";
import FreeForm from "./FreeForm";
import FreeFormPrompt from "../components/FreeFormPrompt";
import ParsersTableInfo from "../components/ParsersTableInfo";
import BrowserUse from "./BrowserUse";
import { toast } from "react-toastify";

const logo =
  "https://res.cloudinary.com/subframe/image/upload/v1750432085/uploads/13426/j8wndjt5havenf2zb2ag.png";

const Home = () => {
  const [activeTab, setActiveTab] = useState("Vendor Identifier");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [nextTab, setNextTab] = useState("");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [previewWidth, setPreviewWidth] = useState(500);
  const [isResizing, setIsResizing] = useState(false);

  const previewRef = useRef(null);
  const isResizingRef = useRef(false);
  const containerRef = useRef(null);
  const isDraggingRef = useRef(false);
  const lastPositionRef = useRef({ x: 0, y: 0 });

  const {
    setActiveTabName,
    allPrimaryFiles,
    selectedFileForPreview,
    setselectedFileForPreview,
  } = useContext(GlobalStateContext);

  const Logo = logo;

  const handleTabSwitch = (tab) => {
    if (activeTab !== tab) {
      setNextTab(tab);
      setIsModalOpen(true);
    }
  };

  const handleConfirmSwitch = () => {
    setActiveTab(nextTab);
    setActiveTabName(nextTab);
    setIsModalOpen(false);
  };

  const handleCancelSwitch = () => setIsModalOpen(false);

  const previewFile = selectedFileForPreview || null;
  const previewUrl = useMemo(
    () => (previewFile ? URL.createObjectURL(previewFile) : null),
    [previewFile]
  );
  const previewFileName = previewFile?.name || "No file selected";

  const handleThumbnailClick = (file) => {
    console.log("📄 File selected for preview:", file.name);
    setselectedFileForPreview(file);

    // Show toast notification for better UX
    toast.info(`Selected file: ${file.name}`, {
      position: "bottom-right",
      autoClose: 2000,
      hideProgressBar: true,
      closeOnClick: true,
      pauseOnHover: false,
      style: {
        fontSize: "12px",
        padding: "8px 12px",
      },
    });
  };

  // 🛠 Fix: reset selected file if allPrimaryFiles becomes empty or file is removed
  useEffect(() => {
    if (allPrimaryFiles && allPrimaryFiles.length > 0) {
      // Check if the currently selected file still exists in the array
      const fileStillExists =
        selectedFileForPreview &&
        allPrimaryFiles.some(
          (file) => file.name === selectedFileForPreview.name
        );

      if (!fileStillExists) {
        // Select the first file if current selection is invalid
        console.log("🔄 Auto-selecting first file:", allPrimaryFiles[0]?.name);
        setselectedFileForPreview(allPrimaryFiles[0]);
      }
    } else {
      // Clear selection if no files are available
      console.log("🗑️ Clearing file selection (no files available)");
      setselectedFileForPreview(null);
    }
    // eslint-disable-next-line
  }, [allPrimaryFiles]);

  // eslint-disable-next-line
  const startDragging = useCallback(
    (e) => {
      if (isResizing) return;
      isDraggingRef.current = true;
      lastPositionRef.current = { x: e.clientX, y: e.clientY };
    },
    [isResizing]
  );
  // eslint-disable-next-line
  const stopDragging = useCallback(() => {
    isDraggingRef.current = false;
  }, []);
  // eslint-disable-next-line
  const handleDragging = useCallback(
    (e) => {
      if (!isDraggingRef.current || !containerRef.current || isResizing) return;
      const dx = e.clientX - lastPositionRef.current.x;
      const dy = e.clientY - lastPositionRef.current.y;
      containerRef.current.scrollLeft -= dx;
      containerRef.current.scrollTop -= dy;
      lastPositionRef.current = { x: e.clientX, y: e.clientY };
    },
    [isResizing]
  );

  // 🔧 NEW: Handle wheel events for smooth scrolling
  // eslint-disable-next-line
  const handleWheel = useCallback(
    (e) => {
      if (!containerRef.current || isResizing) return;

      // Prevent default to handle custom scrolling
      e.preventDefault();

      const container = containerRef.current;
      const deltaX = e.deltaX;
      const deltaY = e.deltaY;

      // Handle horizontal scrolling (including trackpad horizontal swipes)
      if (Math.abs(deltaX) > Math.abs(deltaY)) {
        container.scrollLeft += deltaX;
      } else {
        // Handle vertical scrolling
        container.scrollTop += deltaY;
      }
    },
    [isResizing]
  );

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isResizingRef.current || !previewRef.current) return;

      e.preventDefault();
      e.stopPropagation();

      const rect = previewRef.current.getBoundingClientRect();
      const containerLeft = rect.left;
      // 🔧 MODIFIED: Set minimum width based on viewport for better responsive behavior
      const maxAllowedWidth = window.innerWidth * 0.6; // Reduced from 0.75 to 0.6
      const minWidth = Math.min(300, window.innerWidth * 0.25); // Dynamic minimum width

      const newWidth = Math.max(
        minWidth,
        Math.min(maxAllowedWidth, e.clientX - containerLeft)
      );

      requestAnimationFrame(() => {
        setPreviewWidth(newWidth);
      });
    };

    const handleMouseUp = (e) => {
      if (isResizingRef.current) {
        e.preventDefault();
        e.stopPropagation();

        isResizingRef.current = false;
        setIsResizing(false);
        document.body.style.cursor = "default";
        document.body.style.userSelect = "auto";
        document.body.classList.remove("resizing");
      }
    };

    if (isResizing) {
      document.addEventListener("mousemove", handleMouseMove, {
        passive: false,
      });
      document.addEventListener("mouseup", handleMouseUp, { passive: false });
      document.body.style.userSelect = "none";
      document.body.classList.add("resizing");
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.userSelect = "auto";
      document.body.classList.remove("resizing");
    };
  }, [isResizing]);

  const handleResizeStart = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();

    isResizingRef.current = true;
    setIsResizing(true);
    document.body.style.cursor = "col-resize";
  }, []);

  const tabItems = [
    { label: "Vendor Identifier", icon: faUser },
    { label: "Free Form", icon: faPenNib },
    { label: "Playground", icon: faPlayCircle },
    { label: "Stage DB Information", icon: faTable },
    { label: "Browser Use", icon: faGlobe },
    { label: "SplitPdf", icon: faFilePdf },
  ];

  const resizeStyles = `
    .resizing {
      cursor: col-resize !important;
    }
    .resizing * {
      cursor: col-resize !important;
      user-select: none !important;
    }
    .resize-handle {
      transition: all 0.2s ease;
    }
    .resize-handle:hover {
      background-color: #3b82f6 !important;
      width: 4px !important;
    }
    .pdf-container {
      scrollbar-width: thin;
      scrollbar-color: #cbd5e0 #f7fafc;
    }
    .pdf-container::-webkit-scrollbar {
      width: 8px;
      height: 8px;
    }
    .pdf-container::-webkit-scrollbar-track {
      background: #f7fafc;
      border-radius: 4px;
    }
    .pdf-container::-webkit-scrollbar-thumb {
      background: #cbd5e0;
      border-radius: 4px;
    }
    .pdf-container::-webkit-scrollbar-thumb:hover {
      background: #a0aec0;
    }
  `;

  const [zoom, setZoom] = useState(1);

  const zoomIn = () => setZoom((prev) => Math.min(prev + 0.2, 3));
  const zoomOut = () => setZoom((prev) => Math.max(prev - 0.2, 0.5));

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: resizeStyles }} />
      <Navbar />
      <main className="min-h-screen flex flex-col bg-[#f9f9f6]">
        <div className="flex flex-col lg:flex-row w-full h-[calc(100vh-64px)] overflow-hidden">
          {/* Mobile Header */}
          <div className="lg:hidden flex justify-between items-center bg-white p-4 mb-4 w-full rounded-md shadow-lg">
            <img
              src={Logo}
              alt="HachiAI Logo"
              className="h-10 object-contain"
            />
            <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
              <FontAwesomeIcon
                icon={isMobileMenuOpen ? faTimes : faBars}
                size="lg"
              />
            </button>
          </div>

          {isMobileMenuOpen && (
            <div
              className="fixed inset-0 bg-white z-20 flex flex-col items-center justify-center"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              <button
                className="absolute top-4 right-4"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <FontAwesomeIcon icon={faTimes} size="2x" />
              </button>
              <img
                src={Logo}
                alt="HachiAI Logo"
                className="w-48 h-16 mb-8 object-contain"
              />
              <ul className="space-y-6 text-xl">
                {tabItems.map(({ label, icon }) => (
                  <li
                    key={label}
                    className={`cursor-pointer flex flex-col items-center ${
                      activeTab === label ? "text-blue-600 font-bold" : ""
                    }`}
                    onClick={() => handleTabSwitch(label)}
                  >
                    <FontAwesomeIcon icon={icon} size="lg" className="mb-2" />
                    <span>{label}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Sidebar */}
          <div
            className={`hidden lg:block ${
              isSidebarCollapsed ? "w-16" : "w-auto min-w-[180px]"
            } bg-[#f4f4f4] mt-3 mr-2 ml-1 p-4 shadow-lg transition-all duration-300 ease-in-out flex-shrink-0`}
          >
            <div className="flex justify-between items-center mb-6 min-h-[56px] relative">
              {!isSidebarCollapsed && (
                <img
                  src={Logo}
                  alt="HachiAI Logo"
                  className="w-40 h-14 flex-shrink-0 object-contain"
                />
              )}
              <button
                className={`
                  p-2 hover:bg-gray-200 rounded-md transition-all duration-200 
                  flex-shrink-0 z-10 bg-white shadow-sm border border-gray-200
                  ${isSidebarCollapsed ? "mx-auto" : "ml-4"}
                `}
                onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                style={{
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  minWidth: "32px",
                  minHeight: "32px",
                }}
              >
                <FontAwesomeIcon
                  icon={isSidebarCollapsed ? faChevronRight : faChevronLeft}
                  className="text-gray-600 text-lg"
                />
              </button>
            </div>

            <ul
              className={`${isSidebarCollapsed ? "text-center" : ""} space-y-4`}
            >
              {tabItems.map(({ label, icon }) => (
                <li
                  key={label}
                  className={`cursor-pointer flex items-center space-x-2 p-2 rounded-md transition-all duration-200 ${
                    activeTab === label
                      ? "bg-gray-300 font-bold shadow-sm"
                      : "hover:bg-gray-200"
                  } ${isSidebarCollapsed ? "justify-center" : ""}`}
                  onClick={() => handleTabSwitch(label)}
                >
                  <FontAwesomeIcon
                    icon={icon}
                    className={`${
                      activeTab === label ? "text-black" : "text-gray-600"
                    }`}
                  />
                  {!isSidebarCollapsed && (
                    <span className={activeTab === label ? "text-black" : ""}>
                      {label}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* PDF Preview - 🔧 MODIFIED: Better flex properties and constraints */}
          {activeTab === "Stage DB Information" ||
          activeTab === "Browser Use" ? null : (
            <div
              ref={previewRef}
              className="hidden lg:flex flex-col mt-3 mr-2 bg-white shadow-lg rounded-md p-2 relative border-l border-[#e0e0e0] flex-shrink-0"
              style={{
                width: `${previewWidth}px`,
                minWidth: "300px",
                maxWidth: "60vw", // Prevent it from taking too much space
                transition: isResizing ? "none" : "width 0.2s ease-out",
                willChange: isResizing ? "width" : "auto",
              }}
            >
              <div
                className="resize-handle absolute right-0 top-0 h-full w-2 bg-transparent cursor-col-resize z-10"
                onMouseDown={handleResizeStart}
                style={{
                  background: isResizing ? "#3b82f6" : "transparent",
                  width: isResizing ? "4px" : "2px",
                }}
              />

              <div className="flex-1 overflow-hidden flex flex-col">
                <h3 className="text-md font-semibold mb-2">PDF Preview</h3>

                {allPrimaryFiles && allPrimaryFiles.length > 0 && (
                  <div className="mb-3">
                    <div className="text-xs text-gray-600 mb-2 font-semibold">
                      Uploaded Files ({allPrimaryFiles.length})
                      {previewFile && (
                        <span className="ml-2 text-blue-600">
                          • Selected: {previewFile.name}
                        </span>
                      )}
                    </div>
                    <div className="flex gap-2 overflow-x-auto pb-2">
                      {allPrimaryFiles.map((file, index) => {
                        const isSelected = previewFile === file;
                        const isImage =
                          file.type.startsWith("image/") ||
                          /\.(jpg|jpeg|png|gif)$/i.test(file.name);

                        return (
                          <div
                            key={index}
                            className={`flex-shrink-0 cursor-pointer border-2 rounded-md p-2 transition-all hover:shadow-lg relative ${
                              isSelected
                                ? "border-blue-500 bg-blue-50 shadow-md ring-2 ring-blue-300"
                                : "border-gray-300 hover:border-gray-400 hover:bg-gray-50"
                            }`}
                            onClick={() => handleThumbnailClick(file)}
                            title={file.name}
                          >
                            {/* Selected indicator badge */}
                            {isSelected && (
                              <div className="absolute -top-1 -right-1 w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
                                <svg
                                  className="w-3 h-3 text-white"
                                  fill="currentColor"
                                  viewBox="0 0 20 20"
                                >
                                  <path
                                    fillRule="evenodd"
                                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                                    clipRule="evenodd"
                                  />
                                </svg>
                              </div>
                            )}

                            <div className="w-16 h-20 bg-gray-100 rounded flex flex-col items-center justify-center p-1 overflow-hidden">
                              <FontAwesomeIcon
                                icon={isImage ? faFileImage : faFilePdf}
                                className={`text-lg mb-1 ${
                                  isSelected
                                    ? isImage
                                      ? "text-blue-600"
                                      : "text-red-600"
                                    : isImage
                                    ? "text-blue-500"
                                    : "text-red-500"
                                }`}
                              />
                              <div
                                className={`text-[10px] text-center break-words leading-tight w-full max-h-10 overflow-hidden ${
                                  isSelected
                                    ? "text-blue-700 font-semibold"
                                    : "text-gray-600"
                                }`}
                              >
                                {file.name}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {previewUrl ? (
                  <>
                    {/* ✅ Fixed File Name Display */}
                    <div className="text-sm mb-2 w-full">
                      <div
                        className="truncate max-w-full text-gray-800"
                        title={previewFileName}
                      >
                        📄 {previewFileName}
                      </div>
                    </div>

                    {previewFile?.type.includes("image") ? (
                      <div className="flex flex-col items-center gap-2">
                        {/* Zoom Buttons */}
                        <div className="flex w-full justify-between items-center gap-4 mb-2">
                          <button
                            className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-small py-2 rounded shadow text-xs transition"
                            onClick={zoomOut}
                          >
                            ➖ Zoom Out
                          </button>
                          <button
                            className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-small py-2 rounded shadow text-xs transition"
                            onClick={zoomIn}
                          >
                            ➕ Zoom In
                          </button>
                        </div>

                        {/* Zoom Percentage */}
                        <div className="text-xs text-gray-600 mb-1 text-center">
                          Zoom: {Math.round(zoom * 100)}%
                        </div>

                        {/* Image Preview */}
                        <div
                          ref={containerRef}
                          className="overflow-auto bg-gray-200 rounded max-h-[100vh] w-full p-2"
                        >
                          <img
                            src={previewUrl}
                            alt="Preview"
                            style={{
                              transform: `scale(${zoom})`,
                              transformOrigin: "top left",
                              transition: "transform 0.2s ease-in-out",
                            }}
                            className="object-contain"
                          />
                        </div>
                      </div>
                    ) : (
                      // PDF Preview
                      <div className="w-full h-full bg-white rounded">
                        <iframe
                          src={`${previewUrl}#zoom=page-width`}
                          title="PDF Preview"
                          className="w-full h-full"
                          style={{
                            border: "none",
                            width: "100%",
                            minHeight: "calc(100vh - 280px)",
                          }}
                        />
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center text-gray-500 border rounded">
                    {allPrimaryFiles && allPrimaryFiles.length > 0
                      ? "Click on a thumbnail to preview"
                      : "No PDF uploaded"}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Main Area - 🔧 MODIFIED: Better flex behavior */}
          <div className="flex-1 min-w-0 bg-white text-black p-4 lg:p-6 mt-3 rounded-md shadow-lg overflow-y-auto border-l border-[#e0e0e0] flex-shrink-0">
            {activeTab === "Vendor Identifier" && (
              <>
                <UploadFile />
                <Prompt />
                <MainsResult />
              </>
            )}
            {activeTab === "Free Form" && (
              <>
                <UploadFile />
                <FreeFormPrompt />
                <FreeForm />
              </>
            )}
            {activeTab === "Playground" && (
              <>
                <UploadFile />
                <PromptResult />
              </>
            )}
            {activeTab === "Stage DB Information" && (
              <div>
                <ParsersTableInfo />
              </div>
            )}
            {activeTab === "Browser Use" && (
              <div>
                <BrowserUse />
              </div>
            )}
            {activeTab === "SplitPdf" && (
              <>
                <UploadFile />
                <SplitPdf />
              </>
            )}
          </div>
        </div>
      </main>

      {isModalOpen && (
        <div
          className="fixed inset-0 bg-gray-600 bg-opacity-50 flex justify-center items-center z-50"
          onClick={handleCancelSwitch}
        >
          <div
            className="bg-white p-10 rounded-lg shadow-xl w-128"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-semibold mb-6 text-gray-800 text-center">
              Do you want to change the page to{" "}
              <span className="font-bold text-blue-500">{nextTab}</span>?
            </h3>
            <div className="flex justify-between mt-8">
              <button
                className="px-7 py-3 text-sm bg-red-500 text-white font-semibold rounded-lg hover:bg-red-600"
                onClick={handleCancelSwitch}
              >
                No
              </button>
              <button
                className="px-7 py-3 text-sm bg-gray-400 text-white font-semibold rounded-lg hover:bg-gray-500"
                onClick={handleConfirmSwitch}
              >
                Yes
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="bg-white border-t border-gray-200 mt-auto">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <div className="flex items-center space-x-4">
              <img
                src={Logo}
                alt="HachiAI Logo"
                className="h-8 object-contain"
              />
              <div className="text-sm text-gray-600">
                <p>Intelligent Document Processing Solutions</p>
              </div>
            </div>

            <div className="text-center text-sm text-gray-600">
              <p className="flex items-center justify-center space-x-1">
                <span>&copy; {new Date().getFullYear()}</span>
                <a
                  href="https://www.hachiai.com"
                  className="text-blue-600 hover:text-blue-800 font-medium transition-colors duration-200"
                >
                  HachiAI
                </a>
                <span>. All rights reserved.</span>
              </p>
            </div>

            <div className="flex items-center space-x-1 text-sm text-gray-500">
              <span>Made for better productivity</span>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
};

export default Home;
