
import React from "react";
import { useNavigate } from "react-router-dom";
import "./NotFound.css";

const NotFound = () => {
  const navigate = useNavigate();

  return (
    <div className="not-found-container">
      <div className="not-found-content">

        <div className="error-illustration">
          <span>4</span>
          <div className="error-circle">
            <i className="bi bi-search"></i>
          </div>
          <span>4</span>
        </div>

        <h2>Oops! Page Not Found</h2>

        <p>
          The page you are looking for doesn't exist,
          may have been moved, or is temporarily unavailable.
        </p>

        <div className="error-actions">
          <button
            className="btn-home"
            onClick={() => navigate("/")}
          >
            <i className="bi bi-house-door me-2"></i>
            Go to Dashboard
          </button>

          <button
            className="btn-back"
            onClick={() => navigate(-1)}
          >
            Go Back
          </button>
        </div>

        <div className="error-footer">
          ERP Reports | Enterprise Reporting System
        </div>

      </div>
    </div>
  );
};

export default NotFound;
