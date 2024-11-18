import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  files: [], // This will store the file metadata (name, size, URL)
  tableFiles: [],
  // fileDataforUploadedFilePersistance
  status: "idle", // 'idle' | 'loading' | 'succeeded' | 'failed'
  error: null,
};

const fileSlice = createSlice({
  name: "files",
  initialState,
  reducers: {
    setUploadFiles: (state, action) => {
      state.files = action.payload; // Update the state with the file metadata
    },
    setTableFileUpload: (state, action) => {
      state.tableFiles.push(action.payload);
    },
  },
});

export const { setUploadFiles, setTableFileUpload } = fileSlice.actions;
export default fileSlice.reducer;
