'use client'
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { useAuth, useUser } from "@clerk/nextjs";
import axios from "axios";
import toast from "react-hot-toast";

export const AppContext = createContext();

export const useAppContext = () => {
    return useContext(AppContext)
}

export const AppContextProvider = (props) => {

    const currency = process.env.NEXT_PUBLIC_CURRENCY
    const router = useRouter()

    const { user } = useUser()
    const { getToken } = useAuth()

    const [products, setProducts] = useState([])
    const [userData, setUserData] = useState(false)
    const [isSeller, setIsSeller] = useState(false)
    const [cartItems, setCartItems] = useState({})
    const [favorites, setFavorites] = useState([])

    const fetchProductData = async () => {
        try {

            const { data } = await axios.get('/api/product/list');

            if (data.success) {
                setProducts(data.products)
            } else {
                toast.error(data.message);
            }

        } catch (error) {
            toast.error(error.message);
        }
    }

    const fetchUserData = async () => {
        try {
            if (user.publicMetadata.role === "seller") {
                setIsSeller(true)
            }

            const token = await getToken()

            const { data } = await axios.get('/api/user/data', { headers: { Authorization: `Bearer ${token}` } })

            if (data.success) {
                setUserData(data.user)
                setCartItems(data.user.cartItems)
                setFavorites(data.user.favorites)
            } else {
                toast.error(data.message)
            }

        } catch (error) {
            toast.error(error.message)
        }
    }

    const getStockById = (productId) => {
        const p = products.find((x) => x._id === productId);
        return Number(p?.stock ?? 0);
    };

    const addToCart = async (itemId) => {
        const stock = getStockById(itemId);

        if (stock <= 0) {
            toast.error("Este producto está agotado");
            return;
        }

        let cartData = structuredClone(cartItems);
        const currentQty = cartData[itemId] ?? 0;

        if (currentQty + 1 > stock) {
            toast.error(`Solo quedan ${stock} unidades disponibles`);
            return;
        }

        cartData[itemId] = currentQty + 1;
        setCartItems(cartData);

        if (user) {
            try {
                const token = await getToken();
                await axios.post("/api/cart/update", { cartData }, { headers: { Authorization: `Bearer ${token}` } });
                toast.success("Item added to cart");
            } catch (e) {
                toast.error(e.message);
            }
        }
    };

    const updateCartQuantity = async (itemId, quantity) => {
        const stock = getStockById(itemId);
        const qty = Number(quantity);

        let cartData = structuredClone(cartItems);

        if (qty <= 0) {
            delete cartData[itemId];
        } else {
            if (stock <= 0) {
                toast.error("Este producto está agotado");
                return;
            }
            if (qty > stock) {
                toast.error(`Máximo disponible: ${stock}`);
                cartData[itemId] = stock; // opcional: lo ajusta automático
            } else {
                cartData[itemId] = qty;
            }
        }

        setCartItems(cartData);

        if (user) {
            try {
                const token = await getToken();
                await axios.post("/api/cart/update", { cartData }, { headers: { Authorization: `Bearer ${token}` } });
                toast.success("Cart updated");
            } catch (e) {
                toast.error(e.message);
            }
        }
    };

    const toggleFavorite = async (productId) => {
        try {
            const token = await getToken();
            const { data } = await axios.post('/api/favorites/toggle', { productId }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (data.success) {
                setFavorites(data.favorites);
                toast.success(favorites.includes(productId) ? "Removed from favorites" : "Added to favorites");
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            toast.error(error.message);
        }
    }

    const getCartCount = () => {
        let totalCount = 0;
        for (const items in cartItems) {
            if (cartItems[items] > 0) {
                totalCount += cartItems[items];
            }
        }
        return totalCount;
    }

    const getCartAmount = () => {
        let totalAmount = 0;
        for (const items in cartItems) {
            let itemInfo = products.find((product) => product._id === items);
            if (cartItems[items] > 0) {
                totalAmount += itemInfo.offerPrice * cartItems[items];
            }
        }
        return Math.floor(totalAmount * 100) / 100;
    }

    useEffect(() => {
        fetchProductData()
    }, [])

    useEffect(() => {
        if (user) {
            fetchUserData()
        }
    }, [user])

    const value = {
        user, getToken,
        currency, router,
        isSeller, setIsSeller,
        userData, fetchUserData,
        products, fetchProductData,
        cartItems, setCartItems,
        addToCart, updateCartQuantity,
        getCartCount, getCartAmount,
        favorites, toggleFavorite
    }

    return (
        <AppContext.Provider value={value}>
            {props.children}
        </AppContext.Provider>
    )
}