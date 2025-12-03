import React, { useState } from 'react';
import { Plus, Star, ShoppingCart, ShoppingBag } from 'lucide-react';
import { useProducts } from '../context/ProductContext';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

const ProductCatalog = () => {
  const { products } = useProducts();
  const { addToCart } = useCart();
  const { user } = useAuth();
  const [quantities, setQuantities] = useState({});
  const [addedToCart, setAddedToCart] = useState({});

  const handleAddToCart = (productId) => {
    const product = products.find(p => p.id === productId);
    if (product) {
      const quantity = quantities[productId] || 1;
      addToCart(product, quantity);
      setQuantities(prev => ({ ...prev, [productId]: 1 }));
      setAddedToCart(prev => ({ ...prev, [productId]: true }));
      
      // Reset the "added" state after 2 seconds
      setTimeout(() => {
        setAddedToCart(prev => ({ ...prev, [productId]: false }));
      }, 2000);
    }
  };

  const updateQuantity = (productId, quantity) => {
    setQuantities(prev => ({ ...prev, [productId]: Math.max(1, quantity) }));
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Fresh Products</h1>
        <p className="text-gray-600">Discover fresh, locally grown produce directly from farmers</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.map((product) => (
          <div key={product.id} className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <div className="relative">
              <img
                src={product.image}
                alt={product.name}
                className="w-full h-48 object-cover"
              />
              <div className="absolute top-4 right-4 bg-green-600 text-white px-2 py-1 rounded-full text-sm font-semibold">
                ₹{(product.price * 83).toFixed(0)}/{product.unit}
              </div>
            </div>

            <div className="p-6">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xl font-bold text-gray-900">{product.name}</h3>
                <div className="flex items-center space-x-1 text-yellow-500">
                  <Star className="h-4 w-4 fill-current" />
                  <span className="text-sm text-gray-600">4.8</span>
                </div>
              </div>

              <p className="text-gray-600 mb-3 line-clamp-2">{product.description}</p>

              <div className="flex items-center justify-between mb-4">
                <span className="text-sm text-green-600 font-semibold">{product.category}</span>
                <span className="text-sm text-gray-500">{product.stock} in stock</span>
              </div>

              {user?.role !== 'farmer' && (
                <div className="flex items-center space-x-2">
                  <div className="flex items-center border border-gray-300 rounded-lg">
                    <button
                      onClick={() => updateQuantity(product.id, (quantities[product.id] || 1) - 1)}
                      className="px-3 py-1 text-gray-600 hover:text-gray-800"
                      disabled={(quantities[product.id] || 1) <= 1}
                    >
                      -
                    </button>
                    <span className="px-3 py-1 border-x border-gray-300">
                      {quantities[product.id] || 1}
                    </span>
                    <button
                      onClick={() => updateQuantity(product.id, (quantities[product.id] || 1) + 1)}
                      className="px-3 py-1 text-gray-600 hover:text-gray-800"
                      disabled={(quantities[product.id] || 1) >= product.stock}
                    >
                      +
                    </button>
                  </div>
                  <button
                    onClick={() => handleAddToCart(product.id)}
                    className={`flex-1 py-2 px-4 rounded-lg font-semibold transition-all flex items-center justify-center space-x-2 ${
                      addedToCart[product.id] 
                        ? 'bg-green-700 text-white' 
                        : 'bg-green-600 text-white hover:bg-green-700'
                    }`}
                    disabled={product.stock === 0}
                  >
                    <ShoppingCart className="h-4 w-4" />
                    <span>{addedToCart[product.id] ? 'Added!' : 'Add to Cart'}</span>
                  </button>
                </div>
              )}
              
              {user?.role !== 'farmer' && (
                <div className="mt-2">
                  <button
                    onClick={() => handleAddToCart(product.id)}
                    className="w-full bg-orange-600 text-white py-2 px-4 rounded-lg font-semibold hover:bg-orange-700 transition-all flex items-center justify-center space-x-2"
                    disabled={product.stock === 0}
                  >
                    <ShoppingBag className="h-4 w-4" />
                    <span>Buy Now</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {products.length === 0 && (
        <div className="text-center py-12">
          <div className="bg-gray-100 rounded-full p-8 w-32 h-32 mx-auto mb-4 flex items-center justify-center">
            <Plus className="h-12 w-12 text-gray-400" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No Products Yet</h3>
          <p className="text-gray-600">Products will appear here once they're added by farmers.</p>
        </div>
      )}
    </div>
  );
};

export default ProductCatalog;