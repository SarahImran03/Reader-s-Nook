import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import ePub from 'epubjs';
import * as pdfjsLib from 'pdfjs-dist';

import AudioEngine from './AudioEngine';
import Corkboard from './Corkboard';

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

export default function DocumentViewer() {
  const [file, setFile] = useState(null);
  const [documentData, setDocumentData] = useState(null);
  const [pdfError, setPdfError] = useState(false); // Tracks if we need the iframe fallback
  
  // Document instances & pagination states
  const [rendition, setRendition] = useState(null);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [pageNum, setPageNum] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  
  // Interactive popup menu states
  const [selection, setSelection] = useState({ visible: false, text: '', cfi: '' });
  const [definition, setDefinition] = useState('');
  const [noteText, setNoteText] = useState('');
  const [showNoteInput, setShowNoteInput] = useState(false);
  
  // Tab management
  const [activeTab, setActiveTab] = useState('reader'); 

  const viewerRef = useRef(null);
  const canvasRef = useRef(null);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;
    const formData = new FormData();
    formData.append('document', file);
    try {
      const response = await axios.post('http://localhost:5000/api/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setDocumentData(response.data);
      setPageNum(1); 
      setPdfError(false); 
    } catch (error) {
      console.error('Upload failed:', error);
    }
  };

  const fetchDefinition = async (word) => {
    try {
      const singleWord = word.trim().split(' ')[0];
      const response = await axios.get(`https://api.dictionaryapi.dev/api/v2/entries/en/${singleWord}`);
      setDefinition(response.data[0].meanings[0].definitions[0].definition);
    } catch (error) {
      setDefinition("Definition not found.");
    }
  };

  const handleSaveNote = async (type) => {
    try {
      await axios.post('http://localhost:5000/api/notes', {
        userId: 'temp_user_id',
        documentUrl: documentData.fileUrl,
        type: type, 
        text: type === 'sticky' ? noteText : selection.text,
        cfiRange: selection.cfi
      });

      if (rendition) rendition.annotations.highlight(selection.cfi, {}, () => {});
      setSelection({ visible: false, text: '', cfi: '' });
      setNoteText('');
      setShowNoteInput(false);
      setDefinition('');
    } catch (error) {
      console.error('Failed to save note:', error);
    }
  };

  // PDF Page Renderer Helper
  const renderPdfPage = async (pdf, num) => {
    try {
      const page = await pdf.getPage(num);
      const scale = 1.2;
      const viewport = page.getViewport({ scale });
      const canvas = canvasRef.current;
      if (!canvas) return;
      const context = canvas.getContext('2d');
      canvas.height = viewport.height;
      canvas.width = viewport.width;
      
      // FIX 2: Ensure the promise resolves before finishing
      await page.render({ canvasContext: context, viewport: viewport }).promise;
    } catch (err) {
      console.error("Canvas rendering failed:", err);
      setPdfError(true);
    }
  };

  // Pagination Handlers
  const handlePrevPage = () => {
    if (rendition) rendition.prev();
    if (pdfDoc && pageNum > 1 && !pdfError) {
      setPageNum(pageNum - 1);
      renderPdfPage(pdfDoc, pageNum - 1);
    }
  };

  const handleNextPage = () => {
    if (rendition) rendition.next();
    if (pdfDoc && pageNum < totalPages && !pdfError) {
      setPageNum(pageNum + 1);
      renderPdfPage(pdfDoc, pageNum + 1);
    }
  };

  useEffect(() => {
    if (!documentData || activeTab !== 'reader') return;
    if (viewerRef.current) viewerRef.current.innerHTML = '';
    setPdfError(false);

    const renderDocument = async () => {
      try {
        if (documentData.originalName.endsWith('.epub')) {
          const book = ePub(documentData.fileUrl);
          const newRendition = book.renderTo(viewerRef.current, { width: '100%', height: '100%', spread: 'none' });
          newRendition.display();
          setRendition(newRendition);

          newRendition.on('selected', (cfiRange) => {
            const text = newRendition.getRange(cfiRange).toString();
            setSelection({ visible: true, text, cfi: cfiRange });
            setDefinition(''); setShowNoteInput(false);
          });
        } else if (documentData.originalName.endsWith('.pdf')) {
          // FIX 3: Wrapped in try/catch to catch worker failures instantly
          const loadingTask = pdfjsLib.getDocument(documentData.fileUrl);
          const pdf = await loadingTask.promise;
          setPdfDoc(pdf);
          setTotalPages(pdf.numPages);
          renderPdfPage(pdf, 1);
        }
      } catch (err) {
        console.warn("PDF library failed to load worker. Triggering native fallback...", err);
        setPdfError(true); // Triggers the iframe
      }
    };
    renderDocument();
  }, [documentData, activeTab]);

  return (
    <div style={{ padding: '0 2rem' }}>
      
      {/* Upload Section */}
      {!documentData && (
        <div style={{ marginBottom: '2rem' }}>
          <form onSubmit={handleUpload}>
            <input type="file" accept=".pdf,.epub" onChange={(e) => setFile(e.target.files[0])} style={{ padding: '0.5rem', background: '#fff', border: '1px solid #f8bbd0', borderRadius: '6px' }} />
            <button type="submit" style={{ padding: '0.6rem 1.2rem', marginLeft: '1rem', background: '#f06292', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>Upload</button>
          </form>
        </div>
      )}

      {/* Tab Navigation */}
      {documentData && (
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', borderBottom: '2px solid #f8bbd0', paddingBottom: '0.5rem', justifyContent: 'center' }}>
          <button 
            onClick={() => setActiveTab('reader')} 
            style={{ background: activeTab === 'reader' ? '#f06292' : 'transparent', color: activeTab === 'reader' ? 'white' : '#d81b60', border: 'none', padding: '0.6rem 2rem', borderRadius: '8px', cursor: 'pointer', fontSize: '1.1rem', fontWeight: 'bold' }}
          >
            📖 Reader
          </button>
          <button 
            onClick={() => setActiveTab('corkboard')} 
            style={{ background: activeTab === 'corkboard' ? '#f06292' : 'transparent', color: activeTab === 'corkboard' ? 'white' : '#d81b60', border: 'none', padding: '0.6rem 2rem', borderRadius: '8px', cursor: 'pointer', fontSize: '1.1rem', fontWeight: 'bold' }}
          >
            📌 Corkboard
          </button>
        </div>
      )}

      {/* Reader View */}
      {documentData && activeTab === 'reader' && (
        <div style={{ border: '1px solid #f8bbd0', position: 'relative', background: '#fff', borderRadius: '8px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          
          <AudioEngine selectedText={selection.text} />

          {/* Conditional Pagination Toolbar */}
          {!pdfError && documentData.originalName.endsWith('.pdf') && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '10px', background: '#fce4ec', borderBottom: '1px solid #f8bbd0', gap: '15px' }}>
              <button onClick={handlePrevPage} style={{ padding: '0.4rem 1rem', background: '#fff', border: '1px solid #f06292', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', color: '#d81b60' }}>← Prev</button>
              <span style={{ color: '#d81b60', fontWeight: 'bold' }}>Page {pageNum} of {totalPages}</span>
              <button onClick={handleNextPage} style={{ padding: '0.4rem 1rem', background: '#fff', border: '1px solid #f06292', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', color: '#d81b60' }}>Next →</button>
            </div>
          )}

          {/* Interactive Popup Menu */}
          {selection.visible && (
            <div style={{ position: 'absolute', top: '60px', left: '10px', zIndex: 10, background: 'rgba(255, 255, 255, 0.95)', padding: '1rem', borderRadius: '8px', border: '1px solid #f8bbd0', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', maxWidth: '300px' }}>
              <p style={{ margin: '0 0 10px 0', fontSize: '0.9rem' }}><strong>Selected:</strong> "{selection.text}"</p>
              <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                <button onClick={() => handleSaveNote('highlight')} style={{ padding: '0.4rem', cursor: 'pointer', background: '#fff', border: '1px solid #ccc', borderRadius: '4px' }}>Highlight</button>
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

          {/* Document Renderers */}
          <div style={{ height: '65vh', overflowY: 'auto', padding: '1rem', background: '#fafafa' }}>
            <div ref={viewerRef} style={{ width: '100%', height: '100%', display: documentData.originalName.endsWith('.epub') ? 'block' : 'none' }}></div>
            
            {documentData.originalName.endsWith('.pdf') && (
              pdfError ? (
                <iframe src={documentData.fileUrl} style={{ width: '100%', height: '100%', minHeight: '60vh', border: 'none' }} title="Native PDF Viewer" />
              ) : (
                <div style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
                  <canvas ref={canvasRef} style={{ border: '1px solid #e0e0e0', boxShadow: '0 4px 8px rgba(0,0,0,0.05)' }}></canvas>
                </div>
              )
            )}
          </div>
        </div>
      )}

      {/* Corkboard View */}
      {documentData && activeTab === 'corkboard' && (
        <Corkboard documentUrl={documentData.fileUrl} />
      )}
    </div>
  );
}