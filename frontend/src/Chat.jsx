import { useState, useRef, useEffect } from "react";
import axios from "axios";
import ReactMarkdown from "react-markdown";
import "./Chat.css";

export default function Chat() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [listening, setListening] = useState(false);

  const chatEndRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing]);

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      console.warn("Speech Recognition not supported");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.continuous = false;

    recognition.onresult = (e) => {
      const text = e.results[0][0].transcript;
      setInput(text);
      sendMessage(text);
    };

    recognition.onend = () => setListening(false);

    recognitionRef.current = recognition;
  }, []);

  const speak = (text) => {
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 1;
    utter.pitch = 1;
    window.speechSynthesis.speak(utter);
  };

  const sendMessage = async (msg = input) => {
    if (!msg.trim()) return;

    const userMsg = { role: "user", content: msg };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setTyping(true);

    try {
      const res = await axios.post("http://127.0.0.1:8000/chat", {
        message: msg
      });

      const botMsg = { role: "assistant", content: res.data.reply };
      setMessages(prev => [...prev, botMsg]);

      speak(res.data.reply); // voice output
    } catch (err) {
      setMessages(prev => [...prev, {
        role: "assistant",
        content: " Error connecting to AI"
      }]);
    }

    setTyping(false);
  };

  const handleKey = (e) => {
    if (e.key === "Enter") sendMessage();
  };

  const startListening = () => {
    if (!recognitionRef.current) return;
    setListening(true);
    recognitionRef.current.start();
  };

  return (
    <div className="chat-container">
      <header className="chat-header">AI-Chatbot </header>

      <div className="chat-body">
        {messages.map((m, i) => (
          <div key={i} className={`message ${m.role}`}>
            <ReactMarkdown>{m.content}</ReactMarkdown>
          </div>
        ))}

        {typing && (
          <div className="message assistant typing">
            <span></span><span></span><span></span>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      <footer className="chat-input">
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Type or speak..."
        />

        <button onClick={sendMessage}>➤</button>

        <button
          className={listening ? "mic listening" : "mic"}
          onClick={startListening}
        >
          🎤
        </button>
      </footer>
    </div>
  );
}
