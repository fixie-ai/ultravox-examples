import { NextResponse } from "next/server";
import { getFormFields } from "@/lib/form-fields";

export async function GET() {
  try {
    return NextResponse.json(getFormFields());
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to parse form" },
      { status: 500 }
    );
  }
}
