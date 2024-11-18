import React, { useState } from "react";

const Prompt = () => {
  const [inputValue, setInputValue] = useState("");

  const handleSubmit = () => {
    //fire an api and set state into redux if needed
  };

  return (
    <div className="flex flex-col justify-center items-center h-screen w-full">
      {/* Textarea Container */}
      <div className="flex-grow mb-4 overflow-hidden">
        <textarea
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          className="w-full placeholder:text-black placeholder:p-1 h-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          placeholder="Enter your prompt"
        />
      </div>

      {/* Submit Button */}
      <button
        onClick={handleSubmit}
        className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 w-full rounded-md"
      >
        Submit
      </button>
    </div>
  );
};

export default Prompt;
