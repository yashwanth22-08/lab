from fastapi import APIRouter, HTTPException, Query
from typing import Optional, Dict, Any, List
from ..models.packet import PacketSummary, PacketDetail, CaptureMetadata, FilterRequest, FilterResponse
from ..services.packet_analyzer import get_mission_pcap_path, parse_pcap_file

router = APIRouter(prefix="/api/missions", tags=["Packet Analysis"])

@router.get("/{mission_id}/capture", response_model=CaptureMetadata)
async def get_mission_capture(mission_id: int):
    try:
        pcap_path = get_mission_pcap_path(mission_id)
        _, _, metadata = parse_pcap_file(pcap_path)
        metadata["mission_id"] = mission_id
        return metadata
    except ValueError:
        raise HTTPException(status_code=404, detail=f"Mission {mission_id} capture not found.")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/{mission_id}/packets")
async def get_mission_packets(mission_id: int, filter: Optional[str] = Query(None)):
    try:
        pcap_path = get_mission_pcap_path(mission_id)
        summaries, details, _ = parse_pcap_file(pcap_path)

        if not filter:
            return {"mission_id": mission_id, "total_packets": len(summaries), "packets": summaries}

        f = filter.strip().lower()
        matched = []
        for s in summaries:
            if f in ("icmp", "dns", "tcp", "udp") and s["protocol"].lower() == f:
                matched.append(s)
            elif f.startswith("ip.src") and s["source"].lower() in f:
                matched.append(s)
            elif f.startswith("ip.dst") and s["destination"].lower() in f:
                matched.append(s)

        return {
            "mission_id": mission_id,
            "filter": filter,
            "total_packets": len(summaries),
            "matched_count": len(matched),
            "packets": matched
        }
    except ValueError:
        raise HTTPException(status_code=404, detail=f"Mission {mission_id} not found.")

@router.get("/{mission_id}/packets/{packet_number}", response_model=Dict[str, Any])
async def get_packet_detail(mission_id: int, packet_number: int):
    try:
        pcap_path = get_mission_pcap_path(mission_id)
        _, details, _ = parse_pcap_file(pcap_path)

        for p in details:
            if p["number"] == packet_number:
                return {"mission_id": mission_id, "packet": p}

        raise HTTPException(status_code=404, detail=f"Packet #{packet_number} not found.")
    except ValueError:
        raise HTTPException(status_code=404, detail=f"Mission {mission_id} not found.")

@router.post("/{mission_id}/filter", response_model=FilterResponse)
async def post_mission_filter(mission_id: int, req: FilterRequest):
    try:
        pcap_path = get_mission_pcap_path(mission_id)
        summaries, details, _ = parse_pcap_file(pcap_path)

        f = (req.filter or "").strip().lower()
        if not f:
            return FilterResponse(
                filter="",
                total_packets=len(summaries),
                matched_count=len(summaries),
                matched_packet_numbers=[s["number"] for s in summaries],
                packets=summaries
            )

        supported = ["icmp", "dns", "tcp", "udp", "ip.addr", "ip.src", "ip.dst", "tcp.flags.syn", "tcp.flags.ack"]
        if not any(token in f for token in supported):
            raise HTTPException(status_code=400, detail="FILTER NOT SUPPORTED\n\nThis training analyzer currently supports:\nicmp\ndns\ntcp\nudp\nip.addr\nip.src\nip.dst\ntcp.flags.syn\ntcp.flags.ack\ntcp.port\nudp.port")

        matched = []
        for s in summaries:
            if f in ("icmp", "dns", "tcp", "udp") and s["protocol"].lower() == f:
                matched.append(s)
            elif f.startswith("ip.src") and s["source"].lower() in f:
                matched.append(s)
            elif f.startswith("ip.dst") and s["destination"].lower() in f:
                matched.append(s)

        return FilterResponse(
            filter=req.filter or "",
            total_packets=len(summaries),
            matched_count=len(matched),
            matched_packet_numbers=[m["number"] for m in matched],
            packets=matched
        )
    except ValueError:
        raise HTTPException(status_code=404, detail=f"Mission {mission_id} not found.")
