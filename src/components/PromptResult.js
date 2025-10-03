import React, { useContext } from "react";
import PromptResultTable from "./PromptResultTable";
import { GlobalStateContext } from "../Context/appContext";
import TraceIdTable from "./TraceIdTable";

const PromptResult = () => {
  const {
    selectedSubTab,
    playgroundCompareTraceIdsResponse,
    setplaygroundCompareTraceIdsResponse,
    selectedService,
    // setSelectedService,
    systemPrompt,
    selectedFileForPreview,
    // setSystemPrompt,
  } = useContext(GlobalStateContext);

  // return (
  //   <>
  //     {" "}
  //     {/* Apply scroll to parent */}
  //     {selectedSubTab === "Schema" && <PromptResultTable />}
  //     {selectedSubTab === "Compare" && (
  //       <>
  //         {/* Filter the trace data before rendering */}
  //         {(() => {
  //           if (!selectedFileForPreview?.name) return null;

  //           const filteredTraceData = playgroundCompareTraceIdsResponse?.filter(
  //             (traceResponse) => {
  //               const traceFiles = Array.isArray(traceResponse?.data?.files)
  //                 ? traceResponse.data.files
  //                 : [];

  //               return traceFiles.some(
  //                 (fileName) => fileName === selectedFileForPreview.name
  //               );
  //             }
  //           );

  //           return filteredTraceData?.map((traceResponse, index) => {
  //             const traceData = traceResponse?.data ?? {};

  //             return (
  //               <TraceIdTable
  //                 key={traceResponse?.traceId ?? index}
  //                 index={index}
  //                 traceId={traceResponse?.traceId}
  //                 status={traceData.status}
  //                 step={traceData.step}
  //                 value={traceData.value}
  //                 query={traceData.query}
  //                 fulfilledData={traceData?.request_response?.result?.response}
  //                 files={traceData.files}
  //                 playgroundCompareTraceIdsResponse={
  //                   playgroundCompareTraceIdsResponse
  //                 }
  //                 setplaygroundCompareTraceIdsResponse={
  //                   setplaygroundCompareTraceIdsResponse
  //                 }
  //                 data={traceData}
  //                 estimated_time={traceData.estimated_time}
  //                 selectedService={selectedService}
  //                 systemPrompt={systemPrompt}
  //                 selectedFileForPreview={selectedFileForPreview}
  //               />
  //             );
  //           });
  //         })()}
  //       </>
  //     )}
  //   </>
  // );

  return (
    <>
      {" "}
      {/* Apply scroll to parent */}
      {selectedSubTab === "Schema" && <PromptResultTable />}
      {selectedSubTab === "Compare" && (
        <>
          {/* Filter the trace data before rendering */}
          {(() => {
            if (!selectedFileForPreview?.name) return null;

            // Normalize filenames to handle backend-added suffixes and extensions
            const normalize = (name) => {
              const justName = String(name || "")
                .split("/")
                .pop()
                .toLowerCase()
                .trim();
              const withoutExt = justName.replace(/\.[^/.]+$/, "");
              const withoutToken = withoutExt.replace(/_[a-z0-9]+$/i, "");
              return withoutToken;
            };

            const target = normalize(selectedFileForPreview.name);

            // Get filtered data with original indices
            const filteredTraceDataWithIndices =
              playgroundCompareTraceIdsResponse
                ?.map((traceResponse, originalIndex) => ({
                  ...traceResponse,
                  originalIndex, // Store the original index
                }))
                ?.filter((traceResponse) => {
                  const traceFiles = Array.isArray(traceResponse?.data?.files)
                    ? traceResponse.data.files
                    : [];

                  return traceFiles.some((fileName) => {
                    const candidate = normalize(fileName);
                    return (
                      candidate === target ||
                      candidate.startsWith(target) ||
                      target.startsWith(candidate)
                    );
                  });
                });

            return filteredTraceDataWithIndices?.map((traceResponse) => {
              const traceData = traceResponse?.data ?? {};

              return (
                <TraceIdTable
                  key={traceResponse?.traceId ?? traceResponse.originalIndex}
                  index={traceResponse.originalIndex} // Use original index instead of filtered index
                  traceId={traceResponse?.traceId}
                  status={traceData.status}
                  step={traceData.step}
                  value={traceData.value}
                  query={traceData.query}
                  fulfilledData={traceData?.request_response?.result?.response}
                  files={traceData.files}
                  playgroundCompareTraceIdsResponse={
                    playgroundCompareTraceIdsResponse
                  }
                  setplaygroundCompareTraceIdsResponse={
                    setplaygroundCompareTraceIdsResponse
                  }
                  data={traceData}
                  estimated_time={traceData.estimated_time}
                  selectedService={selectedService}
                  systemPrompt={systemPrompt}
                  selectedFileForPreview={selectedFileForPreview}
                />
              );
            });
          })()}
        </>
      )}
    </>
  );
};

export default PromptResult;
