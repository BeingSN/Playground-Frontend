import React, { createContext, useState } from "react";

// Create a context
export const GlobalStateContext = createContext();

export const GlobalStateProvider = ({ children }) => {
  const [traceIdsResponse, setTraceIdsResponse] = useState([]);

  // useEffect(() => {
  //   // Check if data exists in sessionStorage
  //   const storedData = sessionStorage.getItem("vendornameTraceIdsResponse");
  //   if (storedData) {
  //     setTraceIdsResponse(JSON.parse(storedData)); // Load data from sessionStorage
  //   }
  // }, []);

  // Function to update the global state

  return (
    <GlobalStateContext.Provider
      value={{ traceIdsResponse, setTraceIdsResponse }}
    >
      {children}
    </GlobalStateContext.Provider>
  );
};
