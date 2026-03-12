import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// 1. IMPORT YOUR COMPONENTS HERE
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import AddProduct from './components/AddProduct'; // <--- THIS LINE IS CRITICAL

function App() {
  return (
    <Router>
      <Routes>
        {/* 2. DEFINE THE ROUTES HERE */}
        <Route path="/" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/add-product" element={<AddProduct />} /> {/* <--- THIS LINKS THE URL TO THE PAGE */}
      </Routes>
      
      {/* Toast Notifications */}
      <ToastContainer position="bottom-right" theme="colored" />
    </Router>
  );
}

export default App;