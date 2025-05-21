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
  const [nextTab, setNextTab] = useState(""); // To store the tab user wants to switch to
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);

  const Logo = logo;

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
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
      setNextTab(tab);
      setIsModalOpen(true);
    }
  };

  const handleConfirmSwitch = () => {
    setActiveTab(nextTab);
    setIsModalOpen(false);
    setActiveTabName(nextTab);

    if (nextTab === "Stage DB Information") {
      // Restore query parameters for Stage DB tab
      navigate(`${location.pathname}?table=parser_config&page=1&limit=7`, {
        replace: true,
      });
    } else {
      // Clear query params on other tabs
      navigate(location.pathname, { replace: true });
    }
  };

  const handleCancelSwitch = () => {
    setIsModalOpen(false);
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

            {/* Mobile Fullscreen Menu */}
            {isMobileMenuOpen && !isLargeScreen && (
              <div
                className="fixed inset-0 bg-white z-20 flex flex-col justify-center items-center"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <button
                  className="absolute top-4 right-4 text-black focus:outline-none"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <FontAwesomeIcon icon={faTimes} size="2x" />
                </button>

                <div className="mb-8">
                  <img src={Logo} alt="HachiAI Logo" className="w-48 h-16" />
                </div>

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
                      activeTab === "Stage DB Information"
                        ? "font-bold text-blue-600"
                        : ""
                    }`}
                    onClick={() => handleTabSwitch("Stage DB Information")}
                  >
                    <FontAwesomeIcon
                      icon={faTable}
                      size="lg"
                      className="mb-2"
                    />
                    <span>StageDB Information</span>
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

            {/* Desktop Sidebar */}
            <div
              className={`hidden lg:block ${
                isSidebarCollapsed ? "w-16" : "w-1/4"
              } bg-white mt-4 mr-4 text-black p-4 shadow-lg rounded-md transition-all duration-300 ease-in-out`}
            >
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
                    activeTab === "Stage DB Information"
                      ? "bg-gray-300 font-bold"
                      : ""
                  }`}
                  onClick={() => handleTabSwitch("Stage DB Information")}
                >
                  <FontAwesomeIcon icon={faTable} />
                  {!isSidebarCollapsed && <span>Stage DB Information</span>}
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
            <section
              className={`flex-grow rounded-md p-6 mt-4 ${
                isSidebarCollapsed ? "lg:ml-16" : "lg:ml-1/4"
              } bg-white shadow-lg min-h-[calc(100vh-6rem)]`}
            >
              {activeTab === "Vendor's Name" && (
                <div>
                  <UploadFile />
                  <Prompt />
                  <MainsResult />
                </div>
              )}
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
              {activeTab === "SplitPdf" && <SplitPdf />}
              {activeTab === "Stage DB Information" && (
                <div>
                  <ParsersTableInfo />
                </div>
              )}
              {activeTab === "SplitPdf" && (
                <div>
                  <UploadFile />
                  <SplitPdf />
                </div>
              )}
            </section>
          </div>
        </div>
      </main>

      {/* Modal Confirmation - Keep your original modal layout exactly as it was */}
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
    </>
  );
};

export default Home;
