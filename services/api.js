import axios from 'axios';

// REPLACE with your actual PC IP address. Run 'ipconfig' (Windows) or 'ifconfig' (Mac) to find it.
const API_URL = 'http://192.168.1.192:3000/api'; 

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const loginUser = async (email, password) => {
  return api.post('/auth/login', { email, password });
};

export const registerUser = async (userData) => {
  return api.post('/auth/register', userData);
};

export const fetchIAs = async () => {
  // Mocking the IA list fetch until you make that endpoint
  // return api.get('/associations'); 
  return { data: [
    { id: '1', name: 'KASAF - IA' },
    { id: '2', name: 'Sarangani River IA' },
    { id: '3', name: 'Silway IA' } 
  ]};
};

export default api;