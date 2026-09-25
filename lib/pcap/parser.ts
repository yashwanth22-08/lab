import fs from "fs";
import path from "path";
import {
  PacketSummary,
  PacketDetail,
  PacketLayer,
  LayerField,
  HexDumpLine,
  CaptureMetadata,
} from "@/types/packet";

import { EMBEDDED_PCAP_BASE64 } from "./pcap_data";

// Mapping of missions to their canonical PCAP files (Secured against path traversal)
export const MISSION_PCAP_MAP: { [missionId: number]: { filename: string; relPath: string } } = {
  1: { filename: "packet-radar.pcapng", relPath: "public/pcaps/mission-01/packet-radar.pcapng" },
  2: { filename: "protocol-hunt.pcapng", relPath: "public/pcaps/mission-02/protocol-hunt.pcapng" },
  3: { filename: "dns-detective.pcapng", relPath: "public/pcaps/mission-03/dns-detective.pcapng" },
  4: { filename: "tcp-tracker.pcapng", relPath: "public/pcaps/mission-04/tcp-tracker.pcapng" },
  5: { filename: "suspicious-packet.pcapng", relPath: "public/pcaps/mission-05/suspicious-packet.pcapng" },
};

export function getMissionPcapBuffer(missionId: number): Buffer {
  // First check embedded in-memory captures (100% serverless portable)
  const b64 = EMBEDDED_PCAP_BASE64[missionId];
  if (b64) {
    return Buffer.from(b64, "base64");
  }

  const meta = MISSION_PCAP_MAP[missionId];
  if (!meta) {
    throw new Error(`Invalid mission ID ${missionId}. No capture registered.`);
  }

  const cwd = process.cwd();
  const filePath = path.join(cwd, meta.relPath);

  if (fs.existsSync(filePath)) {
    return fs.readFileSync(filePath);
  }

  throw new Error(`PCAP capture file not found for mission ${missionId}`);
}

function formatMac(buf: Buffer, offset: number): string {
  const parts: string[] = [];
  for (let i = 0; i < 6; i++) {
    parts.push(buf[offset + i].toString(16).padStart(2, "0"));
  }
  return parts.join(":");
}

function formatIp(buf: Buffer, offset: number): string {
  return `${buf[offset]}.${buf[offset + 1]}.${buf[offset + 2]}.${buf[offset + 3]}`;
}

function parseHexDumpLines(buf: Buffer): HexDumpLine[] {
  const lines: HexDumpLine[] = [];
  for (let i = 0; i < buf.length; i += 16) {
    const chunk = buf.subarray(i, Math.min(i + 16, buf.length));
    const offsetStr = i.toString(16).padStart(4, "0");
    const hex: string[] = [];
    let ascii = "";

    for (let j = 0; j < chunk.length; j++) {
      const b = chunk[j];
      hex.push(b.toString(16).padStart(2, "0"));
      ascii += (b >= 32 && b <= 126) ? String.fromCharCode(b) : ".";
    }

    lines.push({
      offset: offsetStr,
      hex,
      ascii,
    });
  }
  return lines;
}

// Parses DNS Domain Name from DNS question offset
function parseDnsDomain(buf: Buffer, offset: number): { domain: string; nextOffset: number } {
  const labels: string[] = [];
  let curr = offset;
  let jumped = false;
  let nextOffset = offset;

  while (curr < buf.length) {
    const len = buf[curr];
    if (len === 0) {
      if (!jumped) nextOffset = curr + 1;
      break;
    }
    // Check for pointer (0xc0)
    if ((len & 0xc0) === 0xc0) {
      if (!jumped) nextOffset = curr + 2;
      curr = ((len & 0x3f) << 8) | buf[curr + 1];
      jumped = true;
      continue;
    }

    curr += 1;
    if (curr + len <= buf.length) {
      labels.push(buf.subarray(curr, curr + len).toString("utf-8"));
      curr += len;
    } else {
      break;
    }
  }

  return { domain: labels.join("."), nextOffset };
}

interface RawPacket {
  number: number;
  tsSec: number;
  tsUsec: number;
  data: Buffer;
  origLen: number;
}

// Extracts raw packet buffers from PCAP or PCAPNG
function extractRawPackets(buf: Buffer): RawPacket[] {
  const packets: RawPacket[] = [];
  if (buf.length < 24) return packets;

  const magic = buf.readUInt32LE(0);

  // Standard PCAP (Little Endian: 0xa1b2c3d4, Big Endian: 0xd4c3b2a1)
  if (magic === 0xa1b2c3d4 || magic === 0xd4c3b2a1) {
    const isLe = magic === 0xa1b2c3d4;
    let offset = 24;
    let pktNum = 1;

    while (offset + 16 <= buf.length) {
      const tsSec = isLe ? buf.readUInt32LE(offset) : buf.readUInt32BE(offset);
      const tsUsec = isLe ? buf.readUInt32LE(offset + 4) : buf.readUInt32BE(offset + 4);
      const inclLen = isLe ? buf.readUInt32LE(offset + 8) : buf.readUInt32BE(offset + 8);
      const origLen = isLe ? buf.readUInt32LE(offset + 12) : buf.readUInt32BE(offset + 12);
      offset += 16;

      if (offset + inclLen > buf.length) break;
      const data = buf.subarray(offset, offset + inclLen);
      packets.push({
        number: pktNum++,
        tsSec,
        tsUsec,
        data,
        origLen,
      });
      offset += inclLen;
    }
    return packets;
  }

  // PCAPNG (Section Header Block: 0x0a0d0d0a)
  if (magic === 0x0a0d0d0a) {
    let offset = 0;
    let pktNum = 1;

    while (offset + 12 <= buf.length) {
      const blockType = buf.readUInt32LE(offset);
      const blockLen = buf.readUInt32LE(offset + 4);
      if (blockLen < 12 || offset + blockLen > buf.length) break;

      // Enhanced Packet Block = 0x00000006
      if (blockType === 0x00000006 && blockLen >= 32) {
        const tsHigh = buf.readUInt32LE(offset + 12);
        const tsLow = buf.readUInt32LE(offset + 16);
        const capturedLen = buf.readUInt32LE(offset + 20);
        const origLen = buf.readUInt32LE(offset + 24);

        if (offset + 28 + capturedLen <= offset + blockLen) {
          const data = buf.subarray(offset + 28, offset + 28 + capturedLen);
          packets.push({
            number: pktNum++,
            tsSec: tsHigh,
            tsUsec: tsLow,
            data,
            origLen,
          });
        }
      }
      offset += blockLen;
    }
  }

  return packets;
}

export function parsePcap(buf: Buffer): { summaries: PacketSummary[]; details: PacketDetail[]; metadata: CaptureMetadata } {
  const rawPackets = extractRawPackets(buf);
  const summaries: PacketSummary[] = [];
  const details: PacketDetail[] = [];
  const protocolsSet = new Set<string>();

  if (rawPackets.length === 0) {
    return {
      summaries: [],
      details: [],
      metadata: { mission_id: 1, filename: "empty.pcap", packet_count: 0, file_size_bytes: buf.length, protocols: [] }
    };
  }

  const baseSec = rawPackets[0].tsSec;
  const baseUsec = rawPackets[0].tsUsec;

  for (const raw of rawPackets) {
    const rawData = raw.data;
    const timeDelta = (raw.tsSec - baseSec) + (raw.tsUsec - baseUsec) / 1000000;
    const timeStr = timeDelta.toFixed(6);

    let srcMac = "00:00:00:00:00:00";
    let dstMac = "00:00:00:00:00:00";
    let etherType = 0;
    let srcIp = "-";
    let dstIp = "-";
    let proto = "ETHERNET";
    let info = `Frame (${rawData.length} bytes)`;

    const layers: PacketLayer[] = [];

    // 1. Frame Layer
    layers.push({
      name: "frame",
      title: `Frame ${raw.number}: ${rawData.length} bytes on wire (${raw.origLen} bytes captured)`,
      fields: [
        { name: "Frame Number", value: raw.number },
        { name: "Frame Length", value: `${rawData.length} bytes (${rawData.length * 8} bits)` },
        { name: "Capture Length", value: `${raw.origLen} bytes` },
        { name: "Arrival Time (relative)", value: `${timeStr} seconds` },
      ],
    });

    // 2. Ethernet II Layer
    if (rawData.length >= 14) {
      dstMac = formatMac(rawData, 0);
      srcMac = formatMac(rawData, 6);
      etherType = rawData.readUInt16BE(12);

      const etherTypeStr = etherType === 0x0800 ? "IPv4 (0x0800)" : etherType === 0x0806 ? "ARP (0x0806)" : `0x${etherType.toString(16)}`;

      layers.push({
        name: "eth",
        title: `Ethernet II, Src: ${srcMac}, Dst: ${dstMac}`,
        fields: [
          { name: "Destination MAC", value: dstMac },
          { name: "Source MAC", value: srcMac },
          { name: "Type", value: etherTypeStr },
        ],
      });

      // 3. IPv4 Layer
      if (etherType === 0x0800 && rawData.length >= 34) {
        const ipOffset = 14;
        const verIhl = rawData[ipOffset];
        const ihl = (verIhl & 0x0f) * 4;
        const totalLen = rawData.readUInt16BE(ipOffset + 2);
        const identification = rawData.readUInt16BE(ipOffset + 4);
        const flagsAndFrag = rawData.readUInt16BE(ipOffset + 6);
        const df = (flagsAndFrag & 0x4000) !== 0;
        const ttl = rawData[ipOffset + 8];
        const ipProto = rawData[ipOffset + 9];
        const ipChecksum = rawData.readUInt16BE(ipOffset + 10);
        srcIp = formatIp(rawData, ipOffset + 12);
        dstIp = formatIp(rawData, ipOffset + 16);

        let protoName = `Protocol ${ipProto}`;
        if (ipProto === 1) protoName = "ICMP";
        else if (ipProto === 6) protoName = "TCP";
        else if (ipProto === 17) protoName = "UDP";

        proto = protoName;

        layers.push({
          name: "ip",
          title: `Internet Protocol Version 4, Src: ${srcIp}, Dst: ${dstIp}`,
          fields: [
            { name: "Version", value: 4 },
            { name: "Header Length", value: `${ihl} bytes` },
            { name: "Total Length", value: totalLen },
            { name: "Identification", value: `0x${identification.toString(16).padStart(4, "0")} (${identification})` },
            { name: "Don't Fragment (DF)", value: df ? "Set" : "Not set" },
            { name: "Time to Live (TTL)", value: ttl },
            { name: "Protocol", value: `${protoName} (${ipProto})` },
            { name: "Header Checksum", value: `0x${ipChecksum.toString(16).padStart(4, "0")}` },
            { name: "Source Address", value: srcIp },
            { name: "Destination Address", value: dstIp },
          ],
        });

        const transportOffset = ipOffset + ihl;
        const transportLen = rawData.length - transportOffset;

        // 4. ICMP Layer
        if (ipProto === 1 && transportLen >= 8) {
          const icmpType = rawData[transportOffset];
          const icmpCode = rawData[transportOffset + 1];
          const icmpChecksum = rawData.readUInt16BE(transportOffset + 2);
          const icmpId = rawData.readUInt16BE(transportOffset + 4);
          const icmpSeq = rawData.readUInt16BE(transportOffset + 6);

          let typeStr = `Type ${icmpType}`;
          if (icmpType === 8) typeStr = "Echo (ping) request";
          else if (icmpType === 0) typeStr = "Echo (ping) reply";
          else if (icmpType === 3) typeStr = "Destination unreachable";

          info = `${typeStr}  id=0x${icmpId.toString(16).padStart(4, "0")}, seq=${icmpSeq}/${icmpSeq}`;

          layers.push({
            name: "icmp",
            title: `Internet Control Message Protocol (${typeStr})`,
            fields: [
              { name: "Type", value: `${icmpType} (${typeStr})` },
              { name: "Code", value: icmpCode },
              { name: "Checksum", value: `0x${icmpChecksum.toString(16).padStart(4, "0")}` },
              { name: "Identifier (BE)", value: `0x${icmpId.toString(16).padStart(4, "0")} (${icmpId})` },
              { name: "Sequence Number (BE)", value: `${icmpSeq} (0x${icmpSeq.toString(16).padStart(4, "0")})` },
            ],
          });
        }

        // 5. UDP Layer
        else if (ipProto === 17 && transportLen >= 8) {
          const srcPort = rawData.readUInt16BE(transportOffset);
          const dstPort = rawData.readUInt16BE(transportOffset + 2);
          const udpLen = rawData.readUInt16BE(transportOffset + 4);
          const udpChecksum = rawData.readUInt16BE(transportOffset + 6);

          info = `${srcPort} → ${dstPort} Len=${udpLen - 8}`;

          layers.push({
            name: "udp",
            title: `User Datagram Protocol, Src Port: ${srcPort}, Dst Port: ${dstPort}`,
            fields: [
              { name: "Source Port", value: srcPort },
              { name: "Destination Port", value: dstPort },
              { name: "Length", value: `${udpLen} bytes` },
              { name: "Checksum", value: `0x${udpChecksum.toString(16).padStart(4, "0")}` },
            ],
          });

          // 6. DNS Layer (Port 53)
          if ((srcPort === 53 || dstPort === 53) && transportLen >= 20) {
            proto = "DNS";
            const dnsOffset = transportOffset + 8;
            const txId = rawData.readUInt16BE(dnsOffset);
            const flags = rawData.readUInt16BE(dnsOffset + 2);
            const isResponse = (flags & 0x8000) !== 0;
            const qCount = rawData.readUInt16BE(dnsOffset + 4);
            const ansCount = rawData.readUInt16BE(dnsOffset + 6);

            const { domain, nextOffset } = parseDnsDomain(rawData, dnsOffset + 12);
            let answerIpStr = "";

            if (isResponse && ansCount > 0 && nextOffset + 14 <= rawData.length) {
              // Answer starts after Question (which has QType 2 bytes + QClass 2 bytes)
              const ansStart = nextOffset + 4;
              if (ansStart + 16 <= rawData.length) {
                const ansType = rawData.readUInt16BE(ansStart + 2);
                if (ansType === 1) { // Type A
                  answerIpStr = formatIp(rawData, ansStart + 12);
                }
              }
            }

            if (isResponse) {
              info = `Standard query response 0x${txId.toString(16).padStart(4, "0")} A ${domain || "unknown"}${answerIpStr ? ` A ${answerIpStr}` : ""}`;
            } else {
              info = `Standard query 0x${txId.toString(16).padStart(4, "0")} A ${domain || "unknown"}`;
            }

            layers.push({
              name: "dns",
              title: `Domain Name System (${isResponse ? "response" : "query"})`,
              fields: [
                { name: "Transaction ID", value: `0x${txId.toString(16).padStart(4, "0")}` },
                { name: "Flags", value: `0x${flags.toString(16).padStart(4, "0")} (${isResponse ? "Response" : "Standard query"})` },
                { name: "Questions", value: qCount },
                { name: "Answer RRs", value: ansCount },
                { name: "Query Name", value: domain || "<none>" },
                { name: "Query Type", value: "A (Host Address) (1)" },
                ...(answerIpStr ? [{ name: "Resolved Answer IP", value: answerIpStr }] : []),
              ],
            });
          }
        }

        // 7. TCP Layer
        else if (ipProto === 6 && transportLen >= 20) {
          const srcPort = rawData.readUInt16BE(transportOffset);
          const dstPort = rawData.readUInt16BE(transportOffset + 2);
          const seqNum = rawData.readUInt32BE(transportOffset + 4);
          const ackNum = rawData.readUInt32BE(transportOffset + 8);
          const dataOffset = ((rawData[transportOffset + 12] >> 4) & 0x0f) * 4;
          const flagsByte = rawData[transportOffset + 13];

          const syn = (flagsByte & 0x02) !== 0;
          const ack = (flagsByte & 0x10) !== 0;
          const fin = (flagsByte & 0x01) !== 0;
          const rst = (flagsByte & 0x04) !== 0;
          const psh = (flagsByte & 0x08) !== 0;

          const windowSize = rawData.readUInt16BE(transportOffset + 14);
          const tcpChecksum = rawData.readUInt16BE(transportOffset + 16);

          const flagList: string[] = [];
          if (syn) flagList.push("SYN");
          if (ack) flagList.push("ACK");
          if (fin) flagList.push("FIN");
          if (rst) flagList.push("RST");
          if (psh) flagList.push("PSH");

          const flagStr = flagList.length > 0 ? `[${flagList.join(", ")}]` : "[]";
          const payloadLen = Math.max(0, transportLen - dataOffset);

          info = `${srcPort} → ${dstPort} ${flagStr} Seq=${seqNum} Ack=${ackNum} Win=${windowSize} Len=${payloadLen}`;

          layers.push({
            name: "tcp",
            title: `Transmission Control Protocol, Src Port: ${srcPort}, Dst Port: ${dstPort}, Seq: ${seqNum}, Ack: ${ackNum}`,
            fields: [
              { name: "Source Port", value: srcPort },
              { name: "Destination Port", value: dstPort },
              { name: "Sequence Number (raw)", value: seqNum },
              { name: "Acknowledgment Number (raw)", value: ackNum },
              { name: "Header Length", value: `${dataOffset} bytes` },
              { name: "Flags", value: `0x${flagsByte.toString(16).padStart(3, "0")} (${flagStr})` },
              { name: "  ...0 0010 = Syn", value: syn ? 1 : 0 },
              { name: "  ...1 0000 = Acknowledgment", value: ack ? 1 : 0 },
              { name: "  .... 0001 = Fin", value: fin ? 1 : 0 },
              { name: "  .... 0100 = Reset", value: rst ? 1 : 0 },
              { name: "  .... 1000 = Push", value: psh ? 1 : 0 },
              { name: "Window Size", value: windowSize },
              { name: "Checksum", value: `0x${tcpChecksum.toString(16).padStart(4, "0")}` },
              { name: "TCP Payload Length", value: `${payloadLen} bytes` },
            ],
          });

          // 8. HTTP / Application Layer
          if (payloadLen > 0) {
            const payloadBuf = rawData.subarray(transportOffset + dataOffset);
            const payloadStr = payloadBuf.toString("utf-8");

            if (payloadStr.startsWith("GET ") || payloadStr.startsWith("POST ") || payloadStr.startsWith("HTTP/")) {
              proto = "HTTP";
              const firstLine = payloadStr.split("\r\n")[0];
              info = firstLine;

              layers.push({
                name: "http",
                title: `Hypertext Transfer Protocol (${firstLine})`,
                fields: [
                  { name: "Request/Response Line", value: firstLine },
                  { name: "Payload Preview", value: payloadStr.slice(0, 120) },
                ],
              });
            }
          }
        }
      }
    }

    protocolsSet.add(proto);

    const summary: PacketSummary = {
      number: raw.number,
      time: timeStr,
      timeRelative: timeDelta,
      source: srcIp !== "-" ? srcIp : srcMac,
      destination: dstIp !== "-" ? dstIp : dstMac,
      protocol: proto,
      length: rawData.length,
      info,
    };

    summaries.push(summary);

    const rawHex = Array.from(rawData).map((b) => b.toString(16).padStart(2, "0")).join(" ");
    let rawAscii = "";
    for (let i = 0; i < rawData.length; i++) {
      const b = rawData[i];
      rawAscii += (b >= 32 && b <= 126) ? String.fromCharCode(b) : ".";
    }

    details.push({
      ...summary,
      layers,
      rawHex,
      rawAscii,
      rawBytes: Array.from(rawData),
      hexDumpLines: parseHexDumpLines(rawData),
    });
  }

  return {
    summaries,
    details,
    metadata: {
      mission_id: 1,
      filename: "capture.pcapng",
      packet_count: rawPackets.length,
      file_size_bytes: buf.length,
      protocols: Array.from(protocolsSet),
    },
  };
}

/**
 * Filter Evaluator supporting Wireshark training display filters:
 * - icmp
 * - dns
 * - tcp
 * - udp
 * - http
 * - ip.addr == <ip>
 * - ip.src == <ip>
 * - ip.dst == <ip>
 * - tcp.flags.syn == 1 / 0
 * - tcp.flags.ack == 1 / 0
 * - tcp.port == <port>
 * - udp.port == <port>
 * - frame.number == <num>
 * - Combinations using && or ||
 */
export function evaluateFilter(filterStr: string, details: PacketDetail[]): { matched: PacketDetail[]; isValid: boolean; error?: string } {
  const trimmed = filterStr.trim();
  if (!trimmed) {
    return { matched: details, isValid: true };
  }

  // Check supported tokens
  const supportedKeywords = [
    "icmp", "dns", "tcp", "udp", "http", "arp",
    "ip.addr", "ip.src", "ip.dst",
    "tcp.flags.syn", "tcp.flags.ack",
    "tcp.port", "udp.port", "frame.number",
    "&&", "and", "||", "or", "==", "!=", "1", "0"
  ];

  // Tokenize basic expressions
  const tokens = trimmed.toLowerCase().split(/\s+/);
  for (const t of tokens) {
    const base = t.replace(/[=!()]/g, "");
    if (!base) continue;
    // Check if it looks like an IP address, number, or supported keyword
    const isIp = /^(\d{1,3}\.){3}\d{1,3}$/.test(base);
    const isNum = /^\d+$/.test(base);
    const isKeyword = supportedKeywords.some((k) => k.toLowerCase() === base);

    if (!isIp && !isNum && !isKeyword) {
      return {
        matched: [],
        isValid: false,
        error: `FILTER NOT SUPPORTED\n\nThis training analyzer currently supports:\nicmp\ndns\ntcp\nudp\nip.addr\nip.src\nip.dst\ntcp.flags.syn\ntcp.flags.ack\ntcp.port\nudp.port`,
      };
    }
  }

  // Parse condition checks
  const matches = details.filter((pkt) => {
    return testPacketAgainstFilter(trimmed.toLowerCase(), pkt);
  });

  return { matched: matches, isValid: true };
}

function testPacketAgainstFilter(f: string, pkt: PacketDetail): boolean {
  // Handle '&&' / 'and'
  if (f.includes("&&") || f.includes(" and ")) {
    const parts = f.split(/&&|\band\b/).map((s) => s.trim());
    return parts.every((p) => testSingleClause(p, pkt));
  }

  // Handle '||' / 'or'
  if (f.includes("||") || f.includes(" or ")) {
    const parts = f.split(/\|\||\bor\b/).map((s) => s.trim());
    return parts.some((p) => testSingleClause(p, pkt));
  }

  return testSingleClause(f, pkt);
}

function testSingleClause(clause: string, pkt: PacketDetail): boolean {
  const c = clause.trim();

  // Simple protocol filters
  if (c === "icmp") return pkt.protocol.toLowerCase() === "icmp";
  if (c === "dns") return pkt.protocol.toLowerCase() === "dns";
  if (c === "tcp") return pkt.protocol.toLowerCase() === "tcp" || pkt.protocol.toLowerCase() === "http";
  if (c === "udp") return pkt.protocol.toLowerCase() === "udp" || pkt.protocol.toLowerCase() === "dns";
  if (c === "http") return pkt.protocol.toLowerCase() === "http";

  // ip.src == <ip>
  const ipSrcMatch = c.match(/^ip\.src\s*==\s*([0-9.]+)/);
  if (ipSrcMatch) {
    return pkt.source.toLowerCase() === ipSrcMatch[1].toLowerCase();
  }

  // ip.dst == <ip>
  const ipDstMatch = c.match(/^ip\.dst\s*==\s*([0-9.]+)/);
  if (ipDstMatch) {
    return pkt.destination.toLowerCase() === ipDstMatch[1].toLowerCase();
  }

  // ip.addr == <ip>
  const ipAddrMatch = c.match(/^ip\.addr\s*==\s*([0-9.]+)/);
  if (ipAddrMatch) {
    const target = ipAddrMatch[1].toLowerCase();
    return pkt.source.toLowerCase() === target || pkt.destination.toLowerCase() === target;
  }

  // tcp.flags.syn == 1 / 0
  const tcpSynMatch = c.match(/^tcp\.flags\.syn\s*==\s*([01])/);
  if (tcpSynMatch) {
    const expectSyn = tcpSynMatch[1] === "1";
    const tcpLayer = pkt.layers.find((l) => l.name === "tcp");
    if (!tcpLayer) return false;
    const synField = tcpLayer.fields.find((f) => f.name.includes("Syn"));
    const isSyn = synField && synField.value === 1;
    return isSyn === expectSyn;
  }

  // tcp.flags.ack == 1 / 0
  const tcpAckMatch = c.match(/^tcp\.flags\.ack\s*==\s*([01])/);
  if (tcpAckMatch) {
    const expectAck = tcpAckMatch[1] === "1";
    const tcpLayer = pkt.layers.find((l) => l.name === "tcp");
    if (!tcpLayer) return false;
    const ackField = tcpLayer.fields.find((f) => f.name.includes("Acknowledgment"));
    const isAck = ackField && ackField.value === 1;
    return isAck === expectAck;
  }

  // tcp.port == <port>
  const tcpPortMatch = c.match(/^tcp\.port\s*==\s*(\d+)/);
  if (tcpPortMatch) {
    const port = Number(tcpPortMatch[1]);
    const tcpLayer = pkt.layers.find((l) => l.name === "tcp");
    if (!tcpLayer) return false;
    const src = tcpLayer.fields.find((f) => f.name === "Source Port")?.value;
    const dst = tcpLayer.fields.find((f) => f.name === "Destination Port")?.value;
    return Number(src) === port || Number(dst) === port;
  }

  // udp.port == <port>
  const udpPortMatch = c.match(/^udp\.port\s*==\s*(\d+)/);
  if (udpPortMatch) {
    const port = Number(udpPortMatch[1]);
    const udpLayer = pkt.layers.find((l) => l.name === "udp");
    if (!udpLayer) return false;
    const src = udpLayer.fields.find((f) => f.name === "Source Port")?.value;
    const dst = udpLayer.fields.find((f) => f.name === "Destination Port")?.value;
    return Number(src) === port || Number(dst) === port;
  }

  // frame.number == <num>
  const frameMatch = c.match(/^frame\.number\s*==\s*(\d+)/);
  if (frameMatch) {
    return pkt.number === Number(frameMatch[1]);
  }

  return false;
}
