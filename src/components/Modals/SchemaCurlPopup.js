import React, { useState, useEffect } from "react";
import {
  FaTimes,
  FaCopy,
  FaCheck,
  FaExpand,
  FaCompress,
  FaCode,
} from "react-icons/fa";

const SchemaCurlPopup = ({
  showModal,
  setShowModal,
  copied,
  setCopied,
  curlCommand,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const displayCommand =
    curlCommand ||
    "No cURL command generated yet. Please run the execution first.";

  const handleGenerateQuerySchema = () => {
    setShowModal(true);
  };

  const handleClose = () => {
    setShowModal(false);
    setCopied(false);
    setIsExpanded(false);
    setIsFullscreen(false);
  };

  // Enhanced copy function with fallback for insecure contexts
  const handleCopy = async () => {
    try {
      // Check if we're in a secure context and clipboard API is available
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(displayCommand);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } else {
        // Fallback method for insecure contexts (HTTP)
        fallbackCopyTextToClipboard(displayCommand);
      }
    } catch (err) {
      console.error("Failed to copy using clipboard API:", err);
      // If clipboard API fails, use fallback
      fallbackCopyTextToClipboard(displayCommand);
    }
  };

  // Fallback copy method using textarea selection
  const fallbackCopyTextToClipboard = (text) => {
    try {
      const textArea = document.createElement("textarea");
      textArea.value = text;

      // Avoid scrolling to bottom
      textArea.style.top = "0";
      textArea.style.left = "0";
      textArea.style.position = "fixed";
      textArea.style.opacity = "0";
      textArea.style.pointerEvents = "none";
      textArea.style.zIndex = "-1";

      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();

      const successful = document.execCommand("copy");
      document.body.removeChild(textArea);

      if (successful) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } else {
        throw new Error("execCommand failed");
      }
    } catch (err) {
      console.error("Fallback copy failed:", err);
      // Show user-friendly error message
      alert("Copy failed. Please select and copy the text manually.");
    }
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  // Handle ESC key and prevent body scroll
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };

    if (showModal) {
      // Prevent body scroll when modal is open
      document.body.style.overflow = "hidden";
      document.addEventListener("keydown", handleKeyDown);

      return () => {
        // Re-enable body scroll when modal closes
        document.body.style.overflow = "unset";
        document.removeEventListener("keydown", handleKeyDown);
      };
    }
    // eslint-disable-next-line
  }, [showModal]);

  // Calculate dynamic heights based on screen size and content
  const getModalHeight = () => {
    if (isFullscreen) return "h-screen";
    if (isExpanded) return "max-h-[95vh]";
    return "max-h-[90vh]"; // Increased for better default viewing
  };

  const getCodeBlockHeight = () => {
    if (isFullscreen) return "h-[calc(100vh-12rem)]"; // Full screen minus header and footer
    if (isExpanded) return "h-[75vh]"; // Fixed height when expanded
    return "h-[65vh]"; // Fixed height for reliable scrolling
  };

  return (
    <div className="p-4">
      {/* Trigger Button */}
      <button
        onClick={handleGenerateQuerySchema}
        className="group relative bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 text-white px-4 py-2 rounded-lg hover:from-blue-700 hover:via-purple-700 hover:to-indigo-700 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 font-medium text-sm overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-purple-400 opacity-0 group-hover:opacity-20 transition-opacity duration-300"></div>
        <div className="relative flex items-center gap-2">
          <FaCode className="text-sm" />
          Generate Query Schema
        </div>
      </button>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop with enhanced blur */}
          <div
            className="absolute inset-0 bg-gradient-to-br from-black/60 via-black/50 to-black/60 backdrop-blur-md"
            onClick={handleClose}
          />

          {/* Modal Content */}
          <div
            className={`relative bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/30 animate-in fade-in-0 zoom-in-95 duration-300 flex flex-col ${
              isFullscreen
                ? "w-full h-full max-w-none max-h-none"
                : isExpanded
                ? "max-w-7xl w-full"
                : "max-w-4xl w-full"
            } ${getModalHeight()}`}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200/50 flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                  <FaCode className="text-white text-lg" />
                </div>
                <div>
                  <h2 className="text-xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent">
                    Generated cURL Command
                  </h2>
                  <p className="text-gray-500 text-sm">
                    Copy this command to test your API endpoint
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={toggleFullscreen}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-all duration-200 tooltip"
                  title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
                >
                  {isFullscreen ? (
                    <FaCompress size={18} />
                  ) : (
                    <FaExpand size={18} />
                  )}
                </button>
                <button
                  onClick={handleClose}
                  className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-all duration-200"
                >
                  <FaTimes size={20} />
                </button>
              </div>
            </div>

            {/* Code Block Container */}
            <div className="p-6 flex-1 overflow-hidden min-h-0">
              <div className="relative h-full">
                {/* Code Block */}
                <div
                  className={`relative bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 rounded-2xl border-2 border-gray-700 shadow-inner overflow-hidden flex flex-col ${getCodeBlockHeight()}`}
                >
                  {/* Header bar */}
                  <div className="flex items-center justify-between px-4 py-3 bg-gray-800/50 border-b border-gray-700 flex-shrink-0">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                      <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                      <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    </div>
                    <div className="text-gray-400 text-sm font-mono">
                      terminal
                    </div>
                  </div>

                  {/* Scrollable content area */}
                  <div className="flex-1 overflow-y-auto overflow-x-auto">
                    <pre className="text-gray-100 p-6 text-sm font-mono leading-relaxed whitespace-pre-wrap break-words overflow-wrap-anywhere">
                      {displayCommand}
                    </pre>
                  </div>

                  {/* Language indicator */}
                  <div className="absolute top-16 right-4 bg-blue-600 text-white px-3 py-1 rounded-full text-xs font-semibold">
                    cURL
                  </div>
                </div>

                {/* Scroll indicator - show when content is scrollable */}
                <div className="absolute bottom-2 right-2 text-xs text-gray-400 bg-black/30 px-2 py-1 rounded backdrop-blur-sm">
                  Scroll to see full command
                </div>
              </div>
            </div>

            {/* Actions - Fixed Layout */}
            <div className="flex-shrink-0 p-6 border-t border-gray-200/50 bg-gray-50/30">
              <div className="grid grid-cols-3 items-center">
                {/* Left side - Copy button and ESC hint */}
                <div className="flex items-center gap-3 justify-self-start">
                  <button
                    onClick={handleCopy}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-all duration-300 transform hover:scale-105 ${
                      copied
                        ? "bg-gradient-to-r from-green-500 to-emerald-500 text-white shadow-md shadow-green-500/25"
                        : "bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-700 hover:to-purple-700 shadow-md hover:shadow-lg shadow-blue-500/25"
                    }`}
                  >
                    {copied ? (
                      <>
                        <FaCheck size={14} />
                        Copied!
                      </>
                    ) : (
                      <>
                        <FaCopy size={14} />
                        Copy
                      </>
                    )}
                  </button>

                  <div className="text-sm text-gray-500 flex items-center gap-2">
                    <span className="px-2 py-1 bg-gray-200 rounded text-xs font-mono">
                      ESC
                    </span>
                    to close
                  </div>
                </div>

                {/* Center - View mode indicator */}
                <div className="text-sm text-gray-500 justify-self-center">
                  {isFullscreen
                    ? "Fullscreen"
                    : isExpanded
                    ? "Expanded"
                    : "Normal"}
                </div>

                {/* Right side - Character count */}
                <div className="text-sm text-gray-400 justify-self-end">
                  {displayCommand.length.toLocaleString()} characters
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SchemaCurlPopup;
