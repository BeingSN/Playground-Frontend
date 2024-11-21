import React, { useState, useRef, useEffect } from "react";
import { FiSettings, FiBell } from "react-icons/fi"; // Import the settings and bell icons
import { FaUserCircle } from "react-icons/fa"; // Import the user avatar icon
import { auth } from "../firebase";
import { signOut } from "firebase/auth";
import { setAuthUser } from "../redux/slice/userSlice";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import logo from "../assets/bee-logo.svg";

const Navbar = () => {
  const [showDropdown, setShowDropdown] = useState(false); // State to toggle dropdown visibility
  const dropdownRef = useRef(null); // Reference for the dropdown menu

  const dispatch = useDispatch();
  const navigate = useNavigate();

  // Toggle the dropdown visibility when clicking the avatar
  const handleAvatarClick = () => {
    setShowDropdown(!showDropdown);
  };

  // Close the dropdown if clicked outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false); // Close the dropdown if clicked outside
      }
    };

    // Attach the event listener
    document.addEventListener("mousedown", handleClickOutside);

    // Cleanup the event listener on component unmount
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleLogOut = async () => {
    try {
      await signOut(auth);
      dispatch(setAuthUser(null));
      localStorage.removeItem("authToken");
      localStorage.removeItem("agentData");
      navigate("/login");
      toast.success("User Logged out Successfully", {
        className: "bg-green-100 text-white",
        position: "top-right",
        autoClose: 3000,
        theme: "colored",
        icon: "🚀",
      });
    } catch (error) {
      console.error("Error logging out:", error);
    }
  };

  return (
    <nav className="bg-brand text-black p-4 shadow-md">
      <div className="flex justify-between items-center container m-auto">
        {/* Left section with title */}
        <div>
          <h1 className="text-xl font-semibold">Playground 2.0</h1>
        </div>

        {/* Right section with icons */}
        <div className="flex items-center  gap-10">
          {/* Settings Icon */}
          <div className="cursor-pointer hover:text-blue-500">
            <FiSettings size={24} />
          </div>
          <div className="bee-logo">
            <Link to="#">
              <img src={logo} alt="bee logo" className="h-12 w-12 bg-transparent" />
            </Link>
          </div>

          {/* Notifications Icon */}
          <div className="cursor-pointer hover:text-blue-500">
            <FiBell size={24} />
          </div>

          {/* User Avatar Icon */}
          <div
            className="cursor-pointer hover:text-blue-500 relative"
            onClick={handleAvatarClick}
          >
            <FaUserCircle size={28} />
            {/* Dropdown Menu */}
            {showDropdown && (
              <div
                ref={dropdownRef} // Attach ref to the dropdown menu
                className="absolute right-0 mt-2 w-40 bg-white border rounded-md shadow-lg"
              >
                <button
                  onClick={handleLogOut}
                  className="w-full text-left py-2 px-4 text-gray-700 hover:bg-gray-200"
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
