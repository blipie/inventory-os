import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FaBox, FaArrowLeft, FaSave } from 'react-icons/fa';

const AddProduct = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  
  // NEW: State for our dropdown lists
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  // Updated form data to use IDs instead of names
  const [formData, setFormData] = useState({
    name: '',
    category_id: '',
    supplier_id: '',
    price: '',
    quantity: '',
    min_stock_level: '5',
    sku: ''
  });

  // Fetch lists when the page loads
  useEffect(() => {
    const fetchDropdowns = async () => {
      const { data: catData } = await supabase.from('categories').select('*').order('name');
      const { data: supData } = await supabase.from('suppliers').select('*').order('name');
      
      setCategories(catData || []);
      setSuppliers(supData || []);

      // Auto-select the first item in the list if available
      if (catData?.length > 0) {
        setFormData(prev => ({ ...prev, category_id: catData[0].id }));
      }
      if (supData?.length > 0) {
        setFormData(prev => ({ ...prev, supplier_id: supData[0].id }));
      }
    };
    
    fetchDropdowns();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("You must be logged in");

      if (!formData.category_id || !formData.supplier_id) {
         throw new Error("Please select a Category and Supplier. If empty, ask an Admin to create them.");
      }

      // Directly insert the product using the selected IDs
      const { error: prodError } = await supabase.from('products').insert([{
        name: formData.name,
        sku: formData.sku,
        price: parseFloat(formData.price),
        quantity: parseInt(formData.quantity),
        min_stock_level: parseInt(formData.min_stock_level),
        category_id: formData.category_id,
        supplier_id: formData.supplier_id,
        created_by: user.id
      }]);

      if (prodError) throw prodError;

      toast.success("Product added successfully!");
      navigate('/dashboard');

    } catch (error) {
      toast.error("Error: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="layout-centered">
      <div className="card" style={{ width: '100%', maxWidth: '600px' }}>
        <button onClick={() => navigate('/dashboard')} className="btn" style={{ background: 'transparent', color: '#64748b', marginBottom: '20px', paddingLeft: 0 }}>
          <FaArrowLeft /> Back to Dashboard
        </button>
        
        <h2 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
          <FaBox style={{ color: '#2563eb' }} /> Add New Product
        </h2>
        <p style={{ color: '#64748b', marginBottom: '30px' }}>Enter the details for the new inventory item.</p>

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            
            {/* Left Column */}
            <div>
              <label>Product Name</label>
              <input name="name" placeholder="e.g. Wireless Mouse" onChange={handleChange} required />
              
              {/* DROPDOWN FOR CATEGORY */}
              <label>Category</label>
              <select name="category_id" value={formData.category_id} onChange={handleChange} required>
                <option value="" disabled>Select a Category...</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
              
              <label>Price (₹)</label>
              <input type="number" step="0.01" name="price" placeholder="0.00" onChange={handleChange} required />
            </div>

            {/* Right Column */}
            <div>
              <label>SKU (Optional)</label>
              <input name="sku" placeholder="e.g. TEC-001" onChange={handleChange} />

              {/* DROPDOWN FOR SUPPLIER */}
              <label>Supplier</label>
              <select name="supplier_id" value={formData.supplier_id} onChange={handleChange} required>
                <option value="" disabled>Select a Supplier...</option>
                {suppliers.map(sup => (
                  <option key={sup.id} value={sup.id}>{sup.name}</option>
                ))}
              </select>

              <div style={{ display: 'flex', gap: '10px' }}>
                <div style={{ flex: 1 }}>
                  <label>Initial Qty</label>
                  <input type="number" name="quantity" placeholder="0" onChange={handleChange} required />
                </div>
                <div style={{ flex: 1 }}>
                  <label>Low Stock Alert</label>
                  <input type="number" name="min_stock_level" defaultValue="5" onChange={handleChange} required />
                </div>
              </div>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '20px' }} disabled={loading}>
            <FaSave /> {loading ? 'Saving...' : 'Create Product'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddProduct;