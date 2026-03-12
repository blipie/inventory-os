import { useState } from 'react';
import { FaPrint, FaTimes, FaCheckCircle } from 'react-icons/fa';

const InvoiceModal = ({ cart, customerName, subtotal, onClose, onConfirm }) => {
  const [discountPercent, setDiscountPercent] = useState(0);
  const [taxPercent, setTaxPercent] = useState(0); // Optional: Set to 10 or similar if needed

  // Calculations
  const discountAmount = (subtotal * discountPercent) / 100;
  const taxableAmount = subtotal - discountAmount;
  const taxAmount = (taxableAmount * taxPercent) / 100;
  const grandTotal = taxableAmount + taxAmount;

  // HELPER: Format as Indian Rupee
  const formatRupee = (amount) => {
    return `₹${Number(amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
      backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center',
      zIndex: 2000
    }}>
      <div className="card invoice-card" style={{ width: '500px', maxHeight: '90vh', overflowY: 'auto', padding: '0' }}>
        
        {/* HEADER */}
        <div style={{ padding: '20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc' }}>
          <h3 style={{ margin: 0 }}>Bill Preview</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer' }}><FaTimes /></button>
        </div>

        {/* INVOICE CONTENT (This part prints) */}
        <div id="printable-area" style={{ padding: '30px' }}>
          
          <div style={{ textAlign: 'center', marginBottom: '20px' }}>
            <h2 style={{ margin: 0, color: '#1e293b' }}>INVOICE</h2>
            <p style={{ color: '#64748b', fontSize: '12px' }}>InventoryOS Inc.</p>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '20px' }}>
            <div>
              <strong>Bill To:</strong><br />
              {customerName || 'Walk-in Customer'}
            </div>
            <div style={{ textAlign: 'right' }}>
              <strong>Date:</strong> {new Date().toLocaleDateString('en-IN')}<br />
              <strong>Time:</strong> {new Date().toLocaleTimeString('en-IN')}
            </div>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', marginBottom: '20px' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #000' }}>
                <th style={{ textAlign: 'left', padding: '5px 0' }}>Item</th>
                <th style={{ textAlign: 'center', padding: '5px 0' }}>Qty</th>
                <th style={{ textAlign: 'right', padding: '5px 0' }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {cart.map((item) => (
                <tr key={item.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <td style={{ padding: '8px 0' }}>
                    {item.name}
                    {item.discount > 0 && (
                      <div style={{ fontSize: '10px', color: '#ef4444' }}>
                        Disc: {item.discount}% off
                      </div>
                    )}
                  </td>
                  <td style={{ textAlign: 'center', padding: '8px 0' }}>{item.cartQty}</td>
                  <td style={{ textAlign: 'right', padding: '8px 0' }}>
                    {formatRupee(item.price * item.cartQty * ((100 - (item.discount || 0)) / 100))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* TOTALS & DISCOUNTS */}
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <div style={{ width: '250px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                <span>Subtotal:</span>
                <span>{formatRupee(subtotal)}</span>
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' }}>
                <span>Discount (%):</span>
                {/* Input for Discount - Only shows on screen, hidden on print if styled right */}
                <input 
                  type="number" 
                  min="0" 
                  max="100" 
                  value={discountPercent} 
                  onChange={(e) => setDiscountPercent(Number(e.target.value))}
                  className="no-print"
                  style={{ width: '60px', padding: '2px', textAlign: 'right' }}
                />
                {/* Text for Print */}
                <span className="print-only" style={{ display: 'none' }}>{discountPercent}%</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', color: '#ef4444' }}>
                <span>- Discount Amt:</span>
                <span>{formatRupee(discountAmount)}</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '16px', borderTop: '2px solid #000', paddingTop: '10px' }}>
                <span>Grand Total:</span>
                <span>{formatRupee(grandTotal)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* FOOTER ACTIONS */}
        <div style={{ padding: '20px', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between' }}>
          <button className="btn" onClick={() => window.print()} style={{ background: 'white', border: '1px solid #cbd5e1' }}>
            <FaPrint /> Print Receipt
          </button>
          
          <button 
            className="btn btn-primary" 
            onClick={() => onConfirm({ discountPercent, discountAmount, grandTotal })}
          >
            <FaCheckCircle /> Confirm & Save
          </button>
        </div>
      </div>
    </div>
  );
};

export default InvoiceModal;