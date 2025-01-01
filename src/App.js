import React, { useEffect } from "react";
import "./App.css";
import AppRouter from "./AppRoutes/AppRouter";

function App() {
  useEffect(() => {
    // Function to handle the popstate event (back/forward navigation)
    const handlePopState = (event) => {
      const shouldNavigate = window.confirm(
        "Are you sure you want to leave this page?"
      );
      if (shouldNavigate) {
        // Allow the navigation (back)
        window.history.go(-1); // Go back one step in history
      } else {
        // Prevent navigation by pushing the current state back to history
        window.history.pushState(null, null, window.location.pathname);
      }
    };

    // Function to handle page unload/refresh
    const handleBeforeUnload = (event) => {
      const confirmationMessage = "Are you sure you want to leave this page?";
      event.returnValue = confirmationMessage; // For modern browsers
      return confirmationMessage; // For legacy browsers
    };

    // Push the first state into the history stack (simulate initial navigation)
    const initHistoryState = () => {
      if (window.history.state === null) {
        // Push initial state into history so that popstate works
        window.history.pushState(null, null, window.location.pathname);
      }
    };

    // Initialize history state
    initHistoryState();

    // Listen for popstate (back/forward navigation) and beforeunload (refresh/close)
    window.addEventListener("popstate", handlePopState);
    window.addEventListener("beforeunload", handleBeforeUnload);

    // Simulate the initial popstate if the user tries to go back immediately after loading
    const onFirstLoad = () => {
      if (window.history.state === null) {
        // Add an initial state on the first load to trigger popstate
        window.history.pushState(null, null, window.location.pathname);
      }
    };

    // Trigger the onFirstLoad function immediately after the component mounts
    onFirstLoad();

    // Cleanup listeners on unmount
    return () => {
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []); // Empty dependency array ensures this effect runs only once when the app loads

  return <AppRouter />;
}

export default App;
