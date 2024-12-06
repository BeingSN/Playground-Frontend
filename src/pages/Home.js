import React, { useState } from "react";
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
} from "@fortawesome/free-solid-svg-icons";
import SplitPdf from "../components/SplitPdf";

const Home = () => {
  const [activeTab, setActiveTab] = useState("Vendor's Name");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  return (
    <>
      <Navbar />
      <main className="bg-gray-400 min-h-screen flex flex-col">
        <div className="container mx-auto flex flex-grow">
          {/* Sidebar */}
          <div
            className={`${
              isSidebarCollapsed ? "w-16" : "w-1/4"
            } bg-white mt-4 text-black p-4 shadow-lg rounded-md transition-all duration-300 ease-in-out`}
          >
            {/* Sidebar Header with Collapse Button */}
            <div className="flex justify-between items-center mb-6">
              {!isSidebarCollapsed && (
                <img
                  src={logo}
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

            {/* Sidebar Menu */}
            <ul
              className={`space-y-4 ${isSidebarCollapsed ? "text-center" : ""}`}
            >
              <li
                className={`cursor-pointer flex items-center ${
                  isSidebarCollapsed ? "justify-center" : ""
                } space-x-2 p-2 rounded-md ${
                  activeTab === "Vendor's Name" ? "bg-gray-300 font-bold" : ""
                }`}
                onClick={() => setActiveTab("Vendor's Name")}
              >
                <FontAwesomeIcon icon={faUser} />
                {!isSidebarCollapsed && <span>Vendor's Name</span>}
              </li>
              <li
                className={`cursor-pointer flex items-center ${
                  isSidebarCollapsed ? "justify-center" : ""
                } space-x-2 p-2 rounded-md ${
                  activeTab === "Playground" ? "bg-gray-300 font-bold" : ""
                }`}
                onClick={() => setActiveTab("Playground")}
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
                onClick={() => setActiveTab("SplitPdf")}
              >
                <FontAwesomeIcon icon={faFilePdf} />
                {!isSidebarCollapsed && <span>Split Pdf</span>}
              </li>
            </ul>
          </div>

          {/* Main Content */}
          <div className="flex-grow bg-white text-black p-6 ml-4 mt-4 rounded-md shadow-lg ">
            {activeTab === "Vendor's Name" && (
              <div>
                <UploadFile />
                <Prompt />
                <MainsResult />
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
      </main>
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
