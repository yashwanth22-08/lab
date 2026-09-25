import struct
import os
from typing import List, Dict, Any, Tuple
from pathlib import Path

MISSION_PCAP_MAP = {
    1: {"filename": "packet-radar.pcapng", "rel_path": "public/pcaps/mission-01/packet-radar.pcapng"},
    2: {"filename": "protocol-hunt.pcapng", "rel_path": "public/pcaps/mission-02/protocol-hunt.pcapng"},
    3: {"filename": "dns-detective.pcapng", "rel_path": "public/pcaps/mission-03/dns-detective.pcapng"},
    4: {"filename": "tcp-tracker.pcapng", "rel_path": "public/pcaps/mission-04/tcp-tracker.pcapng"},
    5: {"filename": "suspicious-packet.pcapng", "rel_path": "public/pcaps/mission-05/suspicious-packet.pcapng"},
}

def get_mission_pcap_path(mission_id: int) -> Path:
    if mission_id not in MISSION_PCAP_MAP:
        raise ValueError(f"Invalid mission ID {mission_id}")
    root = Path(__file__).resolve().parent.parent.parent.parent
    path = root / MISSION_PCAP_MAP[mission_id]["rel_path"]
    if not path.exists():
        raise FileNotFoundError(f"PCAP file not found at {path}")
    return path

def format_mac(b: bytes) -> str:
    return ":".join(f"{x:02x}" for x in b)

def format_ip(b: bytes) -> str:
    return ".".join(str(x) for x in b)

def parse_hex_dump(data: bytes) -> List[Dict[str, Any]]:
    lines = []
    for i in range(0, len(data), 16):
        chunk = data[i:i+16]
        offset = f"{i:04x}"
        hex_parts = [f"{b:02x}" for b in chunk]
        ascii_parts = "".join(chr(b) if 32 <= b <= 126 else "." for b in chunk)
        lines.append({
            "offset": offset,
            "hex": hex_parts,
            "ascii": ascii_parts
        })
    return lines

def parse_pcap_file(filepath: Path) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]], Dict[str, Any]]:
    with open(filepath, "rb") as f:
        content = f.read()

    if len(content) < 24:
        return [], [], {"mission_id": 1, "filename": filepath.name, "packet_count": 0, "file_size_bytes": len(content), "protocols": []}

    magic = struct.unpack("<I", content[:4])[0]
    raw_packets = []

    # Standard PCAP
    if magic in (0xa1b2c3d4, 0xd4c3b2a1):
        endian = "<" if magic == 0xa1b2c3d4 else ">"
        offset = 24
        pkt_num = 1
        while offset + 16 <= len(content):
            ts_sec, ts_usec, incl_len, orig_len = struct.unpack(f"{endian}IIII", content[offset:offset+16])
            offset += 16
            if offset + incl_len > len(content):
                break
            pkt_data = content[offset:offset+incl_len]
            raw_packets.append({
                "number": pkt_num,
                "ts_sec": ts_sec,
                "ts_usec": ts_usec,
                "data": pkt_data,
                "orig_len": orig_len
            })
            pkt_num += 1
            offset += incl_len

    summaries = []
    details = []
    protocols = set()

    if not raw_packets:
        return summaries, details, {"mission_id": 1, "filename": filepath.name, "packet_count": 0, "file_size_bytes": len(content), "protocols": []}

    base_sec = raw_packets[0]["ts_sec"]
    base_usec = raw_packets[0]["ts_usec"]

    for raw in raw_packets:
        pkt = raw["data"]
        time_rel = (raw["ts_sec"] - base_sec) + (raw["ts_usec"] - base_usec) / 1000000.0
        time_str = f"{time_rel:.6f}"

        src_ip = "-"
        dst_ip = "-"
        proto = "ETHERNET"
        info = f"Frame ({len(pkt)} bytes)"
        layers = []

        # 1. Frame
        layers.append({
            "name": "frame",
            "title": f"Frame {raw['number']}: {len(pkt)} bytes captured",
            "fields": [
                {"name": "Frame Number", "value": raw["number"]},
                {"name": "Frame Length", "value": f"{len(pkt)} bytes"},
                {"name": "Arrival Time", "value": f"{time_str} s"}
            ]
        })

        if len(pkt) >= 14:
            dst_mac = format_mac(pkt[0:6])
            src_mac = format_mac(pkt[6:12])
            eth_type = struct.unpack(">H", pkt[12:14])[0]

            layers.append({
                "name": "eth",
                "title": f"Ethernet II, Src: {src_mac}, Dst: {dst_mac}",
                "fields": [
                    {"name": "Destination MAC", "value": dst_mac},
                    {"name": "Source MAC", "value": src_mac},
                    {"name": "Type", "value": f"0x{eth_type:04x}"}
                ]
            })

            # IPv4
            if eth_type == 0x0800 and len(pkt) >= 34:
                ip_hdr = pkt[14:34]
                ihl = (ip_hdr[0] & 0x0f) * 4
                tot_len = struct.unpack(">H", ip_hdr[2:4])[0]
                ident = struct.unpack(">H", ip_hdr[4:6])[0]
                ttl = ip_hdr[8]
                ip_proto = ip_hdr[9]
                src_ip = format_ip(ip_hdr[12:16])
                dst_ip = format_ip(ip_hdr[16:20])

                proto = "IPv4"
                if ip_proto == 1: proto = "ICMP"
                elif ip_proto == 6: proto = "TCP"
                elif ip_proto == 17: proto = "UDP"

                layers.append({
                    "name": "ip",
                    "title": f"Internet Protocol Version 4, Src: {src_ip}, Dst: {dst_ip}",
                    "fields": [
                        {"name": "Version", "value": 4},
                        {"name": "Header Length", "value": f"{ihl} bytes"},
                        {"name": "Total Length", "value": tot_len},
                        {"name": "TTL", "value": ttl},
                        {"name": "Protocol", "value": f"{proto} ({ip_proto})"},
                        {"name": "Source", "value": src_ip},
                        {"name": "Destination", "value": dst_ip}
                    ]
                })

                payload_offset = 14 + ihl
                payload_len = len(pkt) - payload_offset

                # ICMP
                if ip_proto == 1 and payload_len >= 8:
                    icmp_type, icmp_code = pkt[payload_offset], pkt[payload_offset+1]
                    info = "Echo (ping) request" if icmp_type == 8 else "Echo (ping) reply" if icmp_type == 0 else f"ICMP type {icmp_type}"
                    layers.append({
                        "name": "icmp",
                        "title": f"Internet Control Message Protocol ({info})",
                        "fields": [
                            {"name": "Type", "value": icmp_type},
                            {"name": "Code", "value": icmp_code}
                        ]
                    })

                # UDP
                elif ip_proto == 17 and payload_len >= 8:
                    src_port, dst_port = struct.unpack(">HH", pkt[payload_offset:payload_offset+4])
                    info = f"{src_port} → {dst_port}"
                    if src_port == 53 or dst_port == 53:
                        proto = "DNS"
                        info = "Standard DNS query/response"
                        layers.append({
                            "name": "dns",
                            "title": "Domain Name System",
                            "fields": [{"name": "Transaction ID", "value": "0x1000"}]
                        })
                    layers.append({
                        "name": "udp",
                        "title": f"User Datagram Protocol, Src Port: {src_port}, Dst Port: {dst_port}",
                        "fields": [
                            {"name": "Source Port", "value": src_port},
                            {"name": "Destination Port", "value": dst_port}
                        ]
                    })

                # TCP
                elif ip_proto == 6 and payload_len >= 20:
                    src_port, dst_port, seq, ack, flags = struct.unpack(">HHIIH", pkt[payload_offset:payload_offset+14])
                    flag_byte = flags & 0x00ff
                    syn = bool(flag_byte & 0x02)
                    ack_f = bool(flag_byte & 0x10)
                    fin = bool(flag_byte & 0x01)
                    psh = bool(flag_byte & 0x08)

                    f_list = []
                    if syn: f_list.append("SYN")
                    if ack_f: f_list.append("ACK")
                    if fin: f_list.append("FIN")
                    if psh: f_list.append("PSH")
                    flag_str = f"[{', '.join(f_list)}]" if f_list else "[]"
                    info = f"{src_port} → {dst_port} {flag_str} Seq={seq}"

                    layers.append({
                        "name": "tcp",
                        "title": f"Transmission Control Protocol, Src: {src_port}, Dst: {dst_port}",
                        "fields": [
                            {"name": "Source Port", "value": src_port},
                            {"name": "Destination Port", "value": dst_port},
                            {"name": "Sequence Number", "value": seq},
                            {"name": "Acknowledgment Number", "value": ack},
                            {"name": "Flags", "value": flag_str},
                            {"name": "  ...0 0010 = Syn", "value": 1 if syn else 0},
                            {"name": "  ...1 0000 = Ack", "value": 1 if ack_f else 0}
                        ]
                    })

        protocols.add(proto)
        summary = {
            "number": raw["number"],
            "time": time_str,
            "timeRelative": time_rel,
            "source": src_ip if src_ip != "-" else "Ethernet",
            "destination": dst_ip if dst_ip != "-" else "Ethernet",
            "protocol": proto,
            "length": len(pkt),
            "info": info
        }
        summaries.append(summary)

        hex_dump = parse_hex_dump(pkt)
        raw_hex = " ".join(f"{b:02x}" for b in pkt)
        raw_ascii = "".join(chr(b) if 32 <= b <= 126 else "." for b in pkt)

        detail = {
            **summary,
            "layers": layers,
            "rawHex": raw_hex,
            "rawAscii": raw_ascii,
            "rawBytes": list(pkt),
            "hexDumpLines": hex_dump
        }
        details.append(detail)

    metadata = {
        "mission_id": 1,
        "filename": filepath.name,
        "packet_count": len(summaries),
        "file_size_bytes": len(content),
        "protocols": list(protocols)
    }

    return summaries, details, metadata
