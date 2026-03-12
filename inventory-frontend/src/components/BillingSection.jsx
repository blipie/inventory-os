import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { toast } from 'react-toastify';
import { FaShoppingCart, FaTrash, FaCheckCircle, FaSearch, FaSync, FaBox, FaPause, FaPlay, FaSortAmountDown, FaFilter } from 'react-icons/fa';
import InvoiceModal from './InvoiceModal';

const BillingSection = () => {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [loading, setLoading] = useState(false);
  const [showInvoice, setShowInvoice] = useState(false);
  
  // Category Filtering
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [uniqueCategories, setUniqueCategories] = useState(['All']);

  // NEW: Advanced Sorting and Filtering States
  const [sortBy, setSortBy] = useState('name-asc');
  const [stockFilter, setStockFilter] = useState('all');

  // Hold Cart Logic
  const [heldCarts, setHeldCarts] = useState(() => {
    const saved = localStorage.getItem('heldCarts');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    localStorage.setItem('heldCarts', JSON.stringify(heldCarts));
  }, [heldCarts]);

  const fetchProducts = async () => {
    const { data } = await supabase.from('products').select('*, categories(name)').gt('quantity', 0).order('name');
    const fetchedProducts = data || [];
    setProducts(fetchedProducts);

    const categories = ['All', ...new Set(fetchedProducts.map(p => p.categories?.name).filter(Boolean))];
    setUniqueCategories(categories);
  };

  const formatRupee = (amount) => {
    return `₹${Number(amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const addToCart = (product) => {
    const existing = cart.find(item => item.id === product.id);
    if (existing) {
      if (existing.cartQty >= product.quantity) return toast.error("Max stock reached!");
      setCart(cart.map(item => item.id === product.id ? { ...item, cartQty: item.cartQty + 1 } : item));
    } else {
      setCart([...cart, { ...product, cartQty: 1, discount: 0 }]); 
    }
  };

  const handleQtyChange = (id, newQty, maxStock) => {
    if (isNaN(newQty) || newQty < 1) return;
    if (newQty > maxStock) {
      toast.error(`Only ${maxStock} items in stock!`);
      setCart(cart.map(item => item.id === id ? { ...item, cartQty: maxStock } : item));
      return;
    }
    setCart(cart.map(item => item.id === id ? { ...item, cartQty: newQty } : item));
  };

  const handleDiscountChange = (id, newDiscount) => {
    let discount = parseFloat(newDiscount);
    if (isNaN(discount) || discount < 0) discount = 0;
    if (discount > 100) discount = 100;
    setCart(cart.map(item => item.id === id ? { ...item, discount: discount } : item));
  };

  const removeFromCart = (id) => {
    setCart(cart.filter(item => item.id !== id));
  };

  const holdCurrentCart = () => {
    if (cart.length === 0) return;
    setHeldCarts([...heldCarts, { cart, customerName, timestamp: new Date().toLocaleTimeString('en-IN') }]);
    setCart([]);
    setCustomerName('');
    toast.info("Cart placed on hold!");
  };

  const resumeCart = (index) => {
    if (cart.length > 0) return toast.error("Please clear or hold your current cart before resuming another.");
    const targetCart = heldCarts[index];
    setCart(targetCart.cart);
    setCustomerName(targetCart.customerName);
    const updatedHolds = heldCarts.filter((_, i) => i !== index);
    setHeldCarts(updatedHolds);
  };

  const initiateCheckout = () => {
    if (cart.length === 0) return toast.error("Cart is empty");
    setShowInvoice(true);
  };

  const finalizeSale = async (invoiceData) => {
    setShowInvoice(false);
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Please login first");

      const subtotal = cart.reduce((sum, item) => sum + (item.price * item.cartQty * ((100 - item.discount) / 100)), 0);

      const { data: invoice, error: invError } = await supabase.from('invoices').insert([{ 
        user_id: user.id, customer_name: customerName || 'Walk-in Customer', total_amount: subtotal, discount: invoiceData.discountAmount, net_total: invoiceData.grandTotal 
      }]).select().single();

      if (invError) throw invError;

      const invoiceItems = cart.map(item => ({
        invoice_id: invoice.id, product_id: item.id, quantity: item.cartQty, price_at_sale: item.price, discount_percent: item.discount
      }));

      const transactions = cart.map(item => ({
        product_id: item.id, user_id: user.id, change_amount: -item.cartQty, transaction_type: 'SALE', reason: `Invoice #${invoice.id}`
      }));

      await supabase.from('invoice_items').insert(invoiceItems);
      await supabase.from('transactions').insert(transactions);

      toast.success("Sale Saved Successfully!");
      setCart([]);
      setCustomerName('');
      fetchProducts();

    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  // --- NEW: PROCESSING FILTER & SORT PIPELINE ---
  let processedProducts = products.filter(p => {
    // 1. Search text
    if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false;
    // 2. Category selection
    if (selectedCategory !== 'All' && p.categories?.name !== selectedCategory) return false;
    // 3. Stock Level Filter
    if (stockFilter === 'low' && p.quantity >= p.min_stock_level) return false;
    if (stockFilter === 'healthy' && p.quantity < p.min_stock_level) return false;
    return true;
  });

  // 4. Sort logic
  processedProducts.sort((a, b) => {
    if (sortBy === 'name-asc') return a.name.localeCompare(b.name);
    if (sortBy === 'price-asc') return a.price - b.price;
    if (sortBy === 'price-desc') return b.price - a.price;
    return 0;
  });
  
  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.cartQty * ((100 - (item.discount || 0)) / 100)), 0);

  return (
    <div style={{ display: 'flex', gap: '30px', height: 'calc(100vh - 100px)' }}>
      {/* LEFT SIDE: CATALOG */}
      <div style={{ flex: '1', display: 'flex', flexDirection: 'column', paddingRight: '10px' }}>
        
        {/* Search & Refresh */}
        <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <FaSearch style={{ position: 'absolute', top: '12px', left: '15px', color: '#94a3b8' }} />
            <input type="text" placeholder="Search items..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ paddingLeft: '40px', margin: 0 }} />
          </div>
          <button className="btn" onClick={fetchProducts} style={{ background: 'white', border: '1px solid #cbd5e1' }}><FaSync /></button>
        </div>

        {/* NEW: Sorting & Filtering Controls */}
        <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', background: 'white', padding: '5px 10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
            <FaSortAmountDown style={{ color: '#64748b' }}/>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} style={{ border: 'none', outline: 'none', background: 'transparent', fontSize: '13px', cursor: 'pointer' }}>
              <option value="name-asc">Name (A-Z)</option>
              <option value="price-asc">Price (Low to High)</option>
              <option value="price-desc">Price (High to Low)</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', background: 'white', padding: '5px 10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
            <FaFilter style={{ color: '#64748b' }}/>
            <select value={stockFilter} onChange={(e) => setStockFilter(e.target.value)} style={{ border: 'none', outline: 'none', background: 'transparent', fontSize: '13px', cursor: 'pointer' }}>
              <option value="all">All Stock Levels</option>
              <option value="low">Low Stock Alerts</option>
              <option value="healthy">Healthy Stock</option>
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '10px', marginBottom: '10px' }}>
          {uniqueCategories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              style={{
                padding: '6px 16px', borderRadius: '20px', border: 'none', cursor: 'pointer', whiteSpace: 'nowrap', fontWeight: 'bold', fontSize: '12px', transition: 'all 0.2s',
                background: selectedCategory === cat ? '#2563eb' : '#e2e8f0',
                color: selectedCategory === cat ? 'white' : '#475569',
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        <div className="pos-grid" style={{ overflowY: 'auto', flex: 1, alignContent: 'start' }}>
          {processedProducts.length === 0 ? <p style={{ color: '#94a3b8', width: '100%' }}>No items match your filters.</p> : 
            processedProducts.map(p => (
              <div key={p.id} className="product-card" onClick={() => addToCart(p)}>
                <div>
                  <div style={{ fontWeight: '600', fontSize: '15px', marginBottom: '5px' }}>{p.name}</div>
                  <div style={{ color: '#64748b', fontSize: '13px' }}>{formatRupee(p.price)}</div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className={`stock-badge ${p.quantity < p.min_stock_level ? 'low' : 'good'}`}>{p.quantity} Left</span>
                  <div style={{ background: '#f1f5f9', padding: '6px', borderRadius: '50%', color: '#2563eb' }}><FaBox /></div>
                </div>
              </div>
            ))
          }
        </div>
      </div>

      {/* RIGHT SIDE: CART */}
      <div className="card" style={{ width: '420px', display: 'flex', flexDirection: 'column', padding: '25px', height: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '15px', borderBottom: '1px solid #e2e8f0', marginBottom: '15px' }}>
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
            <FaShoppingCart style={{ color: '#2563eb' }} /> Current Sale
          </h3>
          <button 
            onClick={holdCurrentCart} 
            disabled={cart.length === 0}
            style={{ display: 'flex', alignItems: 'center', gap: '5px', background: '#fffbeb', color: '#d97706', border: '1px solid #fde68a', padding: '6px 12px', borderRadius: '6px', cursor: cart.length === 0 ? 'not-allowed' : 'pointer', fontWeight: 'bold', fontSize: '12px', opacity: cart.length === 0 ? 0.5 : 1 }}
          >
            <FaPause /> Hold Cart
          </button>
        </div>

        {heldCarts.length > 0 && (
          <div style={{ marginBottom: '15px', background: '#f8fafc', padding: '10px', borderRadius: '8px', border: '1px dashed #cbd5e1' }}>
            <div style={{ fontSize: '11px', fontWeight: 'bold', color: '#64748b', marginBottom: '8px' }}>HELD CARTS ({heldCarts.length})</div>
            {heldCarts.map((hc, index) => (
              <div key={index} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'white', padding: '8px 10px', borderRadius: '4px', marginBottom: '5px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '12px', fontWeight: '600' }}>
                  {hc.customerName || `Customer #${index + 1}`} <span style={{ color: '#94a3b8', fontWeight: 'normal' }}>• {hc.cart.length} items</span>
                </div>
                <button onClick={() => resumeCart(index)} style={{ background: '#dcfce7', color: '#166534', border: 'none', padding: '4px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <FaPlay /> Resume
                </button>
              </div>
            ))}
          </div>
        )}

        <input type="text" placeholder="Customer Name (Optional)" value={customerName} onChange={(e) => setCustomerName(e.target.value)} style={{ marginBottom: '15px' }} />

        <div className="cart-items-container">
          {cart.length === 0 ? <p style={{textAlign:'center', color:'#94a3b8', marginTop:'50px'}}>Cart Empty</p> : 
            cart.map(item => (
              <div key={item.id} style={{ padding: '12px 0', borderBottom: '1px dashed #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <div style={{ fontWeight: '500', fontSize: '14px' }}>{item.name}</div>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>{formatRupee(item.price)} each</div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <span style={{fontSize: '11px', color: '#64748b'}}>Qty:</span>
                    <input type="number" min="1" max={item.quantity} value={item.cartQty} onFocus={(e)=>e.target.select()} onChange={(e) => handleQtyChange(item.id, parseInt(e.target.value), item.quantity)} style={{ width: '45px', padding: '4px', textAlign: 'center', margin: 0 }} />
                    <span style={{fontSize: '11px', color: '#64748b', marginLeft: '5px'}}>Disc%:</span>
                    <input type="number" min="0" max="100" value={item.discount} onFocus={(e)=>e.target.select()} onChange={(e) => handleDiscountChange(item.id, e.target.value)} style={{ width: '40px', padding: '4px', textAlign: 'center', margin: 0, color: item.discount > 0 ? '#ef4444' : 'inherit' }} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ textAlign: 'right' }}>
                      {item.discount > 0 && <div style={{ fontSize: '10px', textDecoration: 'line-through', color: '#94a3b8' }}>{formatRupee(item.price * item.cartQty)}</div>}
                      <div style={{ fontWeight: '600', fontSize: '14px' }}>{formatRupee(item.price * item.cartQty * ((100 - item.discount)/100))}</div>
                    </div>
                    <FaTrash style={{ color: '#ef4444', cursor: 'pointer', marginLeft: '5px' }} onClick={() => removeFromCart(item.id)} />
                  </div>
                </div>
              </div>
            ))
          }
        </div>

        <div style={{ marginTop: 'auto', paddingTop: '20px', borderTop: '2px solid #e2e8f0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '18px', fontWeight: 'bold', marginBottom: '20px' }}>
            <span>Total</span><span style={{ color: '#2563eb' }}>{formatRupee(cartTotal)}</span>
          </div>
          <button className="btn btn-primary" style={{ width: '100%', padding: '15px' }} onClick={initiateCheckout} disabled={loading || cart.length === 0}>
            {loading ? 'Processing...' : 'Review Bill & Pay'}
          </button>
        </div>
      </div>

      {showInvoice && (
        <InvoiceModal cart={cart} customerName={customerName} subtotal={cartTotal} onClose={() => setShowInvoice(false)} onConfirm={finalizeSale} />
      )}
    </div>
  );
};

export default BillingSection;