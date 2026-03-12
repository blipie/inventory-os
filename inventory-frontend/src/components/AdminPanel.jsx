import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { toast } from 'react-toastify';
import { FaMoneyBillWave, FaShoppingCart, FaUsers, FaUserShield, FaCalendarAlt, FaGlobe, FaPrint, FaTags, FaTruck } from 'react-icons/fa';
import ReceiptModal from './ReceiptModal';

const AdminPanel = () => {
  const [invoices, setInvoices] = useState([]);
  const [users, setUsers] = useState([]);
  
  // NEW STATES FOR CATEGORIES & SUPPLIERS
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [newCategory, setNewCategory] = useState('');
  const [newSupplier, setNewSupplier] = useState('');

  const [loading, setLoading] = useState(true);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [invoiceItems, setInvoiceItems] = useState([]);
  const [isPrinting, setIsPrinting] = useState(false);

  const currencies = [
    { code: 'INR', symbol: '₹', rate: 1 },         
    { code: 'USD', symbol: '$', rate: 0.012 },     
    { code: 'EUR', symbol: '€', rate: 0.011 },     
    { code: 'GBP', symbol: '£', rate: 0.0095 },    
    { code: 'JPY', symbol: '¥', rate: 1.80 }       
  ];

  const [currency, setCurrency] = useState(currencies[0]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: invData } = await supabase.from('invoices').select('*').order('created_at', { ascending: false });
      setInvoices(invData || []);

      const { data: userData } = await supabase.from('profiles').select('*').order('created_at');
      setUsers(userData || []);

      // FETCH CATEGORIES AND SUPPLIERS
      const { data: catData } = await supabase.from('categories').select('*').order('name');
      setCategories(catData || []);

      const { data: supData } = await supabase.from('suppliers').select('*').order('name');
      setSuppliers(supData || []);

    } catch (error) {
      toast.error("Error loading data");
    } finally {
      setLoading(false);
    }
  };

  const changeRole = async (userId, newRole) => {
    const { error } = await supabase.from('profiles').update({ role: newRole }).eq('id', userId);
    if (error) {
      toast.error("Update failed");
    } else {
      toast.success(`User role changed to ${newRole.toUpperCase()}`);
      setUsers(users.map(u => u.id === userId ? { ...u, role: newRole } : u));
    }
  };

  // --- NEW: ADD CATEGORY ---
  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    const { data, error } = await supabase.from('categories').insert([{ name: newCategory.trim() }]).select();
    if (error) return toast.error(error.message);
    
    toast.success("Category added!");
    setCategories([...categories, data[0]]);
    setNewCategory('');
  };

  // --- NEW: ADD SUPPLIER ---
  const handleAddSupplier = async (e) => {
    e.preventDefault();
    if (!newSupplier.trim()) return;
    const { data, error } = await supabase.from('suppliers').insert([{ name: newSupplier.trim() }]).select();
    if (error) return toast.error(error.message);
    
    toast.success("Supplier added!");
    setSuppliers([...suppliers, data[0]]);
    setNewSupplier('');
  };

  const formatMoney = (amount) => {
    const val = amount || 0; 
    const converted = val * currency.rate;
    return `${currency.symbol}${converted.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const handleCurrencyChange = (e) => {
    const selected = currencies.find(c => c.code === e.target.value);
    setCurrency(selected);
  };

  const handlePrintClick = async (invoice) => {
    setIsPrinting(true);
    try {
      const { data, error } = await supabase.from('invoice_items').select('quantity, price_at_sale, discount_percent, products(name)').eq('invoice_id', invoice.id);
      if (error) throw error;
      setInvoiceItems(data || []);
      setSelectedInvoice(invoice);
    } catch (error) {
      toast.error("Could not load receipt details.");
    } finally {
      setIsPrinting(false);
    }
  };

  const totalRevenueBase = invoices.reduce((sum, inv) => sum + (inv.net_total || inv.total_amount), 0);

  if (loading) return <div style={{ padding: '20px' }}>Loading Admin Panel...</div>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <h2 style={{ margin: 0 }}>Admin Dashboard</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'white', padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
          <FaGlobe style={{ color: '#64748b' }} />
          <select value={currency.code} onChange={handleCurrencyChange} style={{ border: 'none', background: 'transparent', fontWeight: 'bold', cursor: 'pointer', outline: 'none' }}>
            {currencies.map(c => <option key={c.code} value={c.code}>{c.code} ({c.symbol})</option>)}
          </select>
        </div>
      </div>
      
      <div className="stats-grid" style={{ marginBottom: '30px' }}>
        <div className="stat-card" style={{ borderLeft: '5px solid #2563eb' }}>
          <div className="stat-icon" style={{ background: '#eff6ff', color: '#2563eb' }}><FaMoneyBillWave /></div>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b' }}>TOTAL REVENUE</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{formatMoney(totalRevenueBase)}</div>
          </div>
        </div>

        <div className="stat-card" style={{ borderLeft: '5px solid #10b981' }}>
          <div className="stat-icon" style={{ background: '#dcfce7', color: '#166534' }}><FaShoppingCart /></div>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b' }}>TOTAL TRANSACTIONS</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{invoices.length}</div>
          </div>
        </div>
      </div>

      {/* NEW: DATA MANAGEMENT ROW (CATEGORIES & SUPPLIERS) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px', marginBottom: '30px' }}>
        {/* Categories Card */}
        <div className="card">
          <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '10px', color: '#1e293b' }}>
            <FaTags /> Manage Categories
          </h3>
          <form onSubmit={handleAddCategory} style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
            <input type="text" placeholder="New Category Name" value={newCategory} onChange={e => setNewCategory(e.target.value)} style={{ flex: 1, margin: 0 }} required />
            <button type="submit" className="btn btn-primary" style={{ margin: 0 }}>Add</button>
          </form>
          <div style={{ maxHeight: '150px', overflowY: 'auto', background: '#f8fafc', padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
            {categories.map(cat => <div key={cat.id} style={{ padding: '5px 0', borderBottom: '1px dashed #cbd5e1', fontSize: '14px' }}>{cat.name}</div>)}
          </div>
        </div>

        {/* Suppliers Card */}
        <div className="card">
          <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '10px', color: '#1e293b' }}>
            <FaTruck /> Manage Suppliers
          </h3>
          <form onSubmit={handleAddSupplier} style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
            <input type="text" placeholder="New Supplier Name" value={newSupplier} onChange={e => setNewSupplier(e.target.value)} style={{ flex: 1, margin: 0 }} required />
            <button type="submit" className="btn btn-primary" style={{ margin: 0 }}>Add</button>
          </form>
          <div style={{ maxHeight: '150px', overflowY: 'auto', background: '#f8fafc', padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
            {suppliers.map(sup => <div key={sup.id} style={{ padding: '5px 0', borderBottom: '1px dashed #cbd5e1', fontSize: '14px' }}>{sup.name}</div>)}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '30px' }}>
        {/* STAFF MANAGEMENT */}
        <div className="card">
          <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '10px', color: '#1e293b' }}>
            <FaUsers /> Staff Management
          </h3>
          <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Current Role</th>
                  <th>Change Role</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td>{u.email}</td>
                    <td>
                      <span style={{
                        padding: '4px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase',
                        background: u.role === 'admin' ? '#dbeafe' : (u.role === 'sales' ? '#fef3c7' : '#dcfce7'),
                        color: u.role === 'admin' ? '#1e40af' : (u.role === 'sales' ? '#b45309' : '#166534')
                      }}>{u.role}</span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', background: '#f8fafc', padding: '5px', borderRadius: '5px', border: '1px solid #cbd5e1', width: 'fit-content' }}>
                        <FaUserShield style={{ color: '#64748b' }}/>
                        <select 
                          value={u.role} 
                          onChange={(e) => changeRole(u.id, e.target.value)}
                          style={{ border: 'none', background: 'transparent', outline: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}
                        >
                          <option value="admin">Admin (Full Access)</option>
                          <option value="sales">Sales (Inventory Only)</option>
                          <option value="cashier">Cashier (Billing Only)</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* TRANSACTION HISTORY */}
        <div className="card">
          <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '10px', color: '#1e293b' }}>
            <FaCalendarAlt /> Transaction History
          </h3>
          
          {invoices.length === 0 ? (
            <p style={{ color: '#94a3b8', textAlign: 'center', padding: '20px' }}>No transactions found.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Invoice ID</th>
                    <th>Customer</th>
                    <th>Discount</th>
                    <th>Total</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td style={{ color: '#64748b', fontSize: '13px' }}>
                        {new Date(inv.created_at).toLocaleDateString('en-IN')}
                        <div style={{ fontSize: '11px' }}>{new Date(inv.created_at).toLocaleTimeString('en-IN')}</div>
                      </td>
                      <td style={{ fontFamily: 'monospace', fontWeight: 'bold' }}>#{inv.id}</td>
                      <td>{inv.customer_name}</td>
                      <td style={{ color: '#ef4444' }}>{inv.discount > 0 ? `-${formatMoney(inv.discount)}` : '-'}</td>
                      <td style={{ fontWeight: 'bold', color: '#10b981' }}>{formatMoney(inv.net_total || inv.total_amount)}</td>
                      <td>
                        <button 
                          className="btn" 
                          onClick={() => handlePrintClick(inv)} 
                          disabled={isPrinting}
                          style={{ background: 'white', border: '1px solid #cbd5e1', fontSize: '12px', padding: '5px 10px' }}
                        >
                          <FaPrint /> Print
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {selectedInvoice && (
        <ReceiptModal invoice={selectedInvoice} items={invoiceItems} onClose={() => setSelectedInvoice(null)} />
      )}
    </div>
  );
};

export default AdminPanel;