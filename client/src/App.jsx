import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import DocumentViewer from './DocViewer';
import Login from './Login';
import Register from './Register';

function LibraryView() {
  const [showViewer, setShowViewer] = useState(false);
  
  return (
    <main style={{ marginTop: '4rem', textAlign: 'center' }}>
      {!showViewer ? (
        <>
          <h2 style={{ color: '#d81b60', fontSize: '2.5rem', marginBottom: '0.5rem' }}>A world of words awaits...</h2>
          <p style={{ color: '#666', fontSize: '1.2rem' }}>your space to read in comfort</p>
          <button 
            style={{ padding: '0.8rem 1.5rem', marginTop: '2rem', cursor: 'pointer', backgroundColor: '#f06292', color: 'white', border: 'none', borderRadius: '8px', fontSize: '1.1rem', fontWeight: 'bold' }}
            onClick={() => setShowViewer(true)}
          >
            Upload Document
          </button>
        </>
      ) : (
        <DocumentViewer />
      )}
    </main>
  );
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(!!localStorage.getItem('token'));

  const handleLogout = () => {
    localStorage.removeItem('token');
    setIsAuthenticated(false);
  };

  return (
    <Router>
      <div style={{ padding: '2rem', minHeight: '100vh' }}>
        
        {/* the navigation bar */}
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #f8bbd0', paddingBottom: '1rem' }}>
          <h1 style={{ color: '#d81b60', margin: 0 }}>The Reader's Nook</h1>
          <div>
            {!isAuthenticated ? (
              <>
                <Link to="/login">
                  <button style={{ marginRight: '1rem', padding: '0.5rem 1.2rem', cursor: 'pointer', backgroundColor: 'transparent', border: '2px solid #f06292', color: '#d81b60', borderRadius: '8px', fontWeight: 'bold' }}>Login</button>
                </Link>
                <Link to="/register">
                  <button style={{ padding: '0.5rem 1.2rem', cursor: 'pointer', backgroundColor: '#f06292', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold' }}>Register</button>
                </Link>
              </>
            ) : (
              <button onClick={handleLogout} style={{ padding: '0.5rem 1.2rem', cursor: 'pointer', backgroundColor: 'transparent', border: '2px solid #9e9e9e', color: '#666', borderRadius: '8px', fontWeight: 'bold' }}>
                Logout
              </button>
            )}
          </div>
        </header>
        
        {/* all the routes */}
        <Routes>
          <Route path="/login" element={!isAuthenticated ? <Login setAuth={setIsAuthenticated} /> : <Navigate to="/" />} />
          <Route path="/register" element={!isAuthenticated ? <Register /> : <Navigate to="/" />} />
          <Route path="/" element={isAuthenticated ? <LibraryView /> : <Navigate to="/login" />} />
        </Routes>
        
      </div>
    </Router>
  );
}