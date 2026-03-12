import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { useNavigate, useLocation } from 'react-router-dom'; // <-- Combined Import!
import Sidebar from './Sidebar';
import StockForm from './StockForm';
import BillingSection from './BillingSection';
import AdminPanel from './AdminPanel';
import EditProductModal from './EditProductModal';
import { FaBoxOpen, FaExclamationTriangle, FaMoneyBillWave, FaEdit, FaPlus, FaSync } from 'react-icons/fa';

const Dashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState(null); 
  
  // Smart Routing: Read the role from Login, default to 'inventory' unless they are a cashier
  const initialView = location.state?.initialRole === 'cashier' ? 'billing' : 'inventory';
  const [view, setView] = useState(initialView); 
  
  const [products, setProducts] = useState([]);
  const [editingProduct, setEditingProduct] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { navigate('/'); return; }

      setUser(session.user);
      
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', session.user.id).single();
      
      if (profile) {
        setUserRole(profile.role);
        // Ensure Cashiers are locked to billing even if they refresh the page
        if (profile.role === 'cashier') setView('billing');
      }
      
      fetchProducts();
    };
    init();
  }, [navigate]);

  const fetchProducts = async () => {
    setLoading(true);
    const { data } = await supabase.from('products').select('*, categories(name), suppliers(name)').order('name');
    setProducts(data || []);
    setLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  const totalStock = products.reduce((sum, p) => sum + p.quantity, 0);
  const lowStockCount = products.filter(p => p.quantity < p.min_stock_level).length;
  // Use Math.max to ignore negative stock in total valuation
  const totalValue = products.reduce((sum, p) => sum + (p.price * Math.max(0, p.quantity)), 0);

  if (!user || !userRole) return <div className="layout-centered">Loading Workspace...</div>;

  return (
    <div className="dashboard-container">
      {/* SIDEBAR NOW TAKES userRole */}
      <Sidebar view={view} setView={setView} userRole={userRole} onLogout={handleLogout} />

      <main className="main-content">
        
        {/* VIEW: INVENTORY DASHBOARD (Admin & Sales Only) */}
        {view === 'inventory' && (userRole === 'admin' || userRole === 'sales') && (
          <>
            <h1 style={{ marginBottom: '20px' }}>Dashboard Overview</h1>
            
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon" style={{ background: '#dbeafe', color: '#2563eb' }}><FaBoxOpen /></div>
                <div>
                  <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 'bold' }}>TOTAL STOCK</div>
                  <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{totalStock.toLocaleString('en-IN')} units</div>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon" style={{ background: '#fee2e2', color: '#dc2626' }}><FaExclamationTriangle /></div>
                <div>
                  <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 'bold' }}>LOW STOCK ALERTS</div>
                  <div style={{ fontSize: '24px', fontWeight: 'bold', color: lowStockCount > 0 ? '#dc2626' : 'inherit' }}>
                    {lowStockCount} items
                  </div>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon" style={{ background: '#dcfce7', color: '#166534' }}><FaMoneyBillWave /></div>
                <div>
                  <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 'bold' }}>TOTAL INVENTORY VALUE</div>
                  <div style={{ fontSize: '24px', fontWeight: 'bold' }}>
                    ₹{totalValue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                </div>
              </div>
            </div>

            <div className="card">
              <h3 style={{ marginTop: 0 }}>Quick Actions</h3>
              <StockForm onUpdate={fetchProducts} />
            </div>

            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                  <div>
                    <h3 style={{ margin: 0 }}>Inventory List</h3>
                    <p style={{ margin: '5px 0 0 0', color: '#64748b', fontSize: '14px' }}>Overview of all inventory items.</p>
                  </div>
                  <button 
                    onClick={fetchProducts} 
                    className="btn"
                    style={{ padding: '0', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f1f5f9', border: '1px solid #cbd5e1', cursor: 'pointer' }}
                  >
                    <FaSync className={loading ? "spin" : ""} />
                  </button>
                </div>

                <button className="btn btn-primary" onClick={() => navigate('/add-product')}><FaPlus /> New Product</button>
              </div>
              
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Supplier</th> 
                    <th>Price</th>
                    <th>Stock Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td style={{ fontWeight: '600' }}>{p.name} <div style={{fontSize:'12px', color:'#94a3b8'}}>{p.sku}</div></td>
                      <td>{p.categories?.name || '-'}</td>
                      <td>{p.suppliers?.name || '-'}</td>
                      <td>₹{p.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                      <td>
                        <span style={{ 
                          padding: '6px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold',
                          background: p.quantity < p.min_stock_level ? '#fee2e2' : '#dcfce7',
                          color: p.quantity < p.min_stock_level ? '#b91c1c' : '#166534'
                        }}>
                          {p.quantity} Units
                        </span>
                      </td>
                      <td>
                        <button 
                            className="btn" 
                            style={{ background: 'white', border: '1px solid #e2e8f0', padding: '6px 12px' }} 
                            onClick={() => setEditingProduct(p)}
                        >
                          <FaEdit /> Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* VIEW: BILLING (Admin & Cashier Only) */}
        {view === 'billing' && (userRole === 'admin' || userRole === 'cashier') && (
          <>
            <h1 style={{ marginBottom: '20px' }}>Billing Terminal</h1>
            <BillingSection />
          </>
        )}

        {/* VIEW: ADMIN (Admin Only) */}
        {view === 'admin' && userRole === 'admin' && (
          <>
            <h1 style={{ marginBottom: '20px' }}>System Administration</h1>
            <div className="card"><AdminPanel /></div>
          </>
        )}

      </main>

      {/* EDIT MODAL */}
      {editingProduct && (
        <EditProductModal 
          product={editingProduct} 
          onClose={() => setEditingProduct(null)} 
          onUpdate={fetchProducts} 
        />
      )}
    </div>
  );
};

export default Dashboard;