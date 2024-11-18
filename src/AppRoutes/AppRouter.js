import React, { Suspense, lazy } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import SignUp from "../pages/Signup";
import ResetPassword from "../pages/ResetPassword";

// Lazy load components
const Login = lazy(() => import("../pages/Login"));
const Home = lazy(() => import("../pages/Home"));
const PrivateRoute = lazy(() => import("../PrivateRoute/PrivateRoute")); // Assuming it's inside components

// Define a fallback component while loading
const LoadingFallback = <div>Loading...</div>;

// Define the routes with lazy-loaded components
const router = createBrowserRouter([
  {
    path: "/login",
    element: (
      <Suspense fallback={LoadingFallback}>
        <Login />
      </Suspense>
    ),
  },
  {
    path: "/signup",
    element: (
      <Suspense fallback={LoadingFallback}>
        <SignUp />
      </Suspense>
    ),
  },
  {
    path: "/reset-password",
    element: (
      <Suspense fallback={LoadingFallback}>
        <ResetPassword />
      </Suspense>
    ),
  },
  {
    path: "/",
    element: (
      <Suspense fallback={LoadingFallback}>
        <PrivateRoute />
      </Suspense>
    ),
    children: [
      {
        path: "/",
        element: (
          <Suspense fallback={LoadingFallback}>
            <Home />
          </Suspense>
        ),
      },
    ],
  },
]);

const AppRouter = () => {
  return <RouterProvider router={router} />;
};

export default AppRouter;
