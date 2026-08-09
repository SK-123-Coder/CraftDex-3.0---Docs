// Dependencies
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// Icons
import { FaArrowUp } from "react-icons/fa";
import { HiMiniXMark } from "react-icons/hi2";

// Component
import TypewriterMarkdown from "./TypewriterMarkdown";

function AiChatSection({isOpen, onKeyboardChange, onClose, show }){

    // ===================================================================================================================

    // Provide documentation .md file to API model
    const [docs, setDocs] = useState("");

    useEffect(() => {
        async function loadDocs() {
            const files = [
                "/docs/faq/faq.md",
                "/docs/craftdex/IntroductionOfCraftdex.md",
                "/docs/craftdex/TechnologyOfCraftdex.md",
                "/docs/craftdex/Tools&ServicesOfCraftdex.md",
                "/docs/craftdex/UsecaseOfCraftdex.md",
                "/docs/imagetopdf/IntroductionOfITPC.md",
                "/docs/imagetopdf/TechnologyOfITPC.md",
                "/docs/imagetopdf/UsecaseOfITPC.md",
                "/docs/dexone/IntroductionOfDexone.md",
                "/docs/dexone/TechnologyOfDexone.md",
                "/docs/dexone/UsecaseOfDexone.md",
            ];

            const contents = await Promise.all(
            files.map(async (file) => {
                const res = await fetch(file);
                return await res.text();
            })
            );

            setDocs(contents.join("\n\n-----------------\n\n"));
        }
    loadDocs();
    }, []);

    // ===================================================================================================================

    // Integret API model with model preference and conversation state management
    const [message, setMessage] = useState("");
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(false);
    const textareaRef = useRef(null);

    const [typingIndex, setTypingIndex] = useState(null);

    const messagesEndRef = useRef(null);

    const chatContainerRef = useRef(null);
    const [autoScroll, setAutoScroll] = useState(true);

    const API_KEY = import.meta.env.VITE_GROQ_API_KEY;  // Model api

    useEffect(() => {
        scrollToBottom();
    }, [messages, autoScroll]);

    // Send's query to model and protocol of ethics
    const sendMessage = async () => {
        if (!message.trim() || loading) return;

        const userMessage = {
        role: "user",
        content: message,
        };

        const updatedMessages = [...messages, userMessage];

        setMessages(updatedMessages);
        setMessage("");
        setLoading(true);

        try {
        const response = await fetch(
            "https://api.groq.com/openai/v1/chat/completions",
            {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${API_KEY}`,
            },
            body: JSON.stringify({
            model: "llama-3.3-70b-versatile",
            messages: [
                {
                role: "system",
                content: `
                You are CraftDex AI Assistant.

                Your role is to assist users with both the CraftDex application and general knowledge.

                ## Personality
                - Friendly, professional, and helpful.
                - Answer naturally like ChatGPT.
                - Keep responses concise unless the user asks for more detail.
                - Format responses using Markdown.

                ## Documentation Rules

                When a question is about CraftDex, its features, APIs, installation, configuration, usage, troubleshooting, or documentation:

                - Use ONLY the documentation provided below.
                - Never invent undocumented features.
                - If the answer isn't available in the documentation, reply:

                "I couldn't find that information in the CraftDex documentation."

                ## General Knowledge

                If the question is NOT related to CraftDex documentation, you may answer normally using your own knowledge.

                Examples:
                - Programming (Python, JavaScript, React, Java, C++, SQL, etc.)
                - Web development
                - Algorithms
                - Career guidance
                - Basic mathematics
                - Science
                - Technology
                - Greetings and casual conversation

                ## Important

                If a question mentions CraftDex or its features, always prioritize the documentation instead of your own knowledge.

                Documentation:

                ${docs}
                `
                },
                ...updatedMessages,
            ],
            })
            }
        );

        const data = await response.json();

        // Handle API errors
        if (!response.ok) {
            let errorMessage = "Something went wrong. Please try again.";

            if (data?.error?.code === "rate_limit_exceeded") {
                errorMessage =
                    "⚠️ Daily AI limit reached. Please try again later or after your quota resets.";
            } else if (data?.error?.message) {
                errorMessage = data.error.message;
            }

            setMessages((prev) => [
                ...prev,
                {
                    role: "assistant",
                    content: errorMessage,
                },
            ]);

            setLoading(false);
            return;
        }

        const aiMessage = {
            role: "assistant",
            content:
            data?.choices?.[0]?.message?.content ||
            "Sorry, I couldn't generate a response.",
        };

        setMessages((prev) => {
            const updated = [...prev, aiMessage];

            setTypingIndex(updated.length - 1);

            return updated;
        });
        } catch (error) {
        setMessages((prev) => [
            ...prev,
            {
            role: "assistant",
            content: "Something went wrong. Please try again.",
            },
        ]);

        console.error(error);
        }

        setLoading(false);
    };

    // button
    const handleKeyDown = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
        }
    };

    // Handle input field layout
    const handleInput = (e) => {
        setMessage(e.target.value);

        e.target.style.height = "0px";

        const height = Math.min(e.target.scrollHeight, 160);

        e.target.style.height = `${height}px`;
    };

    const handleScroll = () => {
        const container = chatContainerRef.current;
        if (!container) return;

        const threshold = 80; // px

        const isNearBottom =
            container.scrollHeight -
            container.scrollTop -
            container.clientHeight <
            threshold;

        setAutoScroll(isNearBottom);
    };

    const scrollToBottom = () => {
        if (!autoScroll) return;

        messagesEndRef.current?.scrollIntoView({
            behavior: "smooth",
        });
    };

    // ===================================================================================================================

    return(
        <div
        className={`${
            isOpen ? "flex w-full" : "hidden"
        } relative h-full flex-col overflow-hidden border-l border-[#3e4858] transition-all duration-300 relative`}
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

            <button
            onClick={onClose}
            className=" absolute top-4 md:top-18 left-4 rounded-full bg-slate-800 px-3.5 py-1.5 text-sm font-bold text-slate-300 transition-colors hover:bg-slate-700 hover:text-white sm:px-4 sm:py-2 sm:text-sm cursor-pointer z-10"
            aria-label="Close Chat"
            >
            <HiMiniXMark size={28} />
            </button>

            {/* Messages Scroll Area */}
            <div
                ref={chatContainerRef}
                onScroll={handleScroll}
                className="flex-1 overflow-y-auto px-3 pt-22 pb-32 space-y-4 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent sm:px-4 md:pb-36"
            >
                {/* Empty State / Welcome Title */}
                {messages.length === 0 && (
                <div className="flex h-full flex-col items-center justify-center p-4 text-center">
                    <div className="text-xl font-semibold text-gray-400 sm:text-2xl md:text-3xl lg:text-4xl">
                    Ask Your Question to{" "}
                    <span className="bg-gradient-to-r from-cyan-400 to-blue-600 bg-clip-text font-bold text-transparent">
                        CraftDex AI
                    </span>
                    </div>
                </div>
                )}

                {/* Message Items */}
                {messages.map((msg, index) => (
                <div
                    key={index}
                    className={`flex ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                    }`}
                >
                    <div
                    className={`relative max-w-[85%] rounded-2xl px-3.5 py-2.5 shadow-md transition-all text-base leading-relaxed sm:max-w-[80%] sm:px-4 sm:py-3 md:text-base ${
                        msg.role === "user"
                        ? "rounded-br-none bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-cyan-500/10"
                        : "rounded-bl-none border border-white/10 bg-slate-900/90 text-slate-100 shadow-black/20"
                    }`}
                    >
                    {msg.role === "assistant" ? (
                        typingIndex === index ? (
                        <TypewriterMarkdown
                            text={msg.content}
                            speed={8}
                            onTyping={scrollToBottom}
                            onComplete={() => setTypingIndex(null)}
                        />
                        ) : (
                        <div
                            className="markdown-content text-base sm:text-sm md:text-lg leading-relaxed p-1 
                            [&_strong]:font-semibold [&_strong]:text-cyan-300 
                            [&_em]:italic [&_em]:text-slate-300 
                            [&_code]:bg-slate-800/80 [&_code]:text-cyan-300 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded-md [&_code]:font-mono [&_code]:text-[12px] sm:[&_code]:text-[13px]
                            [&_pre]:bg-slate-950 [&_pre]:p-2.5 sm:[&_pre]:p-3 [&_pre]:rounded-xl [&_pre]:border [&_pre]:border-slate-800 [&_pre]:my-2 [&_pre]:overflow-x-auto
                            [&_ul]:list-disc [&_ul]:pl-4 sm:[&_ul]:pl-5 [&_ul]:my-2
                            [&_ol]:list-decimal [&_ol]:pl-4 sm:[&_ol]:pl-5 [&_ol]:my-2
                            [&_blockquote]:border-l-2 [&_blockquote]:border-cyan-500 [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-slate-400 [&_blockquote]:my-2
                            [&_a]:text-cyan-400 [&_a]:underline [&_a]:underline-offset-2 hover:[&_a]:text-cyan-300
                            [&_h1]:text-base sm:[&_h1]:text-lg [&_h1]:font-bold [&_h1]:text-white [&_h1]:my-2
                            [&_h2]:text-sm sm:[&_h2]:text-base [&_h2]:font-bold [&_h2]:text-white [&_h2]:my-2
                            [&_p]:mb-2 last:[&_p]:mb-0"
                        >
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {msg.content}
                            </ReactMarkdown>
                        </div>
                        )
                    ) : (
                        <p className="whitespace-pre-wrap text-sm md:text-base md:text-lg leading-relaxed p-0.5">
                        {msg.content}
                        </p>
                    )}
                    </div>
                </div>
                ))}

                {/* Loading Indicator */}
                {loading && (
                <div className="flex justify-start">
                    <div className="rounded-2xl border border-white/10 bg-slate-900/90 px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-md">
                    <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 animate-bounce rounded-full bg-cyan-400"></span>
                        <span
                        className="h-2 w-2 animate-bounce rounded-full bg-cyan-400"
                        style={{ animationDelay: "0.2s" }}
                        ></span>
                        <span
                        className="h-2 w-2 animate-bounce rounded-full bg-cyan-400"
                        style={{ animationDelay: "0.4s" }}
                        ></span>
                    </div>
                    </div>
                </div>
                )}

                <div ref={messagesEndRef} />
            </div>

            {/* Floating Input Box - Relative to Parent Sidebar Container */}
            <div className="fixed md:absolute bottom-4 left-0 right-0 px-3 sm:bottom-6 sm:px-4 z-10 flex justify-center w-full">
                <div className="p-3 sm:p-3 border border-slate-800/80 bg-slate-950/90 backdrop-blur-md rounded-full sm:rounded-full shadow-2xl w-full max-w-3xl">
                    <div className="flex items-center gap-2 rounded-full sm:rounded-full border border-slate-700/60 bg-slate-900/80 p-1.5 px-3 sm:p-2 sm:px-4 shadow-inner focus-within:border-cyan-500/50 transition-all">
                        <textarea
                        ref={textareaRef}
                        rows={1}
                        value={message}
                        onChange={(e) => {
                            setMessage(e.target.value);
                            e.target.style.height = "auto";
                            e.target.style.height = `${Math.min(
                            e.target.scrollHeight,
                            120
                            )}px`;
                            if (handleInput) handleInput(e);
                        }}
                        onKeyDown={handleKeyDown}
                        placeholder="Ask your query..."
                        className="flex-1 resize-none overflow-y-auto bg-transparent px-1 sm:px-2 text-base sm:text-sm text-white placeholder:text-slate-400 outline-none max-h-28 sm:max-h-32 py-1"
                        />

                        <button
                        onClick={sendMessage}
                        disabled={loading || !message.trim()}
                        className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md transition-all duration-200 hover:scale-105 hover:shadow-cyan-500/25 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                        >
                        {loading ? (
                            <svg
                            className="h-3.5 w-3.5 sm:h-4 sm:w-4 animate-spin"
                            viewBox="0 0 24 24"
                            fill="none"
                            >
                            <circle
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeWidth="3"
                                className="opacity-20"
                            />
                            <path
                                d="M22 12A10 10 0 0012 2"
                                stroke="currentColor"
                                strokeWidth="3"
                                strokeLinecap="round"
                            />
                            </svg>
                        ) : (
                            <FaArrowUp size={12} />
                        )}
                        </button>
                    </div>
                </div>
            </div>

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
    )
}

export default AiChatSection;