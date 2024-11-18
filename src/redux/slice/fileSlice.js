import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  files: [], // This will store the file metadata (name, size, URL)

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
  },
});

export const { setUploadFiles } = fileSlice.actions;
export default fileSlice.reducer;
