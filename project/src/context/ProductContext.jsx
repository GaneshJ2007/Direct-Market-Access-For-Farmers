import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useAuth } from './AuthContext';

const ProductContext = createContext(undefined);

export const useProducts = () => {
  const context = useContext(ProductContext);
  if (!context) {
    throw new Error('useProducts must be used within a ProductProvider');
  }
  return context;
};

export const ProductProvider = ({ children }) => {
  const [products, setProducts] = useState([
    {
      id: 'tomato-1',
      name: 'Tomato',
      price: 0.06, // ~$0.06 per unit
      description: 'Fresh vine-ripened tomatoes, juicy and sweet.',
      category: 'Vegetables',
      image: 'https://images.pexels.com/photos/533280/pexels-photo-533280.jpeg',
      farmerId: '1',
      stock: 100,
      unit: 'kg'
    },
    {
      id: 'potato-1',
      name: 'Potato',
      price: 0.04,
      description: 'Starchy potatoes, great for roasting and mashing.',
      category: 'Vegetables',
      image: 'https://images.pexels.com/photos/1437267/pexels-photo-1437267.jpeg',
      farmerId: '1',
      stock: 200,
      unit: 'kg'
    },
    {
      id: 'carrot-1',
      name: 'Carrot',
      price: 0.05,
      description: 'Crunchy, sweet carrots full of vitamins.',
      category: 'Vegetables',
      image: 'https://images.pexels.com/photos/1503096/pexels-photo-1503096.jpeg',
      farmerId: '1',
      stock: 150,
      unit: 'kg'
    },
    {
      id: 'apple-1',
      name: 'Apple',
      price: 0.3,
      description: 'Crisp and juicy apples, perfect for snacking.',
      category: 'Fruits',
      image: 'https://images.pexels.com/photos/102104/pexels-photo-102104.jpeg',
      farmerId: '1',
      stock: 80,
      unit: 'kg'
    }
  ]);

  const { user } = useAuth();
  // Vite exposes env vars on import.meta.env; use VITE_ prefix for custom vars
  const API_BASE = typeof import.meta !== 'undefined' ? (import.meta.env.VITE_API_URL || '') : '';

  // prevent duplicate claiming (React StrictMode may double-run effects)
  const claimedRef = useRef(new Set());

  // Claim default products for a farmer when they first log in (if they have none)
  useEffect(() => {
    if (!user || user.role !== 'farmer') return;
    if (claimedRef.current.has(user.id)) return; // already claimed in this session

    const myProducts = products.filter(p => p.farmerId === user.id);
    if (myProducts.length > 0) {
      claimedRef.current.add(user.id);
      return; // already have products
    }

    const defaultProducts = products.filter(p => p.farmerId === '1');
    if (defaultProducts.length === 0) return;

    // Create copies and mark them with an originalDefaultId to avoid future duplicates
    const timestamp = Date.now();
    const copies = defaultProducts.map((d, idx) => ({
      ...d,
      id: `${timestamp}-${Math.random().toString(36).slice(2)}-${idx}`,
      farmerId: user.id,
      originalDefaultId: d.id || `default-${idx}`
    }));

    setProducts(prev => [...prev, ...copies]);
    claimedRef.current.add(user.id);
  }, [user]);

  // Try to load vendor items from backend on first load. If it fails, keep the built-in defaults.
  useEffect(() => {
    let mounted = true;
    // default to local backend if VITE_API_URL isn't set
    const base = API_BASE || 'http://localhost:5000';
    fetch(base + '/vendoritems')
      .then(res => res.json())
      .then(data => {
        if (!mounted) return;
        if (data && Array.isArray(data.items)) {
          setProducts(data.items.map(item => ({ ...item })));
        }
      }).catch(err => {
        console.warn('Could not fetch vendor items from backend, using local defaults', err);
      });
    return () => { mounted = false; };
  }, []);

  // Explicit function to let the farmer claim default products (used by UI)
  const claimDefaultProducts = (farmerId) => {
    if (!farmerId) return;
    // Don't allow multiple claims for same farmer
    if (claimedRef.current.has(farmerId)) return;

    const defaultProducts = products.filter(p => p.farmerId === '1');
    if (defaultProducts.length === 0) return;
    const timestamp = Date.now();
    const copies = defaultProducts.map((d, idx) => ({
      ...d,
      id: `${timestamp}-${Math.random().toString(36).slice(2)}-${idx}`,
      farmerId,
      originalDefaultId: d.id || `default-${idx}`
    }));
    setProducts(prev => [...prev, ...copies]);
    claimedRef.current.add(farmerId);
  };

  const addProduct = (product) => {
    // Optimistic: create locally, then POST to backend if available
    const localId = Date.now().toString();
    const newProduct = { ...product, id: localId };
    setProducts(prev => [...prev, newProduct]);
    if (!API_BASE) return;
    fetch(API_BASE + '/vendoritems', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(product)
    }).then(async (res) => {
      if (!res.ok) {
        throw new Error('Failed to persist product');
      }
      const body = await res.json().catch(() => ({}));
      // If backend returned an itemId, replace local id with server id
      if (body && body.itemId) {
        setProducts(prev => prev.map(p => p.id === localId ? { ...p, id: body.itemId } : p));
      }
    }).catch(err => {
      console.warn('Could not persist product to backend, kept locally', err);
    });
  };

  const updateProduct = (id, updatedProduct) => {
    setProducts(prev => prev.map(product => product.id === id ? { ...product, ...updatedProduct } : product));
    if (!API_BASE) return;
    fetch(API_BASE + '/vendoritems/' + encodeURIComponent(id), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedProduct)
    }).then(res => {
      if (!res.ok) console.warn('Failed to update product on backend');
    }).catch(err => console.warn('Vendor item update failed', err));
  };

  const deleteProduct = (id) => {
    setProducts(prev => prev.filter(product => product.id !== id));
    if (!API_BASE) return;
    fetch(API_BASE + '/vendoritems/' + encodeURIComponent(id), { method: 'DELETE' })
      .then(res => { if (!res.ok) console.warn('Failed to delete product on backend'); })
      .catch(err => console.warn('Vendor item delete failed', err));
  };

  const getProductById = (id) => {
    return products.find(product => product.id === id);
  };

  const value = {
    products,
    addProduct,
    updateProduct,
    deleteProduct,
    getProductById
    , claimDefaultProducts
  };

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
};