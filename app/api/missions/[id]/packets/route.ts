import { NextRequest, NextResponse } from "next/server";
import { getMissionPcapBuffer, parsePcap, evaluateFilter, MISSION_PCAP_MAP } from "@/lib/pcap/parser";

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

    const { searchParams } = new URL(request.url);
    const filterQuery = searchParams.get("filter") || "";

    const buf = getMissionPcapBuffer(missionId);
    const { summaries, details } = parsePcap(buf);

    if (!filterQuery.trim()) {
      return NextResponse.json({
        mission_id: missionId,
        total_packets: summaries.length,
        packets: summaries,
      });
    }

    // Apply display filter
    const evalResult = evaluateFilter(filterQuery, details);
    if (!evalResult.isValid) {
      return NextResponse.json(
        {
          error: "FILTER_NOT_SUPPORTED",
          message: evalResult.error,
        },
        { status: 400 }
      );
    }

    const matchedSummaries = evalResult.matched.map((p) => ({
      number: p.number,
      time: p.time,
      timeRelative: p.timeRelative,
      source: p.source,
      destination: p.destination,
      protocol: p.protocol,
      length: p.length,
      info: p.info,
    }));

    return NextResponse.json({
      mission_id: missionId,
      filter: filterQuery,
      total_packets: summaries.length,
      matched_count: matchedSummaries.length,
      packets: matchedSummaries,
    });
  } catch (err: any) {
    console.error("Packets API error:", err);
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: err.message || "Failed to load packets." },
      { status: 500 }
    );
  }
}
