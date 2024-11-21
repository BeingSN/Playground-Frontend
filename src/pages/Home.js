import React from "react";
import Navbar from "../components/Navbar";
import UploadFile from "../components/UploadFile";
import Prompt from "../components/Prompt";
import PromptResult from "../components/PromptResult";

const Home = () => {
  return (
    <>
      <Navbar />
      <main>
        <div className="container m-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-4 p-1">
            {/* Column 1 (Left Column, spans 2 columns) */}
            <div className="md:col-span-1  bg-white text-black p-6 rounded-md shadow-lg hidden">
              <Prompt />
            </div>

            {/* Column 2 (Center Column, spans 3 columns) */}
            <div className="md:col-span-3 bg-white text-black p-6 rounded-md shadow-lg">
              {/* Add scrollable container */}
              <div className="overflow-y-auto">
                <PromptResult />
              </div>
            </div>

            {/* Column 3 (Right Column, takes remaining space) */}
            <div className="md:col-span-3 bg-white text-black p-6 rounded-md shadow-lg">
              <UploadFile />
            </div>
          </div>
        </div>
      </main>
      <footer className="text-center p-2"><p>Copy rights @2024 HachiAi</p></footer>
    </>
  );
};

export default Home;
