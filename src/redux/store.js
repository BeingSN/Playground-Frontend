// src/store.js
import { configureStore } from "@reduxjs/toolkit";
import { persistStore, persistReducer } from "redux-persist";
import storage from "redux-persist/lib/storage";
import { combineReducers } from "redux";
import fileReducer from "./slice/fileSlice";
import userSlice from "./slice/userSlice";

const persistConfig = {
  key: "root",
  storage, // Use localStorage for persistence
  blacklist: ["file"], // Optionally, blacklist the file state if you don't want to persist file data
};

const rootReducer = combineReducers({
  file: fileReducer,
  user: userSlice,
});

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  // Allow non-serializable data for specific actions or paths
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ["files/setUploadFiles", "files/setTableFileUpload"], // Ignore file-related actions
        ignoredPaths: ["file.files"], // Ignore file state paths
      },
    }),
});

export const persistor = persistStore(store);
