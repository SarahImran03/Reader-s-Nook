import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import axios from 'axios';

import DocumentViewer from './DocViewer';
import Login from './Login';
import Register from './Register';

function LibraryView({ handleLogout }) {
  const [showViewer, setShowViewer] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [userDocuments, setUserDocuments] = useState([]); 

  useEffect(() => {
    const fetchLibrary = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) return;

        const response = await axios.get('http://localhost:5000/api/upload', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        setUserDocuments(response.data); 
      } catch (error) {
        console.error('Error fetching library:', error);
      }
    };

    fetchLibrary();
  }, []);

  const openDocument = (doc) => {
    setSelectedDocument(doc);
    setShowViewer(true);
  };

  const closeViewer = () => {
    setShowViewer(false);
    setSelectedDocument(null);
  };

  if (showViewer) {
    return <DocumentViewer existingDoc={selectedDocument} onClose={closeViewer} />;
  }

  return (
    <div style={{ padding: '2rem', minHeight: '100vh' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #f8bbd0', paddingBottom: '1rem' }}>
        <h1 style={{ color: '#d81b60', margin: 0 }}>The Reader's Nook</h1>
        <button onClick={handleLogout} style={{ padding: '0.5rem 1.2rem', cursor: 'pointer', backgroundColor: 'transparent', border: '2px solid #9e9e9e', color: '#666', borderRadius: '8px', fontWeight: 'bold' }}>
          Logout
        </button>
      </header>

      <main style={{ marginTop: '4rem', textAlign: 'center' }}>
        <h2 style={{ color: '#d81b60', fontSize: '2.5rem', marginBottom: '0.5rem' }}>A world of words awaits...</h2>
        <p style={{ color: '#666', fontSize: '1.2rem' }}>your space to read in comfort</p>
        
        <div style={{ marginTop: '2rem', display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          {userDocuments.length > 0 ? (
            userDocuments.map((doc) => (
              <div
              key={doc._id}
              onClick={() => openDocument(doc)}
              style={{padding: '1rem 2rem', border: '2px solid #f8bbd0', backgroundColor: '#fff', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', color: '#d81b60', boxShadow: '0 4px 6px rgba(0,0,0,0.05)'}}>
                {doc.originalName}
              </div>
            ))
          ) : (
            <p style={{color: '#999', fontStyle: 'italic'}}>Your bookshelf is currently empty</p>
          )}
        </div>

        <button 
          style={{ padding: '0.8rem 1.5rem', marginTop: '2rem', cursor: 'pointer', backgroundColor: '#f06292', color: 'white', border: 'none', borderRadius: '8px', fontSize: '1.1rem', fontWeight: 'bold' }}
          onClick={() => openDocument(null)}
        >
          Upload New Document
        </button>
      </main>
    </div>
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
      <Routes>
        <Route path="/login" element={!isAuthenticated ? <Login setAuth={setIsAuthenticated} /> : <Navigate to="/" />} />
        <Route path="/register" element={!isAuthenticated ? <Register /> : <Navigate to="/" />} />
        <Route path="/" element={isAuthenticated ? <LibraryView handleLogout={handleLogout} /> : <Navigate to="/login" />} />
      </Routes>
    </Router>
  );
}