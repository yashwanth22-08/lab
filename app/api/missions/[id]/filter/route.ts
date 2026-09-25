import { NextRequest, NextResponse } from "next/server";
import { getMissionPcapBuffer, parsePcap, evaluateFilter, MISSION_PCAP_MAP } from "@/lib/pcap/parser";

export const dynamic = "force-dynamic";

export async function POST(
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

    const body = await request.json().catch(() => ({}));
    const filterStr = String(body.filter || "").trim();

    const buf = getMissionPcapBuffer(missionId);
    const { summaries, details } = parsePcap(buf);

    if (!filterStr) {
      return NextResponse.json({
        filter: "",
        total_packets: summaries.length,
        matched_count: summaries.length,
        matched_packet_numbers: summaries.map((p) => p.number),
        packets: summaries,
      });
    }

    const evalResult = evaluateFilter(filterStr, details);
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
      filter: filterStr,
      total_packets: summaries.length,
      matched_count: matchedSummaries.length,
      matched_packet_numbers: matchedSummaries.map((p) => p.number),
      packets: matchedSummaries,
    });
  } catch (err: any) {
    console.error("Filter API error:", err);
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: err.message || "Failed to evaluate filter." },
      { status: 500 }
    );
  }
}
