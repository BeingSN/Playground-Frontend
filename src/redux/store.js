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
};

const rootReducer = combineReducers({
  file: fileReducer,
  user: userSlice,
});

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
});

export const persistor = persistStore(store);
