import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import DesktopWidget from './DesktopWidget.jsx';
import './styles.css';

const isWidget = window.location.hash === '#widget';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {isWidget ? <DesktopWidget /> : <App />}
  </React.StrictMode>
);
