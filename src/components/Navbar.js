import React, { useState, useRef, useEffect, useContext } from "react";
import { FiSettings, FiBell } from "react-icons/fi"; // Import the settings and bell icons
import { FaUserCircle } from "react-icons/fa"; // Import the user avatar icon
import { auth } from "../firebase";
import { signOut } from "firebase/auth";
import { setAuthUser } from "../redux/slice/userSlice";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import logo from "../assets/bee-logo.svg";
import { GlobalStateContext } from "../Context/appContext";
import CustomUrl from "./Modals/CustomUrl";

const Navbar = () => {
  const [showDropdown, setShowDropdown] = useState(false); // State to toggle dropdown visibility
  const dropdownRef = useRef(null); // Reference for the dropdown menu
  // const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  // const toggleMobileMenu = () => setIsMobileMenuOpen(!isMobileMenuOpen);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const {
    baseUrl,
    setBaseUrl,
    isCustomUrlModal,
    setIsCustomUrlModal,
    closeCustomModal,
  } = useContext(GlobalStateContext);

  console.log("customUrlModal", isCustomUrlModal);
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
      <div className="container mx-auto flex justify-between items-center">
        {/* Left section with title and logo */}
        <div className="flex items-center space-x-4">
          {/* Playground 2.0 Text */}
          <h1 className="text-xl font-semibold">Playground 2.0</h1>

          {/* Bee Logo */}
          <div className="bee-logo">
            <Link to="#">
              <img
                src={logo}
                alt="bee logo"
                className="h-12 w-12 bg-transparent"
              />
            </Link>
          </div>
        </div>

        {/* Right section with icons (Settings, Notifications, User Avatar) */}
        <div className="flex items-center space-x-6">
          {/* Settings Icon - Only visible on large screens and above */}
          <div className="cursor-pointer hover:text-blue-500  lg:block">
            <FiSettings size={24} onClick={() => setIsCustomUrlModal(true)} />
          </div>
          {isCustomUrlModal ? (
            <CustomUrl
              baseUrl={baseUrl}
              setBaseUrl={setBaseUrl}
              setIsCustomUrlModal={setIsCustomUrlModal}
              isCustomUrlModal={isCustomUrlModal}
              closeCustomModal={closeCustomModal}
            />
          ) : null}
          {/* Notifications Icon - Only visible on large screens and above */}
          <div className="cursor-pointer hover:text-blue-500 hidden lg:block">
            <FiBell size={24} />
          </div>

          {/* User Avatar */}
          <div
            className="cursor-pointer hover:text-blue-500 relative"
            onClick={handleAvatarClick}
          >
            <FaUserCircle size={28} />
            {showDropdown && (
              <div
                ref={dropdownRef}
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
