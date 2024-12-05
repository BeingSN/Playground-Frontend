// import axios from "axios";
// import pLimit from "p-limit";
// import React, { useEffect, useRef, useState } from "react";
// import { useSelector } from "react-redux";
// import { toast } from "react-toastify";
// import { FaDownload } from "react-icons/fa";

// const SplitPdf = () => {
//   const [loading, setLoading] = useState(false);
//   console.log(loading);
//   const [traceIdsState, setTraceIds] = useState([]);
//   const [traceIdResponse, setTraceIdResponse] = useState([]);
//   const inProgressTraceIds = useRef(new Set());

//   const uploadedFiles = useSelector((state) => state?.file?.files);

//   const handleSubmit = async () => {
//     const traceIdsList = [];

//     if (!uploadedFiles || uploadedFiles.length === 0) {
//       toast.error("Please upload at least one file before executing.", {
//         className: "bg-red-100 text-red-600",
//         position: "top-right",
//         autoClose: 3000,
//         theme: "colored",
//         icon: "🚨",
//       });
//       return;
//     }

//     try {
//       setLoading(true);
//       const limit = pLimit(5);

//       const uploadPromises = uploadedFiles.map((file) =>
//         limit(async () => {
//           if (!(file instanceof File)) {
//             console.error("The file object is not a valid File instance");
//             return;
//           }

//           const formData = new FormData();
//           formData.append("file", file);
//           formData.append("enable_validation", "False");

//           try {
//             const response = await axios.post(
//               "https://a977-119-73-121-234.ngrok-free.app/v1/llm/invoices/async",
//               formData,
//               {
//                 headers: {
//                   Authorization:
//                     "Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm",
//                 },
//               }
//             );

//             const result = response.data;
//             if (result && result.trace_id) {
//               traceIdsList.push(result.trace_id);
//             }
//           } catch (error) {
//             console.error(`Error for file ${file.name}:`, error.message);
//             toast.error(`Error for ${file.name}: ${error.message}`, {
//               className: "bg-red-100 text-red-600",
//               position: "top-right",
//               autoClose: 3000,
//               theme: "colored",
//               icon: "🚨",
//             });
//           }
//         })
//       );

//       await Promise.allSettled(uploadPromises);

//       setTraceIds((prevState) => [...prevState, ...traceIdsList]);
//     } catch (error) {
//       console.error("Unexpected error:", error);
//       toast.error("An unexpected error occurred. Please try again.", {
//         className: "bg-red-100 text-red-600",
//         position: "top-right",
//         autoClose: 3000,
//         theme: "colored",
//         icon: "🚨",
//       });
//     } finally {
//       setLoading(false);
//     }
//   };

//   useEffect(() => {
//     handleSubmit();
//   }, [uploadedFiles]);

//   useEffect(() => {
//     const checkTraceStatus = async () => {
//       const limit = pLimit(10);

//       const checkSingleTraceId = async (traceId) => {
//         let status = "in_progress";

//         while (status === "in_progress") {
//           try {
//             const response = await fetch(
//               `https://a977-119-73-121-234.ngrok-free.app/v1/trace_id/${traceId}`,
//               {
//                 method: "GET",
//                 headers: {
//                   Authorization: `Bearer 20EbiWCqM8R8Cf8ioCwCjF89MmBrQVBJ5kYjR6ACMeSm`,
//                 },
//               }
//             );

//             if (!response.ok) {
//               throw new Error(`HTTP error! status: ${response.status}`);
//             }

//             const data = await response.json();

//             setTraceIdResponse((prevState) => {
//               const index = prevState.findIndex(
//                 (entry) => entry.traceId === traceId
//               );
//               if (index !== -1) {
//                 const updatedState = [...prevState];
//                 updatedState[index] = { traceId, data };
//                 return updatedState;
//               }
//               return [...prevState, { traceId, data }];
//             });

//             if (["fulfilled", "failed"].includes(data.status)) {
//               status = data.status;
//               setTraceIds((prevState) =>
//                 prevState.filter((id) => id !== traceId)
//               );

//               if (status === "failed") {
//                 console.log(`Trace ID ${traceId} has failed.`);
//               }

//               inProgressTraceIds.current.delete(traceId);
//             }
//           } catch (error) {
//             console.error(`Error checking trace ID ${traceId}:`, error);
//             status = "failed";
//             inProgressTraceIds.current.delete(traceId);
//           }

//           if (status === "in_progress") {
//             await new Promise((resolve) => setTimeout(resolve, 30000));
//           }
//         }
//       };

//       const newTraceIds = traceIdsState.filter(
//         (traceId) => !inProgressTraceIds.current.has(traceId)
//       );

//       newTraceIds.forEach((traceId) => inProgressTraceIds.current.add(traceId));

//       const promises = newTraceIds.map((traceId) =>
//         limit(() => checkSingleTraceId(traceId))
//       );

//       await Promise.all(promises);
//     };

//     if (traceIdsState.length > 0) {
//       checkTraceStatus();
//     }
//   }, [traceIdsState]);

//   const extractPdfFiles = () => {
//     return traceIdResponse.flatMap(
//       (response) => response.data?.pdf_files || []
//     );
//   };
//   const dummyFiles = [
//     {
//       fileName: "Invoice_001.pdf",
//       downloadUrl: "https://example.com/Invoice_001.pdf",
//     },
//     {
//       fileName: "Invoice_002.pdf",
//       downloadUrl: "https://example.com/Invoice_002.pdf",
//     },
//     {
//       fileName: "Report_003.pdf",
//       downloadUrl: "https://example.com/Report_003.pdf",
//     },
//     {
//       fileName: "Summary_004.pdf",
//       downloadUrl: "https://example.com/Summary_004.pdf",
//     },
//   ];

//   const pdfFiles = extractPdfFiles();

//   return (
//     // <>
//     //   <div className="text-center font-semibold mb-4">Split Pdf Component</div>
//     //   {loading && <div>Loading...</div>}
//     //   {pdfFiles.length > 0 && (
//     //     <table className="table-auto border-collapse border border-gray-300 w-full text-left">
//     //       <thead>
//     //         <tr>
//     //           <th className="border border-gray-300 px-4 py-2">File Name</th>
//     //           <th className="border border-gray-300 px-4 py-2">Actions</th>
//     //         </tr>
//     //       </thead>
//     //       <tbody>
//     //         {pdfFiles.map((pdf, index) => (
//     //           <tr key={index}>
//     //             <td className="border border-gray-300 px-4 py-2">
//     //               {pdf.fileName || `PDF File ${index + 1}`}
//     //             </td>
//     //             <td className="border border-gray-300 px-4 py-2">
//     //               <a
//     //                 href={pdf.downloadUrl}
//     //                 download
//     //                 className="text-blue-500 hover:underline flex items-center gap-1"
//     //               >
//     //                 <FaDownload />
//     //                 Download
//     //               </a>
//     //             </td>
//     //           </tr>
//     //         ))}
//     //       </tbody>
//     //     </table>
//     //   )}
//     // </>
//     <>
//       <table className="table-auto border-collapse border border-gray-300 w-full text-left">
//         <thead>
//           <tr>
//             <th className="border border-gray-300 px-4 py-2">File Name</th>
//             <th className="border border-gray-300 px-4 py-2">Actions</th>
//           </tr>
//         </thead>
//         <tbody>
//           {dummyFiles.map((file, index) => (
//             <tr key={index}>
//               <td className="border border-gray-300 px-4 py-2">
//                 {file.fileName}
//               </td>
//               <td className="border border-gray-300 px-4 py-2">
//                 <button
//                   download
//                   className="text-blue-500 hover:underline flex items-center gap-1"
//                 >
//                   <FaDownload />
//                 </button>
//               </td>
//             </tr>
//           ))}
//         </tbody>
//       </table>
//     </>
//   );
// };

// export default SplitPdf;
