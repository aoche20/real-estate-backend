const { supabase, supabaseAdmin } = require('../config/supabase');

const register = async (req, res) => {
  try {
    const { email, password, fullName, phone } = req.body;
    
    // Créer l'utilisateur avec Supabase Auth
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    
    if (authError) {
      return res.status(400).json({ message: authError.message });
    }
    
    // Mettre à jour le profil avec le téléphone
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .update({ phone, full_name: fullName })
      .eq('id', authData.user.id);
    
    if (profileError) {
      console.error('Profile update error:', profileError);
    }
    
    // Générer un token JWT personnalisé (ou utiliser celui de Supabase)
    const token = authData.user.id;
    
    const user = {
      id: authData.user.id,
      email: authData.user.email,
      fullName: fullName,
      phone: phone,
      role: 'buyer',
    };
    
    res.status(201).json({
      success: true,
      token,
      user,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Authentifier avec Supabase
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    
    if (error) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    // Récupérer le profil
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();
    
    const user = {
      id: data.user.id,
      email: data.user.email,
      fullName: profile?.full_name,
      phone: profile?.phone,
      role: profile?.role || 'buyer',
      avatarUrl: profile?.avatar_url,
    };
    
    res.json({
      success: true,
      token: data.session.access_token,
      user,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getMe = async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      return res.status(401).json({ message: 'Not authenticated' });
    }
    
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();
    
    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        fullName: profile?.full_name,
        phone: profile?.phone,
        role: profile?.role,
        avatarUrl: profile?.avatar_url,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

const logout = async (req, res) => {
  try {
    // Le logout côté backend est simple car nous utilisons JWT
    // Le client supprimera le token localement
    res.json({ 
      success: true, 
      message: 'Déconnexion réussie' 
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
const updateProfile = async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    const { fullName, phone, avatarUrl } = req.body;
    
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      return res.status(401).json({ message: 'Not authenticated' });
    }
    
    const { data, error } = await supabase
      .from('profiles')
      .update({
        full_name: fullName,
        phone,
        avatar_url: avatarUrl,
        updated_at: new Date(),
      })
      .eq('id', user.id)
      .select()
      .single();
    
    if (error) {
      return res.status(400).json({ message: error.message });
    }
    
    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        fullName: data.full_name,
        phone: data.phone,
        role: data.role,
        avatarUrl: data.avatar_url,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  logout
};