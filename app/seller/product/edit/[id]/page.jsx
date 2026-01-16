"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import axios from "axios";
import toast from "react-hot-toast";

import Loading from "@/components/Loading";
import Footer from "@/components/seller/Footer";
import { useAppContext } from "@/context/AppContext";

export default function EditProductPage() {
    const { id } = useParams();
    const productId = useMemo(() => (Array.isArray(id) ? id[0] : id), [id]);

    const { router, getToken, user } = useAppContext();

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // campos
    const [name, setName] = useState("");
    const [category, setCategory] = useState("");
    const [price, setPrice] = useState("");
    const [offerPrice, setOfferPrice] = useState("");
    const [description, setDescription] = useState("");

    // imágenes viejas que quedan
    const [keepImages, setKeepImages] = useState([]);
    // imágenes viejas quitadas
    const [removeImages, setRemoveImages] = useState([]);
    // nuevas imágenes (File[])
    const [newImages, setNewImages] = useState([]);

    const fetchProduct = async () => {
        try {
            setLoading(true);
            const token = await getToken();
            if (!token) {
                toast.error("No se pudo obtener el token.");
                return;
            }

            const { data } = await axios.get(
                `/api/product/seller-single?productId=${productId}`,
                { headers: { Authorization: `Bearer ${token}` } }
            );

            if (!data?.success) {
                toast.error(data?.message || "No se pudo cargar el producto.");
                return;
            }

            const p = data.product;

            setName(p?.name || "");
            setCategory(p?.category || "");
            setPrice(p?.price?.toString?.() ?? "");
            setOfferPrice(p?.offerPrice?.toString?.() ?? "");
            setDescription(p?.description || "");

            const imgs = Array.isArray(p?.image) ? p.image : [];
            setKeepImages(imgs);
            setRemoveImages([]);
            setNewImages([]);
        } catch (e) {
            toast.error(e?.message || "Error cargando el producto.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (user && productId) fetchProduct();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user, productId]);

    const onPickNewImages = (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;
        setNewImages((prev) => [...prev, ...files]);
        e.target.value = "";
    };

    const removeOldImage = (url) => {
        setKeepImages((prev) => prev.filter((x) => x !== url));
        setRemoveImages((prev) => (prev.includes(url) ? prev : [...prev, url]));
    };

    const removeNewImage = (idx) => {
        setNewImages((prev) => prev.filter((_, i) => i !== idx));
    };

    const handleSave = async (e) => {
        e.preventDefault();

        if (!name.trim()) return toast.error("Nombre obligatorio");
        if (!category.trim()) return toast.error("Categoría obligatoria");
        if (price === "" || Number.isNaN(Number(price))) return toast.error("Precio inválido");
        if (offerPrice === "" || Number.isNaN(Number(offerPrice))) return toast.error("OfferPrice inválido");

        try {
            setSaving(true);
            const token = await getToken();
            if (!token) {
                toast.error("No se pudo obtener el token.");
                return;
            }

            const fd = new FormData();
            fd.append("productId", productId);
            fd.append("name", name);
            fd.append("description", description);
            fd.append("category", category);
            fd.append("price", String(price));
            fd.append("offerPrice", String(offerPrice));

            fd.append("keepImages", JSON.stringify(keepImages));
            fd.append("removeImages", JSON.stringify(removeImages));

            newImages.forEach((file) => fd.append("images", file));

            const { data } = await axios.put("/api/product/update", fd, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "multipart/form-data",
                },
            });

            if (data?.success) {
                toast.success(data?.message || "Producto actualizado");
                // refresca con lo que devuelve el backend
                if (data?.product) {
                    const p = data.product;
                    setKeepImages(Array.isArray(p?.image) ? p.image : keepImages);
                    setRemoveImages([]);
                    setNewImages([]);
                } else {
                    await fetchProduct();
                }
            } else {
                toast.error(data?.message || "No se pudo actualizar");
            }
        } catch (e2) {
            toast.error(e2?.message || "Error guardando cambios");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex-1 min-h-screen flex flex-col justify-between">
                <Loading />
                <Footer />
            </div>
        );
    }

    return (
        <div className="flex-1 min-h-screen flex flex-col justify-between">
            <div className="w-full md:p-10 p-4">
                <div className="flex items-center justify-between gap-3 mb-6">
                    <h2 className="text-lg font-medium">Edit Product</h2>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => router.back()}
                            className="px-3 py-2 rounded-md border border-gray-300 hover:bg-gray-50"
                        >
                            Volver
                        </button>
                        <button
                            type="button"
                            onClick={() => router.push(`/product/${productId}`)}
                            className="px-3 py-2 rounded-md bg-orange-600 text-white hover:opacity-95"
                        >
                            Ver producto
                        </button>
                    </div>
                </div>

                <form
                    onSubmit={handleSave}
                    className="max-w-4xl w-full bg-white border border-gray-500/20 rounded-md p-4 md:p-6 space-y-5"
                >
                    <div className="grid md:grid-cols-2 gap-4">
                        <div>
                            <label className="text-sm text-gray-700">Nombre</label>
                            <input
                                className="mt-1 w-full border rounded-md px-3 py-2 outline-none focus:ring-2 focus:ring-orange-200"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </div>

                        <div>
                            <label className="text-sm text-gray-700">Categoría</label>
                            <input
                                className="mt-1 w-full border rounded-md px-3 py-2 outline-none focus:ring-2 focus:ring-orange-200"
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                            />
                        </div>

                        <div>
                            <label className="text-sm text-gray-700">Precio</label>
                            <input
                                type="number"
                                className="mt-1 w-full border rounded-md px-3 py-2 outline-none focus:ring-2 focus:ring-orange-200"
                                value={price}
                                onChange={(e) => setPrice(e.target.value)}
                            />
                        </div>

                        <div>
                            <label className="text-sm text-gray-700">Offer Price</label>
                            <input
                                type="number"
                                className="mt-1 w-full border rounded-md px-3 py-2 outline-none focus:ring-2 focus:ring-orange-200"
                                value={offerPrice}
                                onChange={(e) => setOfferPrice(e.target.value)}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="text-sm text-gray-700">Descripción</label>
                        <textarea
                            rows={5}
                            className="mt-1 w-full border rounded-md px-3 py-2 outline-none focus:ring-2 focus:ring-orange-200"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                        />
                    </div>

                    {/* IMÁGENES */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-medium text-gray-800">Imágenes</p>

                            <label className="text-sm px-3 py-2 rounded-md bg-gray-900 text-white cursor-pointer hover:opacity-95">
                                Agregar nuevas
                                <input
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    className="hidden"
                                    onChange={onPickNewImages}
                                />
                            </label>
                        </div>

                        {/* Viejas */}
                        {keepImages.length > 0 && (
                            <div>
                                <p className="text-xs text-gray-500 mb-2">Actuales</p>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                    {keepImages.map((url) => (
                                        <div key={url} className="relative border rounded-md overflow-hidden">
                                            <Image
                                                src={url}
                                                alt="product"
                                                width={600}
                                                height={600}
                                                className="w-full h-32 object-cover"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => removeOldImage(url)}
                                                className="absolute top-2 right-2 text-xs px-2 py-1 rounded bg-white/90 border hover:bg-white"
                                            >
                                                Quitar
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Nuevas */}
                        {newImages.length > 0 && (
                            <div>
                                <p className="text-xs text-gray-500 mb-2">Nuevas (por subir)</p>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                    {newImages.map((file, idx) => {
                                        const preview = URL.createObjectURL(file);
                                        return (
                                            <div key={`${file.name}-${idx}`} className="relative border rounded-md overflow-hidden">
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img
                                                    src={preview}
                                                    alt="new"
                                                    className="w-full h-32 object-cover"
                                                    onLoad={() => URL.revokeObjectURL(preview)}
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => removeNewImage(idx)}
                                                    className="absolute top-2 right-2 text-xs px-2 py-1 rounded bg-white/90 border hover:bg-white"
                                                >
                                                    Quitar
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={fetchProduct}
                            disabled={saving}
                            className="px-4 py-2 rounded-md border border-gray-300 hover:bg-gray-50 disabled:opacity-60"
                        >
                            Revertir
                        </button>

                        <button
                            type="submit"
                            disabled={saving}
                            className="px-4 py-2 rounded-md bg-orange-600 text-white hover:opacity-95 disabled:opacity-60"
                        >
                            {saving ? "Guardando..." : "Guardar cambios"}
                        </button>
                    </div>
                </form>
            </div>

            <Footer />
        </div>
    );
}
