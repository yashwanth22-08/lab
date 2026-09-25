import { NextRequest, NextResponse } from "next/server";
import { getMissionPcapBuffer, parsePcap, MISSION_PCAP_MAP } from "@/lib/pcap/parser";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const missionId = Number(params.id);
    if (!missionId || !MISSION_PCAP_MAP[missionId]) {
      return NextResponse.json(
        { error: "NOT_FOUND", message: `Invalid mission ID ${params.id}.` },
        { status: 404 }
      );
    }

    const buf = getMissionPcapBuffer(missionId);
    const { metadata, summaries } = parsePcap(buf);

    return NextResponse.json({
      mission_id: missionId,
      filename: MISSION_PCAP_MAP[missionId].filename,
      packet_count: summaries.length,
      file_size_bytes: buf.length,
      protocols: metadata.protocols,
    });
  } catch (err: any) {
    console.error("Capture API error:", err);
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: err.message || "Failed to load capture metadata." },
      { status: 500 }
    );
  }
}
