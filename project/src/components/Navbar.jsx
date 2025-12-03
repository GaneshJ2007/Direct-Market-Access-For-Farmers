import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Leaf, ShoppingCart, Package, LogOut, Home, MessageSquare } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import FeedbackForm from './FeedbackForm';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { getTotalItems } = useCart();
  const location = useLocation();
  const totalItems = getTotalItems();
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);

  const isActive = (path) => location.pathname === path;

  return (
    <>
      <nav className="bg-white shadow-lg border-b-4 border-green-500">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <Link to="/" className="flex items-center space-x-2">
                <Leaf className="h-8 w-8 text-green-600" />
                <span className="text-xl font-bold text-gray-900">FarmDirect</span>
              </Link>
            </div>

            <div className="flex items-center space-x-6">
              <Link
                to="/"
                className={`flex items-center space-x-1 px-3 py-2 rounded-lg transition-all ${
                  isActive('/') ? 'bg-green-100 text-green-700' : 'text-gray-600 hover:text-green-600'
                }`}
              >
                <Home className="h-5 w-5" />
                <span>Catalog</span>
              </Link>

              {user?.role === 'farmer' && (
                <Link
                  to="/manage"
                  className={`flex items-center space-x-1 px-3 py-2 rounded-lg transition-all ${
                    isActive('/manage') ? 'bg-green-100 text-green-700' : 'text-gray-600 hover:text-green-600'
                  }`}
                >
                  <Package className="h-5 w-5" />
                  <span>Manage</span>
                </Link>
              )}

              <Link
                to="/cart"
                className={`flex items-center space-x-1 px-3 py-2 rounded-lg transition-all relative ${
                  isActive('/cart') ? 'bg-green-100 text-green-700' : 'text-gray-600 hover:text-green-600'
                }`}
              >
                <ShoppingCart className="h-5 w-5" />
                <span>Cart</span>
                {totalItems > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    {totalItems}
                  </span>
                )}
              </Link>

              {user?.role === 'customer' && (
                <button
                  onClick={() => setIsFeedbackOpen(true)}
                  className="flex items-center space-x-1 px-3 py-2 rounded-lg transition-all text-gray-600 hover:text-green-600"
                >
                  <MessageSquare className="h-5 w-5" />
                  <span>Feedback</span>
                </button>
              )}

              <div className="flex items-center space-x-3">
                <span className="text-sm text-gray-600">
                  Welcome, {user?.name}
                </span>
                <button
                  onClick={logout}
                  className="flex items-center space-x-1 text-red-600 hover:text-red-700 px-3 py-2 rounded-lg hover:bg-red-50 transition-all"
                >
                  <LogOut className="h-5 w-5" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </nav>
      <FeedbackForm isOpen={isFeedbackOpen} onClose={() => setIsFeedbackOpen(false)} />
    </>
  );
};

export default Navbar;