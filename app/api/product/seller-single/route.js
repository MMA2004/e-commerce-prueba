import { getAuth } from "@clerk/nextjs/server";
import authSeller from "@/lib/authSeller";
import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import Product from "@/models/Product";

export const runtime = "nodejs";

export async function GET(request) {
    try {


        const isSeller = await authSeller(request);
        if (!isSeller) {
            return NextResponse.json({ success: false, message: "Not authorized" }, { status: 401 });
        }

        const { searchParams } = new URL(request.url);
        const productId = searchParams.get("productId");

        if (!productId) {
            return NextResponse.json({ success: false, message: "productId is required" }, { status: 400 });
        }

        await connectDB();

        const product = await Product.findById(productId);
        if (!product) {
            return NextResponse.json({ success: false, message: "Product not found" }, { status: 404 });
        }

        /* ✅ Asegura que ese producto sea del seller actual
        if (String(product.userId) !== String(userId)) {
            return NextResponse.json({ success: false, message: "Not authorized" }, { status: 403 });
        }*/

        return NextResponse.json({ success: true, product }, { status: 200 });
    } catch (error) {
        console.error("seller-single error:", error);
        return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    }
}
