import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import ePub from 'epubjs';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/TextLayer.css';
import 'react-pdf/dist/Page/AnnotationLayer.css';

import AudioEngine from './AudioEngine';
import Corkboard from './Corkboard';

pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

export default function DocumentViewer({onClose, existingDoc}) {
  const [file, setFile] = useState(null);
  const [documentData, setDocumentData] = useState(existingDoc || null);
  
  const [rendition, setRendition] = useState(null);
  const [pageNum, setPageNum] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  
  const [selection, setSelection] = useState({ visible: false, text: '', cfi: '' });
  const [definition, setDefinition] = useState('');
  const [noteText, setNoteText] = useState('');
  const [showNoteInput, setShowNoteInput] = useState(false);
  
  const [activeTab, setActiveTab] = useState('reader');
  
  const [notes, setNotes] = useState([]);
  const [activeNote, setActiveNote] = useState(null);

  const viewerRef = useRef(null);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      alert("Please select a file to upload first.");
      return;
    }
    const formData = new FormData();
    formData.append('document', file);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        alert("Authentication error: No token found. Please log in again.");
        return;
      }
      const response = await axios.post('http://localhost:5000/api/upload', formData, {
        headers: { 
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${token}`
        }
      });
      const uploadedDoc = response.data.document || response.data;
      const guaranteedData = {
        ...uploadedDoc,
        fileUrl: response.data.fileUrl || uploadedDoc.fileUrl
      };

      setDocumentData(guaranteedData);
      setPageNum(1); 
      setSelection({ visible: false, text: '', cfi: '' }); 
    } catch (error) {
      console.error('Upload failed details:', error);
      const errorMessage = error.response?.data?.error || error.message;
      alert('Upload failed: ${errorMessage}');
    }
  };

  useEffect(() => {
    const fetchNotes = async () => {
      if (!documentData) return;
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get(`http://localhost:5000/api/notes?documentUrl=${documentData.fileUrl}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        setNotes(response.data);
      } catch (error) {
        console.error('Failed to fetch notes:', error);
      }
    };
    fetchNotes();
  }, [documentData]);

  const fetchDefinition = async (word) => {
    if (!word) return;
    try {
      const firstSegment = String(word).trim().split(/\s+/)[0];
      const cleanWord = firstSegment.replace(/[^a-zA-Z-]/g, '').toLowerCase();
      console.log("Looking up cleaned word:", cleanWord);
      
      if (!cleanWord) {
        setDefinition("No valid word selected.");
        return;
      }
      
      const response = await axios.get(`https://api.dictionaryapi.dev/api/v2/entries/en/${cleanWord}`);
      const def = response.data?.[0]?.meanings?.[0]?.definitions?.[0]?.definition;
      setDefinition(def || "Definition not found-1.");
    } catch (error) {
      console.error('Dictionary API error:', error);
      setDefinition("Definition not found-2.");
    }
  };

  const handleSaveNote = async (type) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        alert("You must be logged in to save notes.");
        return;
      }

      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const decodedToken = JSON.parse(window.atob(base64));
      const actualUserId = decodedToken.id || decodedToken._id; 

      await axios.post('http://localhost:5000/api/notes', {
        userId: actualUserId,
        documentUrl: documentData.fileUrl,
        type: type, 
        text: type === 'sticky' ? noteText : selection.text,
        cfiRange: selection.cfi
      }, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const response = await axios.post('http://localhost:5000/api/notes', {
        userId: actualUserId,
        documentUrl: documentData.fileUrl,
        type: type,
        text: type === 'sticky' ? noteText : selection.text,
        cfiRange: selection.cfi
      }, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.data && response.data.note) {
        setNotes(prev => [...prev, response.data.note]);
      }

      if (rendition && type === 'highlight' && documentData.originalName.endsWith('.epub')) {
         rendition.annotations.highlight(selection.cfi, {}, () => {});
      }
      setSelection({ visible: false, text: '', cfi: '' });
      setNoteText('');
      setShowNoteInput(false);
      setDefinition('');
      alert(`${type === 'sticky' ? 'Note' : 'Highlight'} saved!`);
    } catch (error) {
      console.error('Failed to save note:', error.response?.data || error.message);
      alert("Failed to save note. Check console for details.");
    }
  };

  const handleNoteClick = (note) => {
    setActiveNote(note);
    
    if (documentData.originalName.endsWith('.epub') && rendition) {
      rendition.display(note.cfiRange);
      rendition.annotations.highlight(note.cfiRange, {}, () => {});
    } else if (documentData.originalName.endsWith('.pdf')) {
      const pageMatch = note.cfiRange.match(/pdf-page-(\d+)/);
      if (pageMatch) {
        setPageNum(parseInt(pageMatch[1], 10));
      }
    }
  };

  const handlePdfTextSelection = () => {
    const text = window.getSelection().toString().trim();
    if (text) {
      setSelection({ visible: true, text, cfi: `pdf-page-${pageNum}` });
      setDefinition('');
      setShowNoteInput(false);
    }
  };

  const onDocumentLoadSuccess = ({ numPages }) => {
    setTotalPages(numPages);
  };

  useEffect(() => {
    if (!documentData || activeTab !== 'reader') return;
    if (viewerRef.current && documentData.originalName.endsWith('.epub')) {
      viewerRef.current.innerHTML = '';
      const book = ePub(documentData.fileUrl);
      const newRendition = book.renderTo(viewerRef.current, { width: '100%', height: '100%', spread: 'none' });
      newRendition.display();
      setRendition(newRendition);

      newRendition.on('selected', (cfiRange) => {
        const text = newRendition.getRange(cfiRange).toString();
        setSelection({ visible: true, text, cfi: cfiRange });
        setDefinition(''); setShowNoteInput(false);
      });
    }
  }, [documentData, activeTab]);

  return (
    <div style={{ padding: '2rem' }}>
      
      <button
        onClick={onClose}
        style={{marginBottom: '1rem', padding: '0.5rem 1rem', background: 'transparent', color: '#d81b60', border: '2px solid #d81b60', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
        Back to the Bookshelf
      </button>

      {!documentData && (
        <div style={{ marginBottom: '2rem' }}>
          <form onSubmit={handleUpload}>
            <input type="file" accept=".pdf,.epub" onChange={(e) => setFile(e.target.files[0])} style={{ padding: '0.5rem', background: '#fff', border: '1px solid #f8bbd0', borderRadius: '6px' }} />
            <button type="submit" style={{ padding: '0.6rem 1.2rem', marginLeft: '1rem', background: '#f06292', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>Upload</button>
          </form>
        </div>
      )}

      {documentData && (
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', borderBottom: '2px solid #f8bbd0', paddingBottom: '0.5rem', justifyContent: 'center' }}>
          <button onClick={() => setActiveTab('reader')} style={{ background: activeTab === 'reader' ? '#f06292' : 'transparent', color: activeTab === 'reader' ? 'white' : '#d81b60', border: 'none', padding: '0.6rem 2rem', borderRadius: '8px', cursor: 'pointer', fontSize: '1.1rem', fontWeight: 'bold' }}>📖 Reader</button>
          <button onClick={() => setActiveTab('corkboard')} style={{ background: activeTab === 'corkboard' ? '#f06292' : 'transparent', color: activeTab === 'corkboard' ? 'white' : '#d81b60', border: 'none', padding: '0.6rem 2rem', borderRadius: '8px', cursor: 'pointer', fontSize: '1.1rem', fontWeight: 'bold' }}>📌 Corkboard</button>
        </div>
      )}

      {documentData && activeTab === 'reader' && (
        <div style={{display: 'flex', gap: '15px'}}>
          <div style={{ flex: '1',border: '1px solid #f8bbd0', position: 'relative', background: '#fff', borderRadius: '8px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            
            <AudioEngine selectedText={selection.text} />

            {documentData.originalName.endsWith('.pdf') && (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '10px', background: '#fce4ec', borderBottom: '1px solid #f8bbd0', gap: '15px' }}>
                <button onClick={() => setPageNum(p => Math.max(1, p - 1))} style={{ padding: '0.4rem 1rem', background: '#fff', border: '1px solid #f06292', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', color: '#d81b60' }}>← Prev</button>
                <span style={{ color: '#d81b60', fontWeight: 'bold' }}>Page {pageNum} of {totalPages}</span>
                <button onClick={() => setPageNum(p => Math.min(totalPages, p + 1))} style={{ padding: '0.4rem 1rem', background: '#fff', border: '1px solid #f06292', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', color: '#d81b60' }}>Next →</button>
              </div>
            )}

            {selection.visible && (
              <div style={{ position: 'absolute', top: '60px', left: '10px', zIndex: 10, background: 'rgba(255, 255, 255, 0.95)', padding: '1rem', borderRadius: '8px', border: '1px solid #f8bbd0', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', maxWidth: '300px' }}>
                <p style={{ margin: '0 0 10px 0', fontSize: '0.9rem' }}><strong>Selected:</strong> "{selection.text}"</p>
                <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                  {/* Visual highlighting on PDFs is tricky, so we only offer it for EPUBs */}
                  {documentData.originalName.endsWith('.epub') && <button onClick={() => handleSaveNote('highlight')} style={{ padding: '0.4rem', cursor: 'pointer', background: '#fff', border: '1px solid #ccc', borderRadius: '4px' }}>Highlight</button>}
                  <button onClick={() => fetchDefinition(selection.text)} style={{ padding: '0.4rem', cursor: 'pointer', background: '#fff', border: '1px solid #ccc', borderRadius: '4px' }}>Define</button>
                  <button onClick={() => setShowNoteInput(!showNoteInput)} style={{ padding: '0.4rem', cursor: 'pointer', background: '#fff', border: '1px solid #ccc', borderRadius: '4px' }}>Add Note</button>
                </div>
                {definition && <p style={{ color: '#d81b60', marginTop: '10px', fontSize: '0.9rem' }}><em>{definition}</em></p>}
                {showNoteInput && (
                  <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    <input type="text" value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Type note..." style={{ padding: '0.4rem', borderRadius: '4px', border: '1px solid #f8bbd0' }} />
                    <button onClick={() => handleSaveNote('sticky')} style={{ padding: '0.4rem', background: '#f06292', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Save</button>
                  </div>
                )}
              </div>
            )}

            {activeNote && (
              <div style={{ position: 'absolute', top: '15%', right: '5%', zIndex: 20, background: '#fff9c4', padding: '1rem', borderRadius: '8px', border: '1px solid #fbc02d', boxShadow: '0 4px 12px rgba(0,0,0,0.15)', maxWidth: '250px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #fbc02d', paddingBottom: '5px', marginBottom: '10px' }}>
                  <strong style={{ color: '#f57f17' }}>Saved {activeNote.type === 'sticky' ? 'Note' : 'Highlight'}</strong>
                  <button onClick={() => setActiveNote(null)} style={{ background: 'transparent', border: 'none', fontWeight: 'bold', cursor: 'pointer', color: '#d81b60' }}>✕</button>
                </div>
                <p style={{ margin: 0, color: '#333', fontSize: '0.95rem' }}>{activeNote.text}</p>
              </div>
            )}

            <div style={{ height: '65vh', overflowY: 'auto', padding: '1rem', background: '#fafafa' }} onMouseUp={documentData.originalName.endsWith('.pdf') ? handlePdfTextSelection : undefined}>
              {documentData.originalName.endsWith('.epub') && (
                <div ref={viewerRef} style={{ width: '100%', height: '100%' }}></div>
              )}
              
              {documentData.originalName.endsWith('.pdf') && (
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <Document 
                    file={documentData.fileUrl}  
                    onLoadSuccess={onDocumentLoadSuccess}
                    onLoadError={(error) => console.error('PDF load error:', error)}>
                    <Page pageNumber={pageNum} renderTextLayer={true} renderAnnotationLayer={false} />
                  </Document>
                </div>
              )}
            </div>
          </div>

          <div style={{ width: '50px', display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '40px' }}>
            {notes.map((note, index) => (
              <div 
                key={note._id || index}
                onClick={() => handleNoteClick(note)}
                style={{ 
                  background: note.type === 'sticky' ? '#fff9c4' : '#e1bee7', 
                  border: `1px solid ${note.type === 'sticky' ? '#fbc02d' : '#ab47bc'}`, 
                  borderLeft: 'none',
                  borderRadius: '0 8px 8px 0', 
                  padding: '12px 5px', 
                  cursor: 'pointer',
                  boxShadow: '2px 2px 5px rgba(0,0,0,0.08)', 
                  textAlign: 'center',
                  fontWeight: 'bold',
                  color: '#666'
                }}
                title={note.type === 'sticky' ? "View Note" : "View Highlight"}
              >
                {note.type === 'sticky' ? '📝' : '🖍️'}
              </div>
            ))}
          </div>
        </div>
      )}

      {documentData && activeTab === 'corkboard' && (
        <Corkboard documentUrl={documentData.fileUrl} />
      )}
    </div>
  );
}