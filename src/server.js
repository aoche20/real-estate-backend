require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();

// Middleware de base
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Route de test avant tout
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    env: process.env.NODE_ENV
  });
});

// Route de test Supabase
app.get('/test-supabase', async (req, res) => {
  try {
    const { supabase } = require('./config/supabase');
    const { data, error } = await supabase.from('properties').select('*').limit(1);
    
    if (error) {
      return res.status(500).json({ error: error.message });
    }
    
    res.json({ success: true, message: 'Supabase connected!', data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Importer les routes
const authRoutes = require('./routes/authRoutes');
const propertyRoutes = require('./routes/propertyRoutes');

// Routes API
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/properties', propertyRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.method} ${req.url} not found` });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ 
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📝 Health check: http://localhost:${PORT}/health`);
  console.log(`🔗 Test Supabase: http://localhost:${PORT}/test-supabase`);
});