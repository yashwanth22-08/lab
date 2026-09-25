from pydantic import BaseModel, Field
from typing import List, Optional, Any, Union

class PacketSummary(BaseModel):
    number: int
    time: str
    timeRelative: float
    source: str
    destination: str
    protocol: str
    length: int
    info: str

class LayerField(BaseModel):
    name: str
    value: Union[str, int, float]
    desc: Optional[str] = None

class PacketLayer(BaseModel):
    name: str
    title: str
    fields: List[LayerField]

class HexDumpLine(BaseModel):
    offset: str
    hex: List[str]
    ascii: str

class PacketDetail(PacketSummary):
    layers: List[PacketLayer]
    rawHex: str
    rawAscii: str
    rawBytes: List[int]
    hexDumpLines: List[HexDumpLine]

class CaptureMetadata(BaseModel):
    mission_id: int
    filename: str
    packet_count: int
    file_size_bytes: int
    protocols: List[str]

class FilterRequest(BaseModel):
    filter: Optional[str] = ""

class FilterResponse(BaseModel):
    filter: str
    total_packets: int
    matched_count: int
    matched_packet_numbers: List[int]
    packets: List[PacketSummary]
