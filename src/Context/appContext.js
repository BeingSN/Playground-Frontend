import React, { createContext, useState, useEffect } from "react";
import { generateUUID } from "../helpers";

// Create a context
export const GlobalStateContext = createContext();

export const GlobalStateProvider = ({ children }) => {
  const [traceIdsResponse, setTraceIdsResponse] = useState([]);
  const [freeFormtraceIdsResponse, setFreeFormTraceIdsResponse] = useState([]);

  const [secondaryFiles, setSecondaryFiles] = useState([]);
  const [activeTabName, setActiveTabName] = useState("Vendor Identifier");
  const [selectedSubTab, setSelectedSubTab] = useState("Schema");
  const [allPrimaryFiles, setAllPrimaryFiles] = useState([]);
  const [selectedFileForPreview, setselectedFileForPreview] = useState(null);
  const [compareTabLoading, setCompareTabLoading] = useState(false);
  const [
    playgroundCompareTraceIdsResponse,
    setplaygroundCompareTraceIdsResponse,
  ] = useState([]);
  const [selectedService, setSelectedService] = useState(
    "vision_quest;minicmp2_6"
  );
  const [systemPrompt, setSystemPrompt] = useState("");
  const [files, setFiles] = useState([]);

  // Confidence score toggle with persistence
  const [enableConfidenceScore, setEnableConfidenceScore] = useState(() => {
    const saved = localStorage.getItem("enableConfidenceScore");
    return saved ? JSON.parse(saved) : false;
  });

  const [baseUrl, setBaseUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [isCustomUrlModal, setIsCustomUrlModal] = useState(false);
  const [parsedItems, setParsedItems] = useState([]);
  const [generatedCurlCommand, setGeneratedCurlCommand] = useState("");
  const [splitPdfApiResponses, setSplitApiResponses] = useState([]);

  const [items, setItems] = useState([
    {
      prompt: "",
      column: "",
      name: "",
      isMandatory: null, // New field for mandatory/optional (true=mandatory, false=optional, null=unselected)
      result: "",
      showIcon: false,
      isTablePrompt: false,
      children: [],
      promptOrder: 1, // Add promptOrder field
      isRequired: null, // Updated field name (was isMandatory)
      dataType: "string",
      confidenceThreshold: null,
      id: generateUUID(),
    },
  ]);

  const addSecondaryFiles = (newFiles) => {
    setSecondaryFiles((prev) => [...prev, ...newFiles]);
  };

  const deleteSecondaryFile = (fileName) => {
    setSecondaryFiles((prev) => prev.filter((file) => file.name !== fileName));
  };

  const closeCustomModal = () => {
    setIsCustomUrlModal(false);
  };

  // Persist confidence score checkbox state to localStorage
  useEffect(() => {
    localStorage.setItem(
      "enableConfidenceScore",
      JSON.stringify(enableConfidenceScore)
    );
  }, [enableConfidenceScore]);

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
        selectedSubTab,
        setSelectedSubTab,
        selectedFileForPreview,
        setselectedFileForPreview,
        allPrimaryFiles,
        setAllPrimaryFiles,
        playgroundCompareTraceIdsResponse,
        setplaygroundCompareTraceIdsResponse,
        selectedService,
        setSelectedService,
        systemPrompt,
        setSystemPrompt,
        compareTabLoading,
        setCompareTabLoading,
        files,
        setFiles,
        items,
        setItems,
        parsedItems,
        setParsedItems,
        generatedCurlCommand,
        setGeneratedCurlCommand,
        splitPdfApiResponses,
        setSplitApiResponses,
        enableConfidenceScore,
        setEnableConfidenceScore,
      }}
    >
      {children}
    </GlobalStateContext.Provider>
  );
};
