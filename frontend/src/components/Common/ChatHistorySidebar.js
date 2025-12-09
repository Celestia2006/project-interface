import React from "react";
import { useNavigate } from "react-router-dom";

const ChatHistorySidebar = ({ chatHistory, onToggle }) => {
  const navigate = useNavigate();

  const handleChatClick = (result) => {
    navigate("/result", { state: { result } });
  };

  if (!chatHistory || chatHistory.length === 0) {
    return (
      <div className="chat-sidebar">
        <div className="chat-header">
          <h3>Scan History</h3>
          <button className="chat-toggle" onClick={onToggle}>
            ×
          </button>
        </div>
        <div className="no-chats">No scans yet. Start your first scan!</div>
      </div>
    );
  }

  return (
    <div className="chat-sidebar">
      <div className="chat-header">
        <h3>Recent Scans</h3>
        <button className="chat-toggle" onClick={onToggle}>
          ×
        </button>
      </div>
      <div className="chat-list">
        {chatHistory.slice(0, 5).map((chat, index) => (
          <div
            key={index}
            className="chat-item"
            onClick={() => handleChatClick(chat.result)}
          >
            <div className="chat-image">
              <img src={chat.result.imageUrl} alt="Plant scan" />
            </div>
            <div className="chat-info">
              <div className="chat-disease">
                {chat.result.disease.commonName}
              </div>
              <div className="chat-confidence">
                {((chat.result.disease.confidence || 0) * 100).toFixed(0)}%
                confidence
              </div>
              <div className="chat-date">{chat.date}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ChatHistorySidebar;
