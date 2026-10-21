import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';

export default function Register() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/auth/register', { username, email, password });
      alert('Account created successfully! Please login.');
      navigate('/login');
    } catch (err) {
      alert('Registration failed. Email may already be in use.');
    }
  };

  return (
    <div style={{ textAlign: 'center', marginTop: '10vh' }}>
      <h2 style={{ color: '#d81b60', fontSize: '2rem' }}>Create an Account</h2>
      <p style={{ color: '#888', marginBottom: '2rem' }}>Enter your nook and start your reading journey.</p>
      
      <form onSubmit={handleRegister} style={{ display: 'inline-flex', flexDirection: 'column', gap: '1.2rem', width: '300px' }}>
        <input 
          type="text" placeholder="Username" required 
          value={username} onChange={(e) => setUsername(e.target.value)} 
          style={{ padding: '0.8rem' }} 
        />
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
          Register
        </button>
      </form>
      <p style={{ marginTop: '1.5rem' }}>
        Already have an account? <Link to="/login" style={{ color: '#d81b60' }}>Login here</Link>
      </p>
    </div>
  );
}