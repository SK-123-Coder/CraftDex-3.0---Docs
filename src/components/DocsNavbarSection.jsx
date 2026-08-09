// Icons
import { useState, useEffect, useRef } from "react";
import { FaBars } from "react-icons/fa";

function DocsNavbarSection({ isOn, onToggle, show, isOpen }){

    // ===================================================================================================================

    // local session id
    const [sessionId, setSessionId] = useState(null);

    useEffect(() => {
        // Read from storage after component mounts (prevents SSR / hydration mismatch)
        const storedSession = sessionStorage.getItem('sessionId');
        if (storedSession) {
            setSessionId(storedSession);
        }
    }, []);
    
    // ===================================================================================================================

    // For profile button content
    const fullName =
        sessionId?.user?.user_metadata?.name ||
        sessionId?.user?.user_metadata?.username ||
        "User";

    const initials = fullName
        .trim()
        .split(/\s+/)
        .map((word) => word[0])
        .filter(Boolean);

    const profileText =
        initials.length > 1
            ? `${initials[0]}${initials[initials.length - 1]}`
            : initials[0] || "U";

    // ===================================================================================================================

    const dropdownRef = useRef(null);

    // For profile dropdown icons behaviour
    const [Dropdown, setDropdown] = useState(false);

    useEffect(() => {
        let lastScrollY = window.scrollY;

        const handleClickOutside = (e) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(e.target)
            ) {
                setDropdown(false);
            }
        };

        const handleScroll = () => {
            // Close dropdown
            setDropdown(false);

            // Navbar show/hide
            const currentScrollY = window.scrollY;

            lastScrollY = currentScrollY;
        };

        document.addEventListener("mousedown", handleClickOutside);
        window.addEventListener("scroll", handleScroll, true);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            window.removeEventListener("scroll", handleScroll, true);
        };
    }, []);

    // ===================================================================================================================

    return(
        <div className={`flex justify-between items-center fixed top-0 w-full border-b border-[#3e4858] backdrop-blur-xl transition-transform duration-400 z-50 px-2 md:px-4 py-3 md:py-2 ${show ? "translate-y-0" : "-translate-y-full md:translate-y-0"} ${isOpen ? "hidden md:flex" : ""}`}>

            {/* topics toggle button & logo */}
            <div className="flex items-center gap-4">

                {/* topic toggle */}
                <button 
                    onClick={() => onToggle(!isOn)} 
                    className="md:hidden flex items-center justify-center cursor-pointer"
                >
                    <span
                        className={`block text-xl font-bold transition-transform duration-300 ease-in-out cursor-pointer ${
                        isOn ? "rotate-180" : "rotate-0"
                        }`}
                    >
                        {isOn ? "✕" : "☰"}
                    </span>
                </button>

                {/* Logo */}
                <span
                className="bg-gradient-to-r from-cyan-500 to-blue-600 bg-clip-text font-bold text-transparent text-lg md:text-xl flex justify-center items-center"
                >
                    CraftDex Docs
                </span>

            </div>

            <a
                href="https://craftdex.in"
                target="_blank"
                rel="noopener noreferrer"
                className="
                    group
                    inline-flex items-center gap-2
                    rounded-full
                    border border-cyan-400/30
                    bg-gradient-to-r from-cyan-500 to-blue-600
                    px-4 py-2
                    text-sm md:text-base
                    font-medium
                    text-white
                    backdrop-blur-md
                    transition-all duration-200
                    hover:border-cyan-400/60
                    hover:bg-cyan-500/10
                    hover:text-cyan-300
                "
            >
                <span>Try Services</span>
            </a>
            
        </div>
    )
}

export default DocsNavbarSection;