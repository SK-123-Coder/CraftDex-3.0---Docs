// Dependencies
import ReactMarkdown from "react-markdown";

// To render .md file
function MarkdownViewer({ content }) {
  return (
  <article className="prose prose-invert max-w-none">
    <ReactMarkdown>{content}</ReactMarkdown>
  </article>
  );
}

export default MarkdownViewer;