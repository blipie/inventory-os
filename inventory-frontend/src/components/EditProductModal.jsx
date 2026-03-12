import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { toast } from 'react-toastify';
import { FaSave, FaTimes } from 'react-icons/fa';

const EditProductModal = ({ product, onClose, onUpdate }) => {
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    min_stock_level: '',
    sku: ''
  });
  const [loading, setLoading] = useState(false);

  // Load product data when component mounts
  useEffect(() => {
    if (product) {
      setFormData({
        name: product.name,
        price: product.price,
        min_stock_level: product.min_stock_level,
        sku: product.sku || ''
      });
    }
  }, [product]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase
        .from('products')
        .update({
          name: formData.name,
          price: parseFloat(formData.price),
          min_stock_level: parseInt(formData.min_stock_level),
          sku: formData.sku
        })
        .eq('id', product.id);

      if (error) throw error;

      toast.success("Product updated successfully!");
      onUpdate(); // Refresh the dashboard list
      onClose();  // Close the modal
    } catch (error) {
      toast.error("Error updating product: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
      backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center',
      zIndex: 1000
    }}>
      <div className="card" style={{ width: '400px', position: 'relative', background: 'white', padding: '20px', borderRadius: '8px' }}>
        <button 
          onClick={onClose}
          style={{ position: 'absolute', top: '15px', right: '15px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '18px' }}
        >
          <FaTimes />
        </button>

        <h3 style={{ marginTop: 0 }}>Edit Product</h3>
        
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '15px' }}>
            <label style={{ display: 'block', marginBottom: '5px' }}>Product Name</label>
            <input name="name" value={formData.name} onChange={handleChange} required style={{ width: '100%' }} />
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label style={{ display: 'block', marginBottom: '5px' }}>SKU (Code)</label>
            <input name="sku" value={formData.sku} onChange={handleChange} style={{ width: '100%' }} />
          </div>

          <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
            <div style={{ flex: 1 }}>
              {/* CHANGED TO RUPEE */}
              <label style={{ display: 'block', marginBottom: '5px' }}>Price (₹)</label>
              <input type="number" step="0.01" name="price" value={formData.price} onChange={handleChange} required style={{ width: '100%' }} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', marginBottom: '5px' }}>Min Stock Alert</label>
              <input type="number" name="min_stock_level" value={formData.min_stock_level} onChange={handleChange} required style={{ width: '100%' }} />
            </div>
          </div>

          {/* READ ONLY FIELD */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '5px' }}>Current Quantity (Managed via Transactions)</label>
            <input 
              type="text" 
              value={`${product.quantity} units`} 
              disabled 
              style={{ width: '100%', backgroundColor: '#f1f5f9', cursor: 'not-allowed', color: '#64748b', border: '1px solid #e2e8f0' }} 
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
            <FaSave /> {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default EditProductModal;