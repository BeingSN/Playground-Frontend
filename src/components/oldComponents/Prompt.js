import React, { useState, useEffect, useRef } from "react";

const Prompt = () => {
  const [prompt, setPrompt] = useState("");
  console.log("prompt", prompt);
  const textareaRef = useRef(null);

  // Handle the input change
  const handleInputChange = (event) => {
    setPrompt(event.target.value);
  };

  // Auto-resize the textarea based on content
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto"; // Reset height
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`; // Set height based on content
    }
  }, [prompt]);

  const handleExecute = () => {
    if (prompt.trim()) {
      console.log("Executing with prompt:", prompt);
      // You can call APIs here
    } else {
      alert("Please enter a prompt!");
    }
  };

  return (
    <div className="bg-[#1f1f1f] text-white w-96 p-6 rounded-lg shadow-lg">
      <h3 className="text-gray-200 font-semibold mb-6 text-center text-xl">
        Enter Your Prompt
      </h3>
      <div className="flex flex-col space-y-4">
        {/* Prompt textarea */}
        <textarea
          ref={textareaRef}
          value={prompt}
          onChange={handleInputChange}
          className="p-3 rounded-md bg-gray-800 text-white border border-gray-600 resize-none"
          placeholder="Type your prompt here"
          rows={3} // Initial rows for textarea
        />
        {/* Execute Button */}
        <button
          onClick={handleExecute}
          className="bg-blue-500 text-white px-4 py-2 rounded-md font-semibold transition duration-200 ease-in-out hover:bg-blue-600"
        >
          Execute
        </button>
      </div>
    </div>
  );
};

export default Prompt;
