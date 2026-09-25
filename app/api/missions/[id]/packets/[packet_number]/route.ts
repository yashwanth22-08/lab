import { NextRequest, NextResponse } from "next/server";
import { getMissionPcapBuffer, parsePcap, MISSION_PCAP_MAP } from "@/lib/pcap/parser";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string; packet_number: string } }
) {
  try {
    const missionId = Number(params.id);
    const packetNumber = Number(params.packet_number);

    if (!missionId || !MISSION_PCAP_MAP[missionId]) {
      return NextResponse.json(
        { error: "NOT_FOUND", message: `Invalid mission ID ${params.id}.` },
        { status: 404 }
      );
    }

    if (!packetNumber || packetNumber < 1) {
      return NextResponse.json(
        { error: "BAD_REQUEST", message: `Invalid packet number ${params.packet_number}.` },
        { status: 400 }
      );
    }

    const buf = getMissionPcapBuffer(missionId);
    const { details } = parsePcap(buf);

    const packet = details.find((p) => p.number === packetNumber);
    if (!packet) {
      return NextResponse.json(
        { error: "NOT_FOUND", message: `Packet #${packetNumber} not found in capture.` },
        { status: 404 }
      );
    }

    return NextResponse.json({
      mission_id: missionId,
      packet,
    });
  } catch (err: any) {
    console.error("Packet Detail API error:", err);
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: err.message || "Failed to load packet details." },
      { status: 500 }
    );
  }
}
