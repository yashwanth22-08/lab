export interface PacketSummary {
  number: number;
  time: string;
  timeRelative: number;
  source: string;
  destination: string;
  protocol: string;
  length: number;
  info: string;
}

export interface LayerField {
  name: string;
  value: string | number;
  desc?: string;
  highlightOffset?: [number, number]; // [startByte, length]
}

export interface PacketLayer {
  name: string;
  title: string;
  expanded?: boolean;
  fields: LayerField[];
}

export interface PacketDetail {
  number: number;
  time: string;
  timeRelative: number;
  source: string;
  destination: string;
  protocol: string;
  length: number;
  info: string;
  layers: PacketLayer[];
  rawHex: string;
  rawAscii: string;
  rawBytes: number[];
  hexDumpLines: HexDumpLine[];
}

export interface HexDumpLine {
  offset: string;
  hex: string[];
  ascii: string;
}

export interface CaptureMetadata {
  mission_id: number;
  filename: string;
  packet_count: number;
  file_size_bytes: number;
  protocols: string[];
}

export interface FilterResult {
  filter: string;
  total_packets: number;
  matched_count: number;
  matched_packet_numbers: number[];
  packets: PacketSummary[];
}
