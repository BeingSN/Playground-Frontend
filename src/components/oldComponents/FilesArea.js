import React from "react";
import UploadFile from "./UploadFile";
import UploadedFiles from "./UploadedFiles";
import Prompt from "./Prompt";

const FilesArea = () => {
  return (
    <>
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex justify-center gap-4 p-16">
          <UploadFile />
          <UploadedFiles />
          <Prompt />
        </div>
      </div>
    </>
  );
};

export default FilesArea;
