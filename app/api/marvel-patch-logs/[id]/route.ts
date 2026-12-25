import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isValidUuid } from "@/lib/comment-auth";

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

const PUBLIC_PATCH_COLUMNS =
  "id, app_id, app_name, app_gid, title, url, content, translated_ko, published_at, synced_at, view_count";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await Promise.resolve(params);

  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "유효하지 않은 패치 ID입니다." },
      { status: 400 }
    );
  }

  try {
    const { data, error } = await supabase
      .from("steam_patch_logs")
      .select(PUBLIC_PATCH_COLUMNS)
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      return NextResponse.json(
        { error: "패치 정보를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=1800",
      },
    });
  } catch (error) {
    console.error("Error fetching patch detail:", error);
    return NextResponse.json(
      { error: "패치 정보를 불러오는데 실패했습니다." },
      { status: 500 }
    );
  }
}
