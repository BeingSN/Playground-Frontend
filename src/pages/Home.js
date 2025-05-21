import React, { useContext, useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import UploadFile from "../components/UploadFile";
import Prompt from "../components/Prompt";
import PromptResult from "../components/PromptResult";
import logo from "../assets/hachi-logo.svg";
import MainsResult from "../components/MainsResult";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faUser,
  faPlayCircle,
  faChevronLeft,
  faChevronRight,
  faFilePdf,
  faPenNib,
  faTable,
  faTimes,
  faBars,
} from "@fortawesome/free-solid-svg-icons";
import SplitPdf from "../components/SplitPdf";
import { GlobalStateContext } from "../Context/appContext";
import FreeForm from "./FreeForm";
import FreeFormPrompt from "../components/FreeFormPrompt";
import ParsersTableInfo from "../components/ParsersTableInfo";
import { useNavigate, useLocation } from "react-router-dom";

const Home = () => {
  const [activeTab, setActiveTab] = useState("Vendor's Name");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [nextTab, setNextTab] = useState(""); // To store the next tab to switch to
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);

  const Logo = logo;

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
      // Close mobile menu on resize to larger screens
      if (window.innerWidth >= 1024) {
        setIsMobileMenuOpen(false);
      }
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const isLargeScreen = windowWidth >= 1024;

  const { setActiveTabName } = useContext(GlobalStateContext);

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Remove query parameters on page refresh
    if (location.search) {
      navigate(location.pathname, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  const handleTabSwitch = (tab) => {
    if (activeTab !== tab) {
      setNextTab(tab); // Set the tab to switch to
      setIsModalOpen(true); // Open the modal
    }
  };

  const handleConfirmSwitch = () => {
    setActiveTab(nextTab); // Switch to the next tab
    setIsModalOpen(false); // Close the modal
    setActiveTabName(nextTab);

    if (nextTab === "Stage DB Information") {
      // Restore query parameters
      navigate(`${location.pathname}?table=parser_config&page=1&limit=7`, {
        replace: true,
      });
    } else {
      // Clear query parameters
      navigate(location.pathname, { replace: true });
    }
  };

  const handleCancelSwitch = () => {
    setIsModalOpen(false); // Close the modal without switching
  };

  return (
    <>
      <Navbar />
      <main className="min-h-screen flex flex-col bg-transparent lg:bg-gray-400">
        <div className="container mx-auto flex-grow">
          <div className="flex flex-col lg:flex-row w-full">
            {/* Mobile Header with Hamburger */}
            <div className="lg:hidden flex justify-between items-center bg-white p-4 mb-4 w-full rounded-md shadow-lg">
              <img src={Logo} alt="HachiAI Logo" className="h-10" />
              <button
                className="text-black focus:outline-none"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              >
                <FontAwesomeIcon
                  icon={isMobileMenuOpen ? faTimes : faBars}
                  size="lg"
                />
              </button>
            </div>

            {/* Full Screen Menu Overlay */}
            {isMobileMenuOpen && !isLargeScreen && (
              <div
                className="fixed inset-0 bg-white z-20 flex flex-col justify-center items-center"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {/* Close button at the top right */}
                <button
                  className="absolute top-4 right-4 text-black focus:outline-none"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <FontAwesomeIcon icon={faTimes} size="2x" />
                </button>

                {/* Logo at the top */}
                <div className="mb-8">
                  <img src={Logo} alt="HachiAI Logo" className="w-48 h-16" />
                </div>

                {/* Centered Menu Items */}
                <ul className="flex flex-col items-center justify-center space-y-6 text-xl">
                  <li
                    className={`cursor-pointer flex flex-col items-center p-3 rounded-md ${
                      activeTab === "Vendor's Name"
                        ? "font-bold text-blue-600"
                        : ""
                    }`}
                    onClick={() => handleTabSwitch("Vendor's Name")}
                  >
                    <FontAwesomeIcon icon={faUser} size="lg" className="mb-2" />
                    <span>Vendor Identifier</span>
                  </li>
                  <li
                    className={`cursor-pointer flex flex-col items-center p-3 rounded-md ${
                      activeTab === "Free Form" ? "font-bold text-blue-600" : ""
                    }`}
                    onClick={() => handleTabSwitch("Free Form")}
                  >
                    <FontAwesomeIcon
                      icon={faPenNib}
                      size="lg"
                      className="mb-2"
                    />
                    <span>FreeForm</span>
                  </li>
                  <li
                    className={`cursor-pointer flex flex-col items-center p-3 rounded-md ${
                      activeTab === "Playground"
                        ? "font-bold text-blue-600"
                        : ""
                    }`}
                    onClick={() => handleTabSwitch("Playground")}
                  >
                    <FontAwesomeIcon
                      icon={faPlayCircle}
                      size="lg"
                      className="mb-2"
                    />
                    <span>Playground</span>
                  </li>
                  <li
                    className={`cursor-pointer flex flex-col items-center p-3 rounded-md ${
                      activeTab === "SplitPdf" ? "font-bold text-blue-600" : ""
                    }`}
                    onClick={() => handleTabSwitch("SplitPdf")}
                  >
                    <FontAwesomeIcon
                      icon={faFilePdf}
                      size="lg"
                      className="mb-2"
                    />
                    <span>Split Pdf</span>
                  </li>
                </ul>
              </div>
            )}

            {/* Desktop Sidebar - Only visible on lg screens */}
            <div
              className={`hidden lg:block ${
                isSidebarCollapsed ? "w-16" : "w-1/4"
              } bg-white mt-4 text-black p-4 shadow-lg rounded-md transition-all duration-300 ease-in-out`}
            >
              {/* Sidebar Header with Collapse Button */}
              <div className="flex justify-between items-center mb-6">
                {!isSidebarCollapsed && (
                  <img
                    src={Logo}
                    alt="HachiAI Logo"
                    className="w-40 h-14 inline-block"
                  />
                )}
                <button
                  className="text-black focus:outline-none"
                  onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                >
                  <FontAwesomeIcon
                    icon={isSidebarCollapsed ? faChevronRight : faChevronLeft}
                    size="lg"
                  />
                </button>
              </div>

              {/* Desktop Sidebar Menu */}
              <ul
                className={`space-y-4 ${
                  isSidebarCollapsed ? "text-center" : ""
                }`}
              >
                <li
                  className={`cursor-pointer flex items-center ${
                    isSidebarCollapsed ? "justify-center" : ""
                  } space-x-2 p-2 rounded-md ${
                    activeTab === "Vendor's Name" ? "bg-gray-300 font-bold" : ""
                  }`}
                  onClick={() => handleTabSwitch("Vendor's Name")}
                >
                  <FontAwesomeIcon icon={faUser} />
                  {!isSidebarCollapsed && <span>Vendor Identifier</span>}
                </li>
                <li
                  className={`cursor-pointer flex items-center ${
                    isSidebarCollapsed ? "justify-center" : ""
                  } space-x-2 p-2 rounded-md ${
                    activeTab === "Free Form" ? "bg-gray-300 font-bold" : ""
                  }`}
                  onClick={() => handleTabSwitch("Free Form")}
                >
                  <FontAwesomeIcon icon={faPenNib} />
                  {!isSidebarCollapsed && <span>FreeForm</span>}
                </li>
                <li
                  className={`cursor-pointer flex items-center ${
                    isSidebarCollapsed ? "justify-center" : ""
                  } space-x-2 p-2 rounded-md ${
                    activeTab === "Playground" ? "bg-gray-300 font-bold" : ""
                  }`}
                  onClick={() => handleTabSwitch("Playground")}
                >
                  <FontAwesomeIcon icon={faPlayCircle} />
                  {!isSidebarCollapsed && <span>Playground</span>}
                </li>
                <li
                  className={`cursor-pointer flex items-center ${
                    isSidebarCollapsed ? "justify-center" : ""
                  } space-x-2 p-2 rounded-md ${
                    activeTab === "SplitPdf" ? "bg-gray-300 font-bold" : ""
                  }`}
                  onClick={() => handleTabSwitch("SplitPdf")}
                >
                  <FontAwesomeIcon icon={faFilePdf} />
                  {!isSidebarCollapsed && <span>Split Pdf</span>}
                </li>
              </ul>
            </div>

            {/* Main Content */}
            <div className="flex-grow bg-white text-black p-4 lg:p-6 lg:ml-4 mt-4 rounded-md shadow-lg">
              {activeTab === "Vendor's Name" && (
                <div>
                  <UploadFile />
                  <Prompt />
                  <MainsResult />
                </div>
              )}
              {/* FreeForm Page  */}
              {activeTab === "Free Form" && (
                <div>
                  <UploadFile />
                  <FreeFormPrompt />
                  <FreeForm />
                </div>
              )}
              {activeTab === "Playground" && (
                <div>
                  <UploadFile />
                  <PromptResult />
                </div>
              )}
              {activeTab === "SplitPdf" && (
                <div>
                  <UploadFile />
                  <SplitPdf />
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Modal Popup */}
      {isModalOpen && (
        <div
          className="fixed inset-0 bg-gray-600 bg-opacity-50 flex justify-center items-center z-50"
          onClick={() => setIsModalOpen(false)} // Close modal on overlay click
        >
          <div
            className="bg-white p-10 rounded-lg shadow-xl w-128 animate__animated animate__fadeIn"
            onClick={(e) => e.stopPropagation()} // Prevent click event from propagating to overlay
          >
            <h3 className="text-sm font-semibold mb-6 text-gray-800 text-center">
              Do you want to change the page to{" "}
              <span className="font-bold text-blue-500">{nextTab}</span>?
            </h3>

            {/* Button Section */}
            <div className="flex justify-between mt-8">
              <button
                className="px-7 py-3 text-sm bg-red-500 text-white font-semibold rounded-lg hover:bg-red-600 transition-all duration-300 ease-in-out"
                onClick={handleCancelSwitch}
              >
                No
              </button>
              <button
                className="px-7 py-3 text-sm bg-gray-400 text-white font-semibold rounded-lg hover:bg-gray-500 transition-all duration-300 ease-in-out"
                onClick={handleConfirmSwitch}
              >
                Yes
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="text-center p-2">
        <p>
          &copy; {new Date().getFullYear()}{" "}
          <a href="https://www.hachiai.com">HachiAi</a>. All rights reserved.
        </p>
      </footer>
    </>
  );
};

export default Home;
