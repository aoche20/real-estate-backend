const { supabase, supabaseAdmin } = require('../config/supabase');

// Statistiques avancées pour super admin
const getDashboardStats = async (req, res) => {
  try {
    // Vérifier si l'utilisateur est super admin
    const isSuperAdmin = req.user.role === 'admin' && req.user.email === 'admin@homez.com';
    
    const [
      usersCount,
      propertiesCount,
      publishedCount,
      featuredCount,
      inquiriesCount,
      bookingsCount,
      totalViews
    ] = await Promise.all([
      supabase.from('profiles').select('*', { count: 'exact', head: true }),
      supabase.from('properties').select('*', { count: 'exact', head: true }),
      supabase.from('properties').select('*', { count: 'exact', head: true }).eq('is_published', true),
      supabase.from('properties').select('*', { count: 'exact', head: true }).eq('is_featured', true),
      supabase.from('inquiries').select('*', { count: 'exact', head: true }),
      supabase.from('bookings').select('*', { count: 'exact', head: true }),
      supabase.from('properties').select('views', { count: 'exact' })
    ]);
    
    // Calculer le total des vues
    let totalViewsCount = 0;
    if (totalViews.data) {
      totalViewsCount = totalViews.data.reduce((sum, p) => sum + (p.views || 0), 0);
    }
    
    // Statistiques supplémentaires pour super admin
    let extraStats = {};
    if (isSuperAdmin) {
      const { data: revenueData } = await supabase
        .from('transactions')
        .select('amount')
        .gte('created_at', new Date(new Date().setMonth(new Date().getMonth() - 1)).toISOString());
      
      const totalRevenue = revenueData?.reduce((sum, t) => sum + (t.amount || 0), 0) || 0;
      
      extraStats = {
        totalRevenue,
        totalVisits: totalViewsCount,
        isSuperAdmin: true,
      };
    }
    
    res.json({
      success: true,
      data: {
        totalUsers: usersCount.count || 0,
        totalProperties: propertiesCount.count || 0,
        publishedProperties: publishedCount.count || 0,
        featuredProperties: featuredCount.count || 0,
        totalInquiries: inquiriesCount.count || 0,
        totalBookings: bookingsCount.count || 0,
        newUsersThisMonth: 0,
        newPropertiesThisMonth: 0,
        ...extraStats,
      },
    });
  } catch (error) {
    console.error('GetDashboardStats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Récupérer tous les utilisateurs (avec filtres avancés)
const getAllUsers = async (req, res) => {
  try {
    const { role, status, search } = req.query;
    
    let query = supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (role && role !== 'all') {
      query = query.eq('role', role);
    }
    
    if (status === 'active') {
      query = query.eq('is_active', true);
    } else if (status === 'inactive') {
      query = query.eq('is_active', false);
    }
    
    if (search) {
      query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%`);
    }
    
    const { data: profiles, error } = await query;
    
    if (error) throw error;
    
    // Récupérer les emails depuis auth.users (nécessite service_role)
    const { data: authUsers } = await supabaseAdmin.auth.admin.listUsers();
    
    const users = profiles.map(profile => {
      const authUser = authUsers?.users.find(u => u.id === profile.id);
      return {
        ...profile,
        email: authUser?.email || 'unknown',
      };
    });
    
    res.json({ success: true, data: users });
  } catch (error) {
    console.error('GetAllUsers error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getDashboardStats,
  getAllUsers,
  updateUserRole,
  toggleUserStatus,
  getUserById,
  deleteUser,
};