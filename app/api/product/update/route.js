import { getAuth } from "@clerk/nextjs/server";
import authSeller from "@/lib/authSeller";
import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import Product from "@/models/Product";
import { bucket } from "@/firebase/firebaseAdmin";
import { v4 as uuid } from "uuid";

export const runtime = "nodejs";

// (Opcional) helper para poder borrar del bucket si quitas imágenes
function getObjectPathFromFirebaseUrl(url) {
    // formato: https://firebasestorage.googleapis.com/v0/b/<bucket>/o/<ENCODED_PATH>?alt=media&token=...
    const marker = "/o/";
    const i = url.indexOf(marker);
    if (i === -1) return null;

    const after = url.substring(i + marker.length);
    const end = after.indexOf("?");
    const encodedPath = end === -1 ? after : after.substring(0, end);

    try {
        return decodeURIComponent(encodedPath);
    } catch {
        return null;
    }
}

export async function PUT(request) {
    try {


        const isSeller = await authSeller(request);
        if (!isSeller) {
            return NextResponse.json({ success: false, message: "Not authorized" }, { status: 401 });
        }

        const formData = await request.formData();

        const productId = formData.get("productId");
        const name = formData.get("name");
        const description = formData.get("description");
        const category = formData.get("category");
        const price = Number(formData.get("price"));
        const offerPrice = Number(formData.get("offerPrice"));

        // JSON string con urls
        const keepImagesRaw = formData.get("keepImages") || "[]";
        const removeImagesRaw = formData.get("removeImages") || "[]";

        let keepImages = [];
        let removeImages = [];
        try {
            keepImages = JSON.parse(keepImagesRaw);
            removeImages = JSON.parse(removeImagesRaw);
        } catch {
            return NextResponse.json(
                { success: false, message: "Invalid keepImages/removeImages JSON" },
                { status: 400 }
            );
        }

        const newFiles = formData.getAll("images"); // Files nuevos (si el user sube)

        if (!productId) {
            return NextResponse.json({ success: false, message: "productId is required" }, { status: 400 });
        }

        await connectDB();

        const product = await Product.findById(productId);
        if (!product) {
            return NextResponse.json({ success: false, message: "Product not found" }, { status: 404 });
        }
        /*
        if (String(product.userId) !== String(userId)) {
            return NextResponse.json({ success: false, message: "Not authorized" }, { status: 403 });
        }


         */

        // ✅ Subir nuevas imágenes (si llegaron)
        const uploadedUrls = await Promise.all(
            (newFiles || [])
                .filter((f) => f && typeof f.arrayBuffer === "function" && f.size > 0)
                .map(async (file) => {
                    const arrayBuffer = await file.arrayBuffer();
                    const buffer = Buffer.from(arrayBuffer);

                    const objectPath = `productos/${Date.now()}-${file.name}`;
                    const fileRef = bucket.file(objectPath);
                    const downloadToken = uuid();

                    await fileRef.save(buffer, {
                        contentType: file.type || "application/octet-stream",
                        metadata: {
                            metadata: {
                                firebaseStorageDownloadTokens: downloadToken,
                            },
                            cacheControl: "public, max-age=31536000",
                        },
                    });

                    const bucketName = process.env.FIREBASE_STORAGE_BUCKET;
                    const encodedPath = encodeURIComponent(objectPath);
                    return `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encodedPath}?alt=media&token=${downloadToken}`;
                })
        );

        // ✅ (Opcional) borrar del bucket las imágenes que quitaron
        // Si no quieres borrar del bucket (solo quitarlas de Mongo), comenta este bloque.
        await Promise.all(
            (removeImages || []).map(async (url) => {
                const path = getObjectPathFromFirebaseUrl(url);
                if (!path) return;
                try {
                    await bucket.file(path).delete({ ignoreNotFound: true });
                } catch (e) {
                    // no tumbar la actualización por un delete
                    console.warn("Delete image failed:", e?.message);
                }
            })
        );

        // ✅ Actualiza campos
        if (typeof name === "string") product.name = name;
        if (typeof description === "string") product.description = description;
        if (typeof category === "string") product.category = category;
        if (!Number.isNaN(price)) product.price = price;
        if (!Number.isNaN(offerPrice)) product.offerPrice = offerPrice;

        // ✅ Recalcular imágenes finales
        // keepImages = urls que quedan (de las viejas)
        // uploadedUrls = urls nuevas
        product.image = [...(keepImages || []), ...(uploadedUrls || [])];

        await product.save();

        return NextResponse.json(
            { success: true, message: "Updated successfully", product },
            { status: 200 }
        );
    } catch (error) {
        console.error("update error:", error);
        return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    }
}
