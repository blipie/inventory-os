import { useState } from 'react';
import { supabase } from '../supabaseClient';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FaBox, FaLock, FaEnvelope, FaUserPlus, FaSignInAlt } from 'react-icons/fa';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const navigate = useNavigate();

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      if (isSignUp) {
        // --- REGISTRATION LOGIC ---
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        
        toast.success("Account created! You have been assigned the default 'Sales' role.");
        if (data.session) navigate('/dashboard', { state: { initialRole: 'sales' } }); 
        else toast.info("Please check your email to verify your account.");

      } else {
        // --- LOGIN LOGIC (SMART ROUTING) ---
        const { data: authData, error: authError } = await supabase.auth.signInWithPassword({ email, password });
        
        // FIXED: Now properly checking authError
        if (authError) throw authError; 
        
        // Fetch role before navigating
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', authData.user.id)
          .single();

        const role = profile?.role || 'sales';
        
        toast.success(`Welcome back! Logged in as ${role.toUpperCase()}`);
        
        // Pass the role securely through React Router state
        navigate('/dashboard', { state: { initialRole: role } });
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="layout-centered">
      <div className="card" style={{ width: '100%', maxWidth: '400px', padding: '40px' }}>
        
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <div style={{ 
            background: '#eff6ff', color: '#2563eb', width: '60px', height: '60px', 
            borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '28px', margin: '0 auto 15px auto'
          }}>
            <FaBox />
          </div>
          <h2 style={{ margin: 0, color: '#1e293b' }}>InventoryOS</h2>
          <p style={{ margin: '5px 0 0 0', color: '#64748b' }}>
            {isSignUp ? 'Create a new staff account' : 'Sign in to your workspace'}
          </p>
        </div>

        <form onSubmit={handleAuth}>
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '500', color: '#475569' }}>Email Address</label>
            <div style={{ position: 'relative' }}>
              <FaEnvelope style={{ position: 'absolute', top: '15px', left: '15px', color: '#94a3b8' }} />
              <input 
                type="email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                required 
                placeholder="name@company.com"
                style={{ paddingLeft: '40px' }} 
              />
            </div>
          </div>

          <div style={{ marginBottom: '25px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '500', color: '#475569' }}>Password</label>
            <div style={{ position: 'relative' }}>
              <FaLock style={{ position: 'absolute', top: '15px', left: '15px', color: '#94a3b8' }} />
              <input 
                type="password" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                required 
                placeholder="••••••••"
                style={{ paddingLeft: '40px' }}
                minLength="6"
              />
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%', padding: '12px', fontSize: '16px' }} 
            disabled={loading}
          >
            {loading ? 'Processing...' : (isSignUp ? <><FaUserPlus /> Create Account</> : <><FaSignInAlt /> Login to Dashboard</>)}
          </button>
        </form>

        {/* TOGGLE LINK */}
        <div style={{ marginTop: '20px', textAlign: 'center', fontSize: '14px' }}>
          <span style={{ color: '#64748b' }}>
            {isSignUp ? "Already have an account?" : "Need an account?"}
          </span>
          <button 
            type="button" 
            onClick={() => setIsSignUp(!isSignUp)}
            style={{ 
              background: 'none', border: 'none', color: '#2563eb', fontWeight: 'bold', 
              cursor: 'pointer', paddingLeft: '5px' 
            }}
          >
            {isSignUp ? "Sign In" : "Register"}
          </button>
        </div>

        <div style={{ marginTop: '20px', textAlign: 'center', fontSize: '12px', color: '#94a3b8' }}>
          Restricted Access • Authorized Personnel Only
        </div>
      </div>
    </div>
  );
};

export default Login;