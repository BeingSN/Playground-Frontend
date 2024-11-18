import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { auth, db } from "../firebase";
import { signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { useDispatch } from "react-redux";

import { toast } from "react-toastify";
import { setAuthUser } from "../redux/slice/userSlice";

const SignIn = () => {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    if (errors[name]) {
      validateField(name, value); // Re-validate the field when the user is typing
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    validateField(name, value); // Validate field on blur (when the user leaves the field)
  };

  const validateField = (name, value) => {
    let formErrors = { ...errors };

    if (name === "email" && !value) {
      formErrors.email = "Email is required.";
    } else if (name === "password" && !value) {
      formErrors.password = "Password is required.";
    } else {
      // Clear the error if the field is valid
      delete formErrors[name];
    }

    setErrors(formErrors);
  };

  const validateForm = () => {
    let formErrors = {};
    if (!formData.email) formErrors.email = "Email is required.";
    if (!formData.password) formErrors.password = "Password is required.";
    return formErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formErrors = validateForm();
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }

    setLoading(true); // Start loading

    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        formData.email,
        formData.password
      );
      const user = userCredential.user;

      const idToken = await user.getIdToken();
      localStorage.setItem("authToken", idToken);

      const userDocRef = doc(db, "Users", user.uid);
      const userDocSnapshot = await getDoc(userDocRef);
      if (userDocSnapshot.exists()) {
        const userData = userDocSnapshot.data();
        console.log("data", userData);
        dispatch(setAuthUser(userData));
      }
      navigate("/");

      toast.success("User Logged In Successfully", {
        className: "bg-green-100 text-white",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "🚀",
      });
    } catch (err) {
      toast.error(err.message, {
        position: "top-right",
        autoClose: 3000,
        theme: "dark",
        icon: "❌",
      });
      console.error("Login error:", err);
    } finally {
      setLoading(false); // Stop loading
    }
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-100">
      <div className="w-full max-w-md p-8 bg-white rounded-lg shadow-md">
        <h2 className="text-2xl font-bold text-center mb-6">Sign In</h2>
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700">
              Email
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              onBlur={handleBlur} // Validate on blur
              className="w-full p-3 border border-gray-300 rounded-md mt-1"
              placeholder="Enter your email"
            />
            {errors.email && (
              <p className="text-red-500 text-xs mt-1">{errors.email}</p>
            )}
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700">
              Password
            </label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              onBlur={handleBlur} // Validate on blur
              className="w-full p-3 border border-gray-300 rounded-md mt-1"
              placeholder="Enter your password"
            />
            {errors.password && (
              <p className="text-red-500 text-xs mt-1">{errors.password}</p>
            )}
          </div>

          <button
            type="submit"
            className={`w-full py-3 text-white font-semibold rounded-md mt-6 ${
              loading ? "bg-gray-400" : "bg-blue-500 hover:bg-blue-600"
            }`}
            disabled={loading}
          >
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <div className="flex flex-col gap-2 items-center justify-center">
          <p className="mt-4 text-center text-sm text-gray-600">
            Don't have an account?&nbsp;
            <Link
              to="/signup"
              className="text-blue-500 hover:text-blue-600 font-semibold"
            >
              Sign Up
            </Link>
          </p>
          <p className="text-center text-sm text-gray-600">
            Forgot your password? &nbsp;
            <Link
              to="/reset-password"
              className="text-blue-500 hover:text-blue-600 text-md font-semibold"
            >
              Reset Password
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default SignIn;
