import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import ePub from 'epubjs';
import * as pdfjsLib from 'pdfjs-dist';

pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

export default function DocumentViewer() {
  const [file, setFile] = useState(null);
  const [documentData, setDocumentData] = useState(null);
  const [rendition, setRendition] = useState(null);
  const [selection, setSelection] = useState({ visible: false, text: '', cfi: '' });
  const [definition, setDefinition] = useState('');
  const [noteText, setNoteText] = useState('');
  const [showNoteInput, setShowNoteInput] = useState(false);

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
    } 
    catch (error) {
      console.error('Upload failed:', error);
    }
  };

  const fetchDefinition = async (word) => {
    try {
      const singleWord = word.trim().split(' ')[0];
      const response = await axios.get(`https://api.dictionaryapi.dev/api/v2/entries/en/${singleWord}`);
      setDefinition(response.data[0].meanings[0].definitions[0].definition);
    } 
    catch (error) {
      setDefinition("This is a tricky one! We couldn't find a definition for this word.");
    }
  };

  const handleSaveNote = async (type) => {
    try {
      await axios.post('http://localhost:5000/api/notes', {
        userId: 'temp_user_id', // TEMP
        documentUrl: documentData.fileUrl,
        type: type, 
        text: type === 'sticky' ? noteText : selection.text,
        cfiRange: selection.cfi
      });

      if (rendition) {
        rendition.annotations.highlight(selection.cfi, {}, (e) => {
          console.log("Annotation clicked", e);
        });
      }

      setSelection({ visible: false, text: '', cfi: '' });
      setNoteText('');
      setShowNoteInput(false);
      setDefinition('');
    } 
    catch (error) {
      console.error('Failed to save annotation:', error);
    }
  };

  useEffect(() => {
    if (!documentData) return;
    if (viewerRef.current) viewerRef.current.innerHTML = '';

    const renderDocument = async () => {
      if (documentData.originalName.endsWith('.epub')) {
        const book = ePub(documentData.fileUrl);
        const newRendition = book.renderTo(viewerRef.current, {
          width: '100%',
          height: '600px',
          spread: 'none'
        });
        
        newRendition.display();
        setRendition(newRendition);

        newRendition.on('selected', (cfiRange, contents) => {
          const text = newRendition.getRange(cfiRange).toString();
          setSelection({ visible: true, text, cfi: cfiRange });
          setDefinition(''); 
          setShowNoteInput(false);
        });
      } 
      else if (documentData.originalName.endsWith('.pdf')) {
        const loadingTask = pdfjsLib.getDocument(documentData.fileUrl);
        const pdf = await loadingTask.promise;
        const page = await pdf.getPage(1);
        
        const scale = 1.5;
        const viewport = page.getViewport({ scale });
        
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        const renderContext = { canvasContext: context, viewport: viewport };
        page.render(renderContext);
      }
    };

    renderDocument();
  }, [documentData]);

  return (
    <div style={{ padding: '2rem' }}>
      <h2>Add Document to the Library</h2>
      
      <form onSubmit={handleUpload} style={{ marginBottom: '2rem' }}>
        <input type="file" accept=".pdf,.epub" onChange={(e) => setFile(e.target.files[0])} />
        <button type="submit">Upload</button>
      </form>
      
      {selection.visible && (
        <div style={{ padding: '1rem', background: '#f4f4f4', marginBottom: '1rem', border: '1px solid #ccc' }}>
          <p><strong>Selected Text:</strong> "{selection.text}"</p>
          <button style={{ marginRight: '0.5rem' }} onClick={() => handleSaveNote('highlight')}>Highlight</button>
          <button style={{ marginRight: '0.5rem' }} onClick={() => fetchDefinition(selection.text)}>Dictionary Lookup</button>
          <button onClick={() => setShowNoteInput(!showNoteInput)}>Add Sticky Note</button>
          
          {definition && <p style={{ color: '#0056b3', marginTop: '0.5rem' }}><em>Definition:</em> {definition}</p>}
          
          {showNoteInput && (
            <div style={{ marginTop: '1rem' }}>
              <input 
                type="text" 
                value={noteText} 
                onChange={(e) => setNoteText(e.target.value)} 
                placeholder="Type your note..." 
                style={{ padding: '0.3rem', width: '250px', marginRight: '0.5rem' }}
              />
              <button onClick={() => handleSaveNote('sticky')}>Save Note</button>
            </div>
          )}
        </div>
      )}

      <div style={{ border: '1px solid #ccc', minHeight: '600px', position: 'relative' }}>
        <div ref={viewerRef} style={{ width: '100%', height: '100%' }}></div>
        <canvas 
          ref={canvasRef} 
          style={{ display: documentData?.originalName.endsWith('.pdf') ? 'block' : 'none', margin: '0 auto' }}
        ></canvas>
      </div>
    </div>
  );
}