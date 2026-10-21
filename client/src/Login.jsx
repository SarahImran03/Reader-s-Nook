import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';

export default function Login({ setAuth }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post('http://localhost:5000/api/auth/login', { email, password });
      localStorage.setItem('token', res.data.token);
      setAuth(true);
      navigate('/');
    } catch (err) {
      alert('Login failed. Please check your credentials.');
    }
  };

  return (
    <div style={{ textAlign: 'center', marginTop: '10vh' }}>
      <h2 style={{ color: '#d81b60', fontSize: '2rem' }}>Welcome Back</h2>
      <p style={{ color: '#888', marginBottom: '2rem' }}>Login to access your reading nook.</p>
      
      <form onSubmit={handleLogin} style={{ display: 'inline-flex', flexDirection: 'column', gap: '1.2rem', width: '300px' }}>
        <input 
          type="email" placeholder="Email" required 
          value={email} onChange={(e) => setEmail(e.target.value)} 
          style={{ padding: '0.8rem' }} 
        />
        <input 
          type="password" placeholder="Password" required 
          value={password} onChange={(e) => setPassword(e.target.value)} 
          style={{ padding: '0.8rem' }} 
        />
        <button type="submit" style={{ padding: '0.8rem', backgroundColor: '#f06292', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
          Login
        </button>
      </form>
      <p style={{ marginTop: '1.5rem' }}>
        Don't have an account? <Link to="/register" style={{ color: '#d81b60' }}>Register here</Link>
      </p>
    </div>
  );
}