import React, { useState, useRef, useEffect } from "react";
import { FiSettings, FiBell } from "react-icons/fi"; // Import the settings and bell icons
import { FaUserCircle } from "react-icons/fa"; // Import the user avatar icon

const Navbar = () => {
  const [showDropdown, setShowDropdown] = useState(false); // State to toggle dropdown visibility
  const dropdownRef = useRef(null); // Reference for the dropdown menu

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

  return (
    <nav className="bg-gray-200 text-black p-4 shadow-md">
      <div className="flex justify-between items-center ">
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
                <button className="w-full text-left py-2 px-4 text-gray-700 hover:bg-gray-200">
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
