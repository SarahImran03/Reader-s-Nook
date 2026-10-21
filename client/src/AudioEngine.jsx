import React, { useState, useRef } from 'react';
import axios from 'axios';

export default function AudioEngine({ selectedText }) {
  const [isRecording, setIsRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const handleTTS = () => {
    if (!selectedText) return alert("Please highlight some text first!");
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(selectedText));
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      mediaRecorderRef.current.ondataavailable = (e) => audioChunksRef.current.push(e.data);
      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        audioChunksRef.current = [];
        setAudioUrl(URL.createObjectURL(audioBlob));
        
        const formData = new FormData();
        formData.append('audio', audioBlob, 'narration.webm');
        await axios.post('http://localhost:5000/api/audio', formData);
      };
      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (err) {
      alert("Microphone permission denied.");
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current.stop();
    setIsRecording(false);
  };

  return (
    <div style={{ position: 'absolute', top: '10px', right: '10px', zIndex: 10, display: 'flex', flexDirection: 'column', gap: '0.5rem', background: 'rgba(255, 255, 255, 0.95)', padding: '0.5rem', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.15)', border: '1px solid #f8bbd0' }}>
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button onClick={handleTTS} style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem', background: '#fff', border: '1px solid #ccc', borderRadius: '4px', cursor: 'pointer' }}>🗣️ Read</button>
        {!isRecording ? (
          <button onClick={startRecording} style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem', background: '#fff', border: '1px solid #ff5252', color: '#ff5252', borderRadius: '4px', cursor: 'pointer' }}>⏺️ Record</button>
        ) : (
          <button onClick={stopRecording} style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem', background: '#ff5252', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>⏹️ Stop</button>
        )}
      </div>
      {audioUrl && <audio src={audioUrl} controls style={{ height: '30px', width: '180px' }} />}
    </div>
  );
}