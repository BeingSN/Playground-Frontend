import React, { createContext, useState } from "react";

// Create a context
export const GlobalStateContext = createContext();

export const GlobalStateProvider = ({ children }) => {
  const [traceIdsResponse, setTraceIdsResponse] = useState([]);
  const [freeFormtraceIdsResponse, setFreeFormTraceIdsResponse] = useState([]);

  const [secondaryFiles, setSecondaryFiles] = useState([]);
  const [activeTabName, setActiveTabName] = useState("Vendor's Name");

  const [baseUrl, setBaseUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [isCustomUrlModal, setIsCustomUrlModal] = useState(false);
  const [selectedService, setSelectedService] = useState(
    "vision_quest;minicmp2_6"
  );

  const addSecondaryFiles = (newFiles) => {
    setSecondaryFiles((prev) => [...prev, ...newFiles]);
  };

  const deleteSecondaryFile = (fileName) => {
    setSecondaryFiles((prev) => prev.filter((file) => file.name !== fileName));
  };

  const closeCustomModal = () => {
    setIsCustomUrlModal(false);
  };

  return (
    <GlobalStateContext.Provider
      value={{
        traceIdsResponse,
        setTraceIdsResponse,
        secondaryFiles, // Expose secondary files state
        setSecondaryFiles,
        addSecondaryFiles,
        deleteSecondaryFile,
        activeTabName,
        setActiveTabName,
        freeFormtraceIdsResponse,
        setFreeFormTraceIdsResponse,
        baseUrl,
        setBaseUrl,
        isCustomUrlModal,
        setIsCustomUrlModal,
        closeCustomModal,
        apiKey,
        setApiKey,
        selectedService,
        setSelectedService,
      }}
    >
      {children}
    </GlobalStateContext.Provider>
  );
};
