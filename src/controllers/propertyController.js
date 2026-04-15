const { supabase } = require('../config/supabase');

// GET /api/v1/properties - Liste des propriétés
const getProperties = async (req, res) => {
  try {
    const { page = 1, limit = 10, city, minPrice, maxPrice, type, offerType, bedrooms } = req.query;
    const from = (parseInt(page) - 1) * parseInt(limit);
    const to = from + parseInt(limit) - 1;
    
    console.log('📦 Fetching properties list...');
    
    // Requête sans relation
    let query = supabase
      .from('properties')
      .select('*', { count: 'exact' })
      .eq('is_published', true)
      .range(from, to)
      .order('created_at', { ascending: false });
    
    // Appliquer les filtres
    if (city && city !== '') query = query.ilike('city', `%${city}%`);
    if (type && type !== '') query = query.eq('type', type);
    if (offerType && offerType !== '') query = query.eq('offer_type', offerType);
    if (bedrooms && bedrooms !== '') query = query.eq('bedrooms', parseInt(bedrooms));
    if (minPrice && minPrice !== '') query = query.gte('price', parseFloat(minPrice));
    if (maxPrice && maxPrice !== '') query = query.lte('price', parseFloat(maxPrice));
    
    const { data: properties, error, count } = await query;
    
    if (error) {
      console.error('❌ Supabase error:', error);
      return res.status(500).json({ success: false, message: error.message });
    }
    
    console.log(`✅ Found ${properties?.length || 0} properties`);
    
    res.json({
      success: true,
      data: properties || [],
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: count || 0,
        pages: Math.ceil((count || 0) / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error('❌ GetProperties error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// GET /api/v1/properties/slug/:slug - Détail d'une propriété
const getPropertyBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    console.log('🔍 Searching for property with slug:', slug);
    
    // Requête sans relation - juste la propriété
    const { data: property, error } = await supabase
      .from('properties')
      .select('*')
      .eq('slug', slug)
      .single();
    
    if (error) {
      console.error('❌ Supabase error:', error);
      if (error.code === 'PGRST116') {
        return res.status(404).json({ 
          success: false, 
          message: 'Property not found' 
        });
      }
      return res.status(500).json({ success: false, message: error.message });
    }
    
    if (!property) {
      return res.status(404).json({ success: false, message: 'Property not found' });
    }
    
    console.log('✅ Property found:', property.title);
    
    // Incrémenter les vues
    await supabase
      .from('properties')
      .update({ views: (property.views || 0) + 1 })
      .eq('slug', slug);
    
    res.json({ success: true, data: property });
  } catch (error) {
    console.error('❌ GetPropertyBySlug error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// GET /api/v1/properties/:id - Par ID (fallback)
const getPropertyById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const { data: property, error } = await supabase
      .from('properties')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) {
      return res.status(404).json({ success: false, message: 'Property not found' });
    }
    
    res.json({ success: true, data: property });
  } catch (error) {
    console.error('❌ GetPropertyById error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// POST /api/v1/properties - Créer une propriété
const createProperty = async (req, res) => {
  try {
    // Générer un slug à partir du titre
    const slug = req.body.title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    
    const propertyData = {
      ...req.body,
      slug,
      user_id: req.user.id,
      created_at: new Date(),
      updated_at: new Date(),
    };
    
    const { data, error } = await supabase
      .from('properties')
      .insert([propertyData])
      .select()
      .single();
    
    if (error) {
      console.error('Create property error:', error);
      return res.status(400).json({ success: false, message: error.message });
    }
    
    res.status(201).json({ success: true, data });
  } catch (error) {
    console.error('CreateProperty error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// PUT /api/v1/properties/:id - Mettre à jour
const updateProperty = async (req, res) => {
  try {
    const { id } = req.params;
    
    const { data, error } = await supabase
      .from('properties')
      .update({ ...req.body, updated_at: new Date() })
      .eq('id', id)
      .select()
      .single();
    
    if (error) {
      return res.status(400).json({ success: false, message: error.message });
    }
    
    res.json({ success: true, data });
  } catch (error) {
    console.error('UpdateProperty error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// DELETE /api/v1/properties/:id - Supprimer
const deleteProperty = async (req, res) => {
  try {
    const { id } = req.params;
    
    const { error } = await supabase
      .from('properties')
      .delete()
      .eq('id', id);
    
    if (error) {
      return res.status(400).json({ success: false, message: error.message });
    }
    
    res.json({ success: true, message: 'Property deleted successfully' });
  } catch (error) {
    console.error('DeleteProperty error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// GET /api/v1/properties/user/my-properties
const getUserProperties = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('properties')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });
    
    if (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
    
    res.json({ success: true, data: data || [] });
  } catch (error) {
    console.error('GetUserProperties error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = {
  getProperties,
  getPropertyById,
  getPropertyBySlug,
  createProperty,
  updateProperty,
  deleteProperty,
  getUserProperties,
};