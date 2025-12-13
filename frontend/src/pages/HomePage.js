import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LanguageSelector, InfoModal } from '../components/Common';
import './HomePage.css';
import ChatHistorySidebar from '../components/Common/ChatHistorySidebar'; 
import "../components/Common/ChatHistorySidebar.css";
import logoutLogo from "../assets/log-out.png";



function HomePage({ user, onLogout }) {
  const navigate = useNavigate();
  const [showInfo, setShowInfo] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false); 
  const [chatHistory, setChatHistory] = useState([]); 

  const handleScanPlant = () => {
    navigate("/scan");
  };

  useEffect(() => {
    const saved = localStorage.getItem("plantScanHistory");
    if (saved) {
      setChatHistory(JSON.parse(saved));
    }
  }, []);

  return (
    <div className="home-page">
      <LanguageSelector />

      {/* Header */}
      <div className="home-header">
        <div className="header-top">
          <div className="user-greeting">
            <span className="greeting-icon">👋</span>
            <div>
              <p className="greeting-text">Welcome back,</p>
              <h2 className="user-name">
                {user?.name || user?.phone || "User"}
              </h2>
            </div>
          </div>
          <div className="header-actions">
            <button
              className="info-btn"
              onClick={() => setShowInfo(true)}
              aria-label="Information"
            >
              i
            </button>
            <button
              className="logout-btn"
              onClick={onLogout}
              aria-label="Logout"
            >
              <img src={logoutLogo} alt="Logout" className="logout-icon" />
            </button>
          </div>
        </div>
      </div>

      {/* Layout: left sidebar, centered main content */}
      <div className="home-layout">
        <div className="home-sidebar">
          <ChatHistorySidebar
            phone={user?.phone || localStorage.getItem("userPhone") || null}
            onSelect={(scan) =>
              navigate("/result", { state: { result: scan.result } })
            }
          />
        </div>

        <div className="home-main">
          {/* Hero Section */}
          <div className="hero-section">
            <div className="hero-illustration">
              <span className="hero-plant">🌿</span>
              <span className="hero-sparkle">✨</span>
            </div>
            <h1>Protect Your Crops</h1>
            <p>
              Scan your plants to detect diseases early and get expert
              recommendations
            </p>
          </div>

          {/* Scan Button */}
          <div className="scan-section">
            <button className="scan-plant-btn" onClick={handleScanPlant}>
              <span className="scan-icon">📷</span>
              <span className="scan-text">Scan Plant</span>
              <span className="scan-arrow">→</span>
            </button>
          </div>

          {/* How it works */}
          <div className="stats-section">
            <h3>How it works</h3>
            <div className="steps-grid">
              <div className="step-item">
                <span className="step-number">1</span>
                <span className="step-icon">📸</span>
                <p>Take Photo</p>
              </div>
              <div className="step-item">
                <span className="step-number">2</span>
                <span className="step-icon">🤖</span>
                <p>AI Analyzes</p>
              </div>
              <div className="step-item">
                <span className="step-number">3</span>
                <span className="step-icon">📊</span>
                <p>Get Results</p>
              </div>
              <div className="step-item">
                <span className="step-number">4</span>
                <span className="step-icon">🛡️</span>
                <p>Take Action</p>
              </div>
            </div>
          </div>

          {/* Tips */}
          <div className="tips-section">
            <h3>💡 Tips for Best Results</h3>
            <ul className="tips-list">
              <li>Take clear, well-lit photos of affected leaves.</li>
              <li>Get close to capture details of the problem.</li>
              <li>Include multiple leaves if possible.</li>
              <li>Avoid blurry or dark images.</li>
            </ul>
          </div>
        </div>
      </div>

      <InfoModal isOpen={showInfo} onClose={() => setShowInfo(false)} />
    </div>
  );

}

export default HomePage;
