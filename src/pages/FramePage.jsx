// Depencies
import { useState, useRef, useEffect } from "react";

// components
import DocsNavbarSection from '../components/DocsNavbarSection';
import TopicsSection from '../components/TopicsSection';
import MarkdownViewer from '../components/MarkdownViewer'
import AiChatSection from '../components/AiChatSection'

// Icons
import { IoSparklesSharp } from "react-icons/io5";

// Lib
import { supabase } from "../lib/supabaseClient";

function Framepage(){

    // ===================================================================================================================
    
    // Render .md file on middle section with toggle & search feature
    const [selectedFile, setSelectedFile] = useState(
        "CraftDex/introduction_of_craftdex.md"
    );

    const [markdown, setMarkdown] = useState("");
    const [loading, setLoading] = useState(false);

    const cache = useRef({});

    useEffect(() => {
        if (!selectedFile) return;

        async function loadMarkdown() {

            // Already cached
            if (cache.current[selectedFile]) {
                setMarkdown(cache.current[selectedFile]);
                return;
            }

            setLoading(true);

            try {

                // Get public URL from Supabase Storage
                const { data } = supabase
                    .storage
                    .from("docs_files")
                    .getPublicUrl(selectedFile);

                if (!data?.publicUrl) {
                    throw new Error("Could not get public URL");
                }

                // Fetch Markdown
                const res = await fetch(data.publicUrl);

                if (!res.ok) {
                    throw new Error("Failed to load markdown");
                }

                const text = await res.text();

                // Cache
                cache.current[selectedFile] = text;

                // Render
                setMarkdown(text);

            } catch (err) {

                console.error("Markdown loading error:", err);

                setMarkdown("# Failed to load document");

            } finally {

                setLoading(false);
            }
        }

        loadMarkdown();

    }, [selectedFile]);

    // ===================================================================================================================

    // 1. Parent manages the state
    const [isOn, setIsOn] = useState(false);

    // ===================================================================================================================

    const [activeSection, setActiveSection] = useState(null);       

    useEffect(() => {
        if (activeSection) {
            setIsOn(false); // e.g., Close mobile drawer/sidebar when a section is picked
        }
    }, [activeSection]);

    // ===================================================================================================================

    // For navbar behaviour when scroll event
    const [show, setShow] = useState(true);
    const scrollContainerRef = useRef(null);

    useEffect(() => {
        const container = scrollContainerRef.current;
        if (!container) return;

        // 2. Track container's scrollTop instead of window.scrollY
        let lastScrollTop = container.scrollTop;
        let ticking = false;

        const handleScroll = () => {
            if (!ticking) {
                window.requestAnimationFrame(() => {
                const currentScrollTop = container.scrollTop;

                // Ignore negative values (mobile bounce)
                if (currentScrollTop <= 0) {
                    setShow(true);
                } 
                // Check scroll direction with threshold
                else if (currentScrollTop > lastScrollTop + 5) {
                    setShow(false); // Scrolling down inside container
                } else if (currentScrollTop < lastScrollTop - 5) {
                    setShow(true);  // Scrolling up inside container
                }

                lastScrollTop = currentScrollTop;
                ticking = false;
                });

                ticking = true;
            }
        };

        // 3. Attach listener directly to the container
        container.addEventListener("scroll", handleScroll, { passive: true });

        return () => {
        container.removeEventListener("scroll", handleScroll);
        };
    }, []);

    // ===================================================================================================================

    // 1. Parent manages the state
    const [isOpen, setIsOpen] = useState(false);

    return(
        <div className="relative w-screen h-screen">

            {/* AI chat section toggle button */}
            <button 
                onClick={() => setIsOpen(!isOpen)}
                className={`fixed bottom-6 right-4 md:right-6 z-10 flex items-center gap-2 rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/20 transition-all duration-300 hover:scale-105 hover:shadow-cyan-500/40 active:scale-95 border border-cyan-400/30 cursor-pointer ${isOpen ? "hidden" : ""}`}
            >
                <IoSparklesSharp className="h-4 w-4 text-cyan-100" />
                <span>CraftDex AI</span>
            </button>

            {/* Navbar section */}
            <DocsNavbarSection isOn={isOn} onToggle={setIsOn} show={show} isOpen={isOpen} />

            {/* Main section */}
            <div className={`flex w-full h-full ${isOn ? "" : "flex-col items-center md:flex-row"}`}>

                {/* Topic section component */}
                <TopicsSection
                    isOn={isOn}
                    onSelectFile={setSelectedFile}
                    activeFile={selectedFile}
                    setActiveSection={setActiveSection}
                />

                {/* MD file render section */}
                <div
                    ref={scrollContainerRef}
                    className={`
                        flex-1 h-full overflow-y-auto scroll-smooth
                        pt-24 pb-28 sm:pt-20 md:pt-24 
                        px-4 sm:px-6 md:px-10 lg:px-16 
                        pb-12 mx-auto w-full
                        transition-all duration-300
                        ${isOn ? "hidden" : "block"}
                        [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden
                        ${isOpen ? "hidden" : ""}
                    `}
                >

                    {/* top dark border */}
                    <div
                    className={`
                        md:hidden fixed top-0 left-0 right-0
                        h-40 md:h-15
                        bg-gradient-to-b from-[#0B1220] via-[#0B1220]/40
                        transition-all duration-500 ease-in-out
                        ${
                        show
                            ? "opacity-0 -translate-y-4 pointer-events-none"
                            : "opacity-100 translate-y-0"
                        }
                    `}
                    />

                    {loading ? (                    
                        <div className="h-full flex justify-center items-center">
                            <div className="w-8 h-8 border-4 border-gray-300 border-t-gray-700 rounded-full animate-spin"></div>
                        </div>
                    ) : (
                        <div className="prose prose-invert max-w-none text-base sm:text-base leading-relaxed">
                            <MarkdownViewer content={markdown} />
                        </div>
                    )}


                    {/* Bottom dark border */}
                    <div
                    className={`
                        md:hidden fixed bottom-0 left-0 right-0
                        h-40 md:h-15
                        bg-gradient-to-t from-[#0B1220] via-[#0B1220]/40
                        transition-all duration-500 ease-in-out
                    `}
                    />
                </div>

                {/* Ai chat section */}
                <AiChatSection 
                    isOpen={isOpen}
                    onClose={() => setIsOpen(false)}
                />
            </div>

        </div>
    )
}

export default Framepage;