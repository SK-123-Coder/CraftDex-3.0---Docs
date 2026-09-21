// Dependencies
import { useEffect, useRef, useState, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// Icons
import { FaArrowUp } from "react-icons/fa";
import { HiMiniXMark } from "react-icons/hi2";

// Component
import TypewriterMarkdown from "./TypewriterMarkdown";

function AiChatSection({ isOpen, onKeyboardChange, onClose, show }) {
  // ------------------------------------------------------------

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  const textareaRef = useRef(null);
  const [typingIndex, setTypingIndex] = useState(null);
  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);

  // Stores whether auto-scroll is enabled.
  const autoScrollRef = useRef(true);

  // Limits scroll checks to once per animation frame.
  const scrollTickingRef = useRef(false);

  // Cancels the current request when needed.
  const abortControllerRef = useRef(null);

  const API_KEY = import.meta.env.VITE_GROQ_API_KEY;

  // RAG API
  const RAG_API = "https://api.craftdex.in/api/embedding";

  // Groq model
  const GROQ_MODEL = "openai/gpt-oss-120b";

  // ------------------------------------------------------------

  // Get the top 5 relevant chunks from the RAG API
  const getRelevantContext = async (query, signal) => {
    const response = await fetch(RAG_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        userQuery: query,
      }),
      signal,
    });

    if (!response.ok) {
      const errorText = await response.text();

      throw new Error(`RAG API ${response.status}: ${errorText}`);
    }

    const data = await response.json();

    return data.results || [];
  };

  // ------------------------------------------------------------

  // Build context for the LLM
  const buildRAGContext = (results) => {
    if (!results.length) {
      return "No relevant information was found.";
    }

    return results
      .slice(0, 5)
      .map(
        (item, index) => `
                    --- Retrieved Chunk ${index + 1} ---

                    Section:
                    ${item.section || "Unknown"}

                    Content:
                    ${item.content || ""}
                `,
      )
      .join("\n");
  };

  // ------------------------------------------------------------
  // Scroll helpers
  // ------------------------------------------------------------

  const isNearBottom = () => {
    const container = chatContainerRef.current;

    if (!container) return true;

    const threshold = 80;

    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;

    return distanceFromBottom <= threshold;
  };

  const scrollToBottom = useCallback((behavior = "smooth", force = false) => {
    if (!force && !autoScrollRef.current) return;

    messagesEndRef.current?.scrollIntoView({
      behavior,
      block: "end",
    });
  }, []);

  // Turn auto-scroll back on when the user is near the bottom.
  const handleScroll = useCallback(() => {
    if (scrollTickingRef.current) return;

    scrollTickingRef.current = true;

    requestAnimationFrame(() => {
      scrollTickingRef.current = false;

      if (isNearBottom()) {
        autoScrollRef.current = true;
      }
    });
  }, []);

  // Disable auto-scroll when the user manually scrolls.
  const handleManualScrollIntent = useCallback((e) => {
    // Ignore scrolling inside the message input.
    if (e.target === textareaRef.current) return;

    autoScrollRef.current = false;
  }, []);

  // Reset the textarea height after sending a message.
  const resetTextareaHeight = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  // ------------------------------------------------------------

  // Send message
  const sendMessage = async () => {
    if (!message.trim() || loading) return;

    const userQuery = message.trim();

    const userMessage = {
      id: crypto.randomUUID?.() ?? `user-${Date.now()}`,
      role: "user",
      content: userQuery,
    };

    const updatedMessages = [...messages, userMessage];

    setMessages(updatedMessages);
    setMessage("");
    resetTextareaHeight();
    setLoading(true);

    // New messages always scroll to the latest reply.
    autoScrollRef.current = true;
    scrollToBottom("smooth", true);

    // Cancel the previous request before starting a new one.
    abortControllerRef.current?.abort();

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      // ------------------------------------------------------------
      // Step 1: Get the top 5 results from the RAG API
      // ------------------------------------------------------------

      // If RAG fails, continue without context.
      let results = [];

      try {
        results = await getRelevantContext(userQuery, controller.signal);
      } catch (ragError) {
        if (ragError.name === "AbortError") {
          throw ragError;
        }

        console.warn(
          "RAG retrieval failed, continuing without context:",
          ragError,
        );
      }

      // ------------------------------------------------------------
      // Step 2: Build the context
      // ------------------------------------------------------------

      const context = buildRAGContext(results);

      // ------------------------------------------------------------
      // Step 3: Send context to Groq
      // ------------------------------------------------------------

      if (!API_KEY) {
        throw new Error(
          "Missing Groq API key. Set VITE_GROQ_API_KEY in your environment.",
        );
      }

      const response = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${API_KEY}`,
          },

          signal: controller.signal,

          body: JSON.stringify({
            model: GROQ_MODEL,

            messages: [
              // System instructions
              {
                role: "system",

                content: `
    You are CraftDex AI Assistant.

    You are a RAG-based AI assistant.

    Use the retrieved knowledge below to answer the user's question.

    RULES:

    - For CraftDex-related questions, use ONLY the retrieved knowledge.
    - Do not invent CraftDex features or information.
    - Do not assume undocumented information.
    - If the retrieved knowledge does not contain the answer, say:

    "I couldn't find that information in the available CraftDex knowledge."

    - For general questions unrelated to CraftDex, you may answer using your general knowledge.
    - Keep answers concise and useful.
    - Use Markdown when appropriate.
    - Do not mention the retrieved chunks or internal RAG process to the user.

    RETRIEVED KNOWLEDGE:

    ${context}
    `,
              },

              // Send conversation history without the local ID.
              ...updatedMessages.map(({ role, content }) => ({
                role,
                content,
              })),
            ],

            temperature: 0.2,

            max_tokens: 2048,
          }),
        },
      );

      const data = await response.json();

      // ------------------------------------------------------------
      // Step 4: Handle Groq errors
      // ------------------------------------------------------------

      if (!response.ok) {
        console.error("Groq Error:", data);

        let errorMessage = "Something went wrong. Please try again.";

        if (data?.error?.code === "rate_limit_exceeded") {
          errorMessage = "⚠️ AI rate limit reached. Please try again later.";
        } else if (data?.error?.message) {
          errorMessage = data.error.message;
        }

        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID?.() ?? `assistant-${Date.now()}`,

            role: "assistant",

            content: errorMessage,
          },
        ]);

        return;
      }

      // ------------------------------------------------------------
      // Step 5: Get the AI response
      // ------------------------------------------------------------

      const aiContent =
        data?.choices?.[0]?.message?.content ||
        "Sorry, I couldn't generate a response.";

      // ------------------------------------------------------------
      // Step 6: Add the AI response
      // ------------------------------------------------------------

      setMessages((prev) => {
        const updated = [
          ...prev,
          {
            id: crypto.randomUUID?.() ?? `assistant-${Date.now()}`,

            role: "assistant",

            content: aiContent,
          },
        ];

        setTypingIndex(updated.length - 1);

        return updated;
      });
    } catch (error) {
      // Do not show an error for intentionally cancelled requests.
      if (error.name === "AbortError") {
        return;
      }

      console.error("RAG ERROR:", error);

      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID?.() ?? `assistant-${Date.now()}`,

          role: "assistant",

          content: error.message?.startsWith("Missing Groq API key")
            ? error.message
            : "⚠️ Unable to retrieve information right now. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // ------------------------------------------------------------

  // Cancel pending requests when the component unmounts.
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  // ------------------------------------------------------------

  // Handle Enter key
  const handleKeyDown = (e) => {
    // Ignore Enter while composing text with an IME.
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();

      sendMessage();
    }
  };

  // ------------------------------------------------------------
  // Auto-scroll when messages change
  // ------------------------------------------------------------

  useEffect(() => {
    if (!autoScrollRef.current) return;

    // Keep the view at the bottom while messages update.
    scrollToBottom("auto");
  }, [messages, scrollToBottom]);

  // Re-check the scroll position when the viewport changes.
  useEffect(() => {
    const handleResize = () => {
      if (autoScrollRef.current) {
        scrollToBottom("auto", true);
      }
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, [scrollToBottom]);

  // Listen for user scrolling without changing the JSX.
  useEffect(() => {
    const container = chatContainerRef.current;

    if (!container) return;

    const opts = {
      passive: true,
    };

    container.addEventListener("wheel", handleManualScrollIntent, opts);

    container.addEventListener("touchmove", handleManualScrollIntent, opts);

    // Also handle dragging the scrollbar.
    container.addEventListener("pointerdown", handleManualScrollIntent, opts);

    return () => {
      container.removeEventListener("wheel", handleManualScrollIntent);

      container.removeEventListener("touchmove", handleManualScrollIntent);

      container.removeEventListener("pointerdown", handleManualScrollIntent);
    };
  }, [handleManualScrollIntent]);

  // ------------------------------------------------------------

  return (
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
        className="h-full flex flex-col items-center pt-16 md:pt-18 px-3 pb-24"
      >
        <div className="w-full h-full max-w-4xl space-y-4 overflow-auto scrollbar-none">
          {/* Empty State / Welcome Title */}
          {messages.length === 0 && (
            <div className="flex min-h-[calc(100vh-180px)] items-center justify-center px-4 text-center">
              <div className="max-w-2xl">
                <h1 className="text-3xl font-semibold tracking-tight text-gray-500 sm:text-4xl md:text-5xl">
                  Ask anything about{" "}
                  <span className="font-bold">
                    Craft
                    <span className="text-blue-500">Dex</span>{" "}
                    <span className="bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-600 bg-clip-text text-transparent">
                      AI
                    </span>
                  </span>
                </h1>

                <p className="mt-4 text-sm text-gray-400 sm:text-base">
                  Get answers, explore ideas, and discover what CraftDex can do.
                </p>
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
                      className="markdown-content text-base sm:text-base md:text-lg leading-relaxed p-1 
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
      </div>

      {/* Floating Input Box - Relative to Parent Sidebar Container */}
      <div className="fixed md:absolute bottom-4 md:bottom-2 left-0 right-0 px-3 sm:bottom-6 sm:px-4 z-10 flex justify-center w-full">
        <div className="p-3 sm:p-3 border border-slate-800/80 bg-slate-950/90 backdrop-blur-md rounded-full sm:rounded-full shadow-2xl w-full max-w-3xl">
          <div className="flex items-center gap-2 rounded-full sm:rounded-full border border-slate-700/60 bg-slate-900/80 p-1.5 px-3 sm:p-2 sm:px-4 shadow-inner focus-within:border-cyan-500/50 transition-all">
            <textarea
              ref={textareaRef}
              rows={1}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);

                // Auto resize
                e.target.style.height = "auto";
                e.target.style.height = `${Math.min(
                  e.target.scrollHeight,
                  160,
                )}px`;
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
  );
}

export default AiChatSection;
