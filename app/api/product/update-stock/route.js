import { getAuth } from "@clerk/nextjs/server";
import authSeller from "@/lib/authSeller";
import { NextResponse } from "next/server";
import connectDB from "@/config/db";
import Product from "@/models/Product";

export const runtime = "nodejs";

export async function POST(request) {
    try {


        const isSeller = await authSeller(request);
        if (!isSeller) {
            return NextResponse.json({ success: false, message: "Not authorized" }, { status: 401 });
        }

        const { productId, stock } = await request.json();

        if (!productId) {
            return NextResponse.json({ success: false, message: "productId is required" }, { status: 400 });
        }

        const parsedStock = Math.max(0, Number(stock ?? 0));
        if (Number.isNaN(parsedStock)) {
            return NextResponse.json({ success: false, message: "Invalid stock" }, { status: 400 });
        }

        await connectDB();

        const product = await Product.findById(productId);
        if (!product) {
            return NextResponse.json({ success: false, message: "Product not found" }, { status: 404 });
        }

        product.stock = parsedStock;
        await product.save();

        return NextResponse.json({ success: true, message: "Stock updated", stock: parsedStock });
    } catch (error) {
        console.error("update-stock error:", error);
        return NextResponse.json({ success: false, message: error.message }, { status: 500 });
    }
}
