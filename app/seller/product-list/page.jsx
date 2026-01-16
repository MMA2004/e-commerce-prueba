'use client'
import React, { useEffect, useState } from "react";
import { assets } from "@/assets/assets";
import Image from "next/image";
import { useAppContext } from "@/context/AppContext";
import Footer from "@/components/seller/Footer";
import Loading from "@/components/Loading";
import axios from "axios";
import toast from "react-hot-toast";




const ProductList = () => {

  const { router, getToken, user } = useAppContext()

  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
    const [stockDraft, setStockDraft] = useState({});
    const [savingStockId, setSavingStockId] = useState(null);

    const updateStock = async (productId) => {
        try {
            setSavingStockId(productId);
            const token = await getToken();

            const stock = Math.max(0, Number(stockDraft[productId] ?? 0));

            const { data } = await axios.post(
                "/api/product/update-stock",
                { productId, stock },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            if (data.success) {
                toast.success("Stock actualizado");
                setProducts(prev =>
                    prev.map(p => (p._id === productId ? { ...p, stock } : p))
                );
            } else {
                toast.error(data.message);
            }
        } catch (e) {
            toast.error(e.message);
        } finally {
            setSavingStockId(null);
        }
    };

  const fetchSellerProduct = async () => {
    try {

      const token = await getToken();

      if (!token) {
        toast.error("No se pudo obtener el token de autenticación.");
        return;
      }

      const { data } = await axios.get("/api/product/seller-list", { headers: { Authorization: `Bearer ${token}` } });

      if (data.success) {
        setProducts(data.products);
          setStockDraft(
              Object.fromEntries(
                  data.products.map(p => [p._id, p.stock ?? 0])
              )
          );
        setLoading(false);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);

    }
  }

  const toggleFeatured = async (productId) => {
    try {
      const token = await getToken();
      const { data } = await axios.post('/api/product/toggle-featured', { productId }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (data.success) {
        toast.success(data.message);
        // Update local state
        setProducts(prevProducts => prevProducts.map(product =>
          product._id === productId ? { ...product, isFeatured: data.isFeatured } : product
        ));
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  }

  const toggleHeader = async (productId) => {
    try {
      const token = await getToken();
      const { data } = await axios.post('/api/product/toggle-header', { productId }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (data.success) {
        toast.success(data.message);
        // Update local state
        setProducts(prevProducts => prevProducts.map(product =>
          product._id === productId ? { ...product, isHeader: data.isHeader } : product
        ));
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  }

  useEffect(() => {
    if (user) {
      fetchSellerProduct();
    }
  }, [user])

  return (
    <div className="flex-1 min-h-screen flex flex-col justify-between">
      {loading ? <Loading /> : <div className="w-full md:p-10 p-4">
        <h2 className="pb-4 text-lg font-medium">All Product</h2>
        <div className="flex flex-col items-center max-w-6xl w-full overflow-hidden rounded-md bg-white border border-gray-500/20">
          <table className=" table-fixed w-full overflow-hidden">
            <thead className="text-gray-900 text-sm text-left">
              <tr>
                <th className="w-2/3 md:w-2/5 px-4 py-3 font-medium truncate">Product</th>
                <th className="px-4 py-3 font-medium truncate max-sm:hidden">Category</th>
                <th className="px-4 py-3 font-medium truncate">Price</th>
                <th className="px-4 py-3 font-medium truncate">Featured</th>
                <th className="px-4 py-3 font-medium truncate">Header</th>
                  <th className="w-40 px-4 py-3 font-medium truncate max-sm:hidden">Stock</th>
                  <th className="w-40 px-4 py-3 font-medium truncate max-sm:hidden">Action</th>
              </tr>
            </thead>
            <tbody className="text-sm text-gray-500">
              {products.map((product, index) => (
                <tr key={index} className="border-t border-gray-500/20">
                  <td className="md:px-4 pl-2 md:pl-4 py-3 flex items-center space-x-3 truncate">
                    <div className="bg-gray-500/10 rounded p-2">
                      <Image
                        src={product.image[0]}
                        alt="product Image"
                        className="w-16"
                        width={1280}
                        height={720}
                      />
                    </div>
                    <span className="truncate w-full">
                      {product.name}
                    </span>
                  </td>
                  <td className="px-4 py-3 max-sm:hidden">{product.category}</td>
                  <td className="px-4 py-3">${product.offerPrice}</td>
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={product.isFeatured || false}
                      onChange={() => toggleFeatured(product._id)}
                      className="w-4 h-4 text-orange-600 bg-gray-100 border-gray-300 rounded focus:ring-orange-500 cursor-pointer"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={product.isHeader || false}
                      onChange={() => toggleHeader(product._id)}
                      className="w-4 h-4 text-orange-600 bg-gray-100 border-gray-300 rounded focus:ring-orange-500 cursor-pointer"
                    />
                  </td>
                    <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                            <input
                                type="number"
                                min={0}
                                value={stockDraft[product._id] ?? (product.stock ?? 0)}
                                onChange={(e) =>
                                    setStockDraft(prev => ({ ...prev, [product._id]: e.target.value }))
                                }
                                className="w-20 border rounded px-2 py-1 outline-none focus:ring-2 focus:ring-orange-200"
                            />
                            <button
                                type="button"
                                onClick={() => updateStock(product._id)}
                                disabled={savingStockId === product._id}
                                className="px-2 py-1 rounded bg-gray-900 text-white disabled:opacity-60"
                            >
                                {savingStockId === product._id ? "..." : "Save"}
                            </button>
                        </div>
                    </td>
                    <td className="px-4 py-3 max-sm:hidden whitespace-nowrap">
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => router.push(`/product/${product._id}`)}
                                className="flex items-center gap-1 px-2 md:px-3 py-2 bg-orange-600 text-white rounded-md"
                            >
                                <span className="hidden md:block">Visit</span>
                                <Image className="h-3.5 w-3.5" src={assets.redirect_icon} alt="redirect_icon" />
                            </button>

                            <button
                                onClick={() => router.push(`/seller/product/edit/${product._id}`)} // ajusta ruta
                                className="flex items-center gap-1 px-2 md:px-3 py-2 bg-gray-900 text-white rounded-md"
                            >
                                <span className="hidden md:block">Edit</span>
                            </button>
                        </div>
                    </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>}
      <Footer />
    </div>
  );
};

export default ProductList;