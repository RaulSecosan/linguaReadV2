import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import AuthBoundary from "./AuthBoundary.jsx";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AuthBoundary><App /></AuthBoundary>
  </React.StrictMode>,
);
