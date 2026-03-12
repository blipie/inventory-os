import { FaBox, FaShoppingCart, FaUserShield, FaSignOutAlt, FaChartPie } from 'react-icons/fa';

const Sidebar = ({ view, setView, userRole, onLogout }) => {
  return (
    <div className="sidebar">
      {/* LOGO AREA */}
      <div style={{ padding: '30px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
        <h2 style={{ margin: 0, fontSize: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <FaBox style={{ color: '#60a5fa' }} /> InventoryOS
        </h2>
        <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '5px', textTransform: 'uppercase' }}>
          {userRole} Workspace
        </div>
      </div>

      {/* MENU ITEMS */}
      <nav style={{ flex: 1, padding: '20px 0' }}>
        
        {/* Visible to ADMIN and SALES */}
        {(userRole === 'admin' || userRole === 'sales') && (
          <div 
            className={`nav-link ${view === 'inventory' ? 'active' : ''}`} 
            onClick={() => setView('inventory')}
          >
            <FaChartPie /> Dashboard & Stock
          </div>
        )}
        
        {/* Visible to ADMIN and CASHIER */}
        {(userRole === 'admin' || userRole === 'cashier') && (
          <div 
            className={`nav-link ${view === 'billing' ? 'active' : ''}`} 
            onClick={() => setView('billing')}
          >
            <FaShoppingCart /> Billing Terminal
          </div>
        )}

        {/* Visible to ADMIN ONLY */}
        {userRole === 'admin' && (
          <div 
            className={`nav-link ${view === 'admin' ? 'active' : ''}`} 
            onClick={() => setView('admin')}
          >
            <FaUserShield /> Admin Panel
          </div>
        )}
      </nav>

      {/* LOGOUT BUTTON */}
      <div style={{ padding: '20px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
        <button 
          onClick={onLogout} 
          style={{ 
            width: '100%', padding: '12px', background: 'rgba(239, 68, 68, 0.1)', 
            color: '#ef4444', border: 'none', borderRadius: '8px', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', fontWeight: 'bold'
          }}
        >
          <FaSignOutAlt /> Logout
        </button>
      </div>
    </div>
  );
};

export default Sidebar;