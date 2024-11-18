import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { setDoc, doc } from "firebase/firestore";
import { toast } from "react-toastify";
import { auth, db } from "../firebase";

const SignUp = () => {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    credits: 50,
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false); // Loading state
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    // Trigger validation on input change
    setErrors(validateForm({ ...formData, [name]: value }));
  };

  const handleBlur = () => {
    setErrors(validateForm(formData));
  };

  const validateForm = (data = formData) => {
    const trimmedPassword = data.password.trim();
    let formErrors = {};

    if (!data.fullName.trim()) formErrors.fullName = "Full Name is required.";
    if (!data.email.trim()) formErrors.email = "Email is required.";
    if (!trimmedPassword) formErrors.password = "Password is required.";
    if (trimmedPassword.length < 6)
      formErrors.password = "Password must be at least 6 characters.";
    if (trimmedPassword !== data.confirmPassword.trim())
      formErrors.confirmPassword = "Passwords do not match.";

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
      const { email, fullName, password, credits } = formData;
      await createUserWithEmailAndPassword(
        auth,
        email,
        password.trim(),
        credits
      );
      const user = auth.currentUser;

      if (user) {
        await setDoc(doc(db, "Users", user.uid), { email, fullName });
      }

      toast.success("User Registered Successfully", {
        position: "top-right",
        autoClose: 3000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        theme: "colored",
        icon: "🚀",
      });

      navigate("/login");
    } catch (err) {
      let errorMessage = "An error occurred. Please try again.";
      if (err.code === "auth/email-already-in-use") {
        errorMessage = "This email is already in use.";
      } else if (err.code === "auth/invalid-email") {
        errorMessage = "Invalid email format.";
      } else if (err.code === "auth/weak-password") {
        errorMessage = "Password should be at least 6 characters.";
      }

      toast.error(errorMessage, {
        position: "top-right",
        autoClose: 3000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        theme: "dark",
        icon: "❌",
      });
    } finally {
      setLoading(false); // End loading
    }
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-100">
      <div className="w-full max-w-md p-8 bg-white rounded-lg shadow-md">
        <h2 className="text-2xl font-bold text-center mb-6">Sign Up</h2>
        <form onSubmit={handleSubmit}>
          {["Full Name", "email", "password", "confirmPassword"].map(
            (field, index) => {
              return (
                <div key={index} className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 capitalize">
                    {field === "confirmPassword" ? "Confirm Password" : field}
                  </label>
                  <input
                    type={
                      field === "password" || field === "confirmPassword"
                        ? "password"
                        : "text"
                    }
                    name={field}
                    value={formData[field]}
                    onChange={handleChange}
                    onBlur={handleBlur} // Trigger validation on blur (when field loses focus)
                    className="w-full p-3 border border-gray-300 rounded-md mt-1"
                    placeholder={`Enter your ${
                      field === "confirmPassword" ? "password again" : field
                    }`}
                  />
                  {errors[field] && (
                    <p className="text-red-500 text-xs mt-1">{errors[field]}</p>
                  )}
                </div>
              );
            }
          )}
          <button
            type="submit"
            disabled={loading} // Disable while loading
            className={`w-full py-3 text-white font-semibold rounded-md mt-6 ${
              loading
                ? "bg-blue-400 cursor-not-allowed"
                : "bg-blue-500 hover:bg-blue-600"
            }`}
          >
            {loading ? "Registering..." : "Sign Up"}{" "}
            {/* Button text based on loading state */}
          </button>
        </form>
        <div className="flex flex-col gap-2 items-center justify-center">
          <p className="mt-4 text-center text-sm text-gray-600">
            Already have an account?{" "}
            <Link
              to="/login"
              className="text-blue-500 hover:text-blue-600 font-semibold"
            >
              Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default SignUp;
