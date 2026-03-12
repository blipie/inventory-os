import { FaPrint, FaTimes } from 'react-icons/fa';

const ReceiptModal = ({ invoice, items, onClose }) => {
  const formatRupee = (amount) => {
    return `₹${Number(amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
      backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center',
      zIndex: 2000
    }}>
      <div className="card invoice-card" style={{ width: '500px', maxHeight: '90vh', overflowY: 'auto', padding: '0', background: 'white' }}>
        
        {/* HEADER */}
        <div style={{ padding: '20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc' }}>
          <h3 style={{ margin: 0 }}>Receipt #{invoice.id}</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer' }}><FaTimes /></button>
        </div>

        {/* PRINTABLE AREA */}
        <div id="printable-area" style={{ padding: '30px' }}>
          <div style={{ textAlign: 'center', marginBottom: '20px' }}>
            <h2 style={{ margin: 0, color: '#1e293b' }}>INVOICE</h2>
            <p style={{ color: '#64748b', fontSize: '12px' }}>InventoryOS Inc.</p>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '20px' }}>
            <div>
              <strong>Bill To:</strong><br />
              {invoice.customer_name || 'Walk-in Customer'}
            </div>
            <div style={{ textAlign: 'right' }}>
              <strong>Date:</strong> {new Date(invoice.created_at).toLocaleDateString('en-IN')}<br />
              <strong>Time:</strong> {new Date(invoice.created_at).toLocaleTimeString('en-IN')}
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
              {items.map((item, idx) => {
                const itemTotal = item.price_at_sale * item.quantity;
                const finalTotal = itemTotal * ((100 - (item.discount_percent || 0)) / 100);
                
                return (
                  <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '8px 0' }}>
                      {item.products?.name || 'Unknown Product'}
                      {item.discount_percent > 0 && (
                        <div style={{ fontSize: '10px', color: '#ef4444' }}>Disc: {item.discount_percent}% off</div>
                      )}
                    </td>
                    <td style={{ textAlign: 'center', padding: '8px 0' }}>{item.quantity}</td>
                    <td style={{ textAlign: 'right', padding: '8px 0' }}>{formatRupee(finalTotal)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <div style={{ width: '250px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                <span>Subtotal:</span>
                <span>{formatRupee(invoice.total_amount)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', color: '#ef4444' }}>
                <span>- Discount:</span>
                <span>{formatRupee(invoice.discount || 0)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '16px', borderTop: '2px solid #000', paddingTop: '10px' }}>
                <span>Grand Total:</span>
                <span>{formatRupee(invoice.net_total || invoice.total_amount)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div style={{ padding: '20px', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end' }}>
          <button className="btn btn-primary" onClick={() => window.print()}>
            <FaPrint /> Print Receipt
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReceiptModal;