import React from "react";
import Navbar from "../components/Navbar";
import UploadFile from "../components/UploadFile";
import Prompt from "../components/Prompt";
import PromptResult from "../components/PromptResult";

const Home = () => {
  return (
    <>
      <Navbar />
      <div className="py-2">
        <div className="min-h-screen grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-4 p-1">
          {/* Column 1 (Left Column, spans 2 columns) */}
          <div className="md:col-span-2  bg-white text-black p-6 rounded-md shadow-lg">
            <Prompt />
          </div>

          {/* Column 2 (Center Column, spans 3 columns) */}
          <div className="md:col-span-3 bg-white text-black p-6 rounded-md shadow-lg">
            {/* Add scrollable container */}
            <div className="max-h-[500px] overflow-y-auto">
              <PromptResult />
            </div>
          </div>

          {/* Column 3 (Right Column, takes remaining space) */}
          <div className="md:col-span-1 bg-white text-black p-6 rounded-md shadow-lg">
            <UploadFile />
          </div>
        </div>
      </div>
    </>
  );
};

export default Home;
