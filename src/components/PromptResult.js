import React, { useContext, useMemo } from "react";
import PromptResultTable from "./PromptResultTable";
import { GlobalStateContext } from "../Context/appContext";
import TraceIdTable from "./TraceIdTable";
import { strictFileMatch } from "../helpers";

const PromptResult = () => {
  const {
    selectedSubTab,
    playgroundCompareTraceIdsResponse,
    setplaygroundCompareTraceIdsResponse,
    selectedService,
    systemPrompt,
    selectedFileForPreview,
  } = useContext(GlobalStateContext);

  // Memoize the filtered results to prevent unnecessary recalculations
  const filteredTraceData = useMemo(() => {
    if (
      !selectedFileForPreview?.name ||
      !playgroundCompareTraceIdsResponse?.length
    ) {
      console.log("⚠️ No file selected or no responses available", {
        hasFile: !!selectedFileForPreview?.name,
        responseCount: playgroundCompareTraceIdsResponse?.length || 0,
      });
      return [];
    }

    console.log("🔍 Starting filtering process...");
    console.log("📄 Selected file:", selectedFileForPreview.name);
    console.log(
      "📊 Total trace responses:",
      playgroundCompareTraceIdsResponse.length
    );

    // Log all available files in responses for debugging
    console.log("📋 All files in trace responses:");
    playgroundCompareTraceIdsResponse.forEach((response, idx) => {
      const files = response?.data?.files || [];
      console.log(`  [${idx}]`, files);
    });

    const filtered = playgroundCompareTraceIdsResponse
      .map((traceResponse, originalIndex) => ({
        ...traceResponse,
        originalIndex,
      }))
      .filter((traceResponse) => {
        const traceFiles = Array.isArray(traceResponse?.data?.files)
          ? traceResponse.data.files
          : [];

        if (!traceFiles.length) {
          console.log(
            `⚠️ No files in trace response [${traceResponse.originalIndex}]`
          );
          return false;
        }

        // Check each file in the trace response using strict exact matching
        const matches = traceFiles.some((fileName) => {
          return strictFileMatch(fileName, selectedFileForPreview.name);
        });

        if (matches) {
          console.log(
            `✅ MATCH FOUND at index ${traceResponse.originalIndex}:`,
            `"${selectedFileForPreview.name}" matches one of:`,
            traceFiles
          );
        } else {
          console.log(
            `❌ NO MATCH at index ${traceResponse.originalIndex}:`,
            `"${selectedFileForPreview.name}" does not match any of:`,
            traceFiles
          );
        }

        return matches;
      });

    console.log(
      `\n📊 FILTERING COMPLETE: ${filtered.length} of ${playgroundCompareTraceIdsResponse.length} results match "${selectedFileForPreview.name}"`
    );

    if (filtered.length === 0) {
      console.error(
        `❌ ZERO MATCHES! Check if filename "${selectedFileForPreview.name}" exists in any trace response.`
      );
    }

    return filtered;
  }, [selectedFileForPreview, playgroundCompareTraceIdsResponse]);

  return (
    <>
      {selectedSubTab === "Schema" && <PromptResultTable />}
      {selectedSubTab === "Compare" && (
        <>
          {!selectedFileForPreview ? (
            <div className="flex items-center justify-center p-8 text-gray-500">
              <div className="text-center">
                <svg
                  className="mx-auto h-12 w-12 text-gray-400 mb-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
                <h3 className="text-lg font-medium">No file selected</h3>
                <p className="mt-2">
                  Please select a file from the preview panel to view results
                </p>
              </div>
            </div>
          ) : filteredTraceData.length === 0 ? (
            <div className="flex items-center justify-center p-8 text-gray-500">
              <div className="text-center">
                <svg
                  className="mx-auto h-12 w-12 text-gray-400 mb-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
                  />
                </svg>
                <h3 className="text-lg font-medium">No results available</h3>
                <p className="mt-2">
                  No processing results found for{" "}
                  <strong>{selectedFileForPreview.name}</strong>
                </p>
                <p className="mt-1 text-sm">
                  Please execute a query in the Schema tab first
                </p>
              </div>
            </div>
          ) : (
            filteredTraceData.map((traceResponse) => {
              const traceData = traceResponse?.data ?? {};

              return (
                <TraceIdTable
                  key={traceResponse?.traceId ?? traceResponse.originalIndex}
                  index={traceResponse.originalIndex}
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
            })
          )}
        </>
      )}
    </>
  );
};

export default PromptResult;
