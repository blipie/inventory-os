import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { toast } from 'react-toastify';
import { FaSave } from 'react-icons/fa';

const StockForm = ({ onUpdate }) => {
  const [products, setProducts] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [action, setAction] = useState('ADD'); // 'ADD' or 'REMOVE'
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    const { data } = await supabase.from('products').select('id, name, quantity').order('name');
    setProducts(data || []);
    if (data && data.length > 0) setSelectedProductId(data[0].id);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const qty = parseInt(quantity);
      if (isNaN(qty) || qty <= 0) throw new Error("Enter a valid positive quantity.");

      const product = products.find(p => p.id === parseInt(selectedProductId));
      if (!product) throw new Error("Please select a product.");

      let changeAmount = action === 'ADD' ? qty : -qty;

      // PREVENTION: BLOCK NEGATIVE INVENTORY
      if (product.quantity + changeAmount < 0) {
        throw new Error(`Cannot remove ${qty}. Only ${product.quantity} left in stock.`);
      }

      const { data: { user } } = await supabase.auth.getUser();

      const { error } = await supabase.from('transactions').insert([{
        product_id: product.id,
        user_id: user?.id,
        change_amount: changeAmount,
        transaction_type: action === 'ADD' ? 'RESTOCK' : 'MANUAL REDUCTION',
        reason: 'Quick Dashboard Update'
      }]);

      if (error) throw error;

      toast.success("Stock updated successfully!");
      setQuantity('');
      fetchProducts(); // Refresh internal dropdown list
      if (onUpdate) onUpdate(); // Refresh main dashboard

    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '15px', flexWrap: 'wrap', alignItems: 'center' }}>
      <select 
        value={selectedProductId} 
        onChange={(e) => setSelectedProductId(e.target.value)}
        style={{ flex: '2', minWidth: '200px', margin: 0 }}
      >
        <option value="" disabled>Select Product...</option>
        {products.map(p => (
          <option key={p.id} value={p.id}>{p.name} (In Stock: {p.quantity})</option>
        ))}
      </select>

      <select 
        value={action} 
        onChange={(e) => setAction(e.target.value)}
        style={{ flex: '1', minWidth: '100px', margin: 0 }}
      >
        <option value="ADD">Add Stock (+)</option>
        <option value="REMOVE">Remove Stock (-)</option>
      </select>

      <input 
        type="number" 
        min="1" 
        placeholder="Qty" 
        value={quantity} 
        onChange={(e) => setQuantity(e.target.value)}
        style={{ flex: '1', minWidth: '80px', margin: 0 }}
        required
      />

      <button type="submit" className="btn btn-primary" disabled={loading} style={{ margin: 0 }}>
        <FaSave /> {loading ? 'Saving...' : 'Update'}
      </button>
    </form>
  );
};

export default StockForm;