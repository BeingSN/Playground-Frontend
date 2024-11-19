import React, { createContext, useState } from "react";

// Create a context
export const GlobalStateContext = createContext();

export const GlobalStateProvider = ({ children }) => {
  const [traceIdsResponse, setTraceIdsResponse] = useState([]);

  // Function to update the global state

  return (
    <GlobalStateContext.Provider
      value={{ traceIdsResponse, setTraceIdsResponse }}
    >
      {children}
    </GlobalStateContext.Provider>
  );
};
