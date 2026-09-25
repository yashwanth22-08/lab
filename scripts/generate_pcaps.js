const fs = require('fs');
const path = require('path');

const dirs = [
  'public/pcaps/mission-01',
  'public/pcaps/mission-02',
  'public/pcaps/mission-03',
  'public/pcaps/mission-04',
  'public/pcaps/mission-05',
];

dirs.forEach(d => {
  fs.mkdirSync(d, { recursive: true });
});

// Create basic standard PCAP header (24 bytes)
// Magic: 0xa1b2c3d4, Major: 2, Minor: 4, TZ: 0, Sigfigs: 0, Snaplen: 65535, Linktype: 1 (Ethernet)
function createPcapBuffer(packets = []) {
  const globalHeader = Buffer.alloc(24);
  globalHeader.writeUInt32LE(0xa1b2c3d4, 0); // Magic
  globalHeader.writeUInt16LE(2, 4);          // Major
  globalHeader.writeUInt16LE(4, 6);          // Minor
  globalHeader.writeInt32LE(0, 8);           // TZ
  globalHeader.writeUInt32LE(0, 12);         // Sigfigs
  globalHeader.writeUInt32LE(65535, 16);      // Snaplen
  globalHeader.writeUInt32LE(1, 20);         // Linktype: Ethernet (1)

  const packetBuffers = packets.map(pkt => {
    const pktHeader = Buffer.alloc(16);
    const tsSec = Math.floor(Date.now() / 1000);
    pktHeader.writeUInt32LE(tsSec, 0);       // Timestamp seconds
    pktHeader.writeUInt32LE(0, 4);           // Timestamp microseconds
    pktHeader.writeUInt32LE(pkt.length, 8);  // Captured length
    pktHeader.writeUInt32LE(pkt.length, 12); // Original length
    return Buffer.concat([pktHeader, pkt]);
  });

  return Buffer.concat([globalHeader, ...packetBuffers]);
}

// Generate simple mock Ethernet + IP frames
function createFrame(srcIp, dstIp, protoNum, payload = Buffer.from('')) {
  // Ethernet Header (14 bytes): Dst MAC (6), Src MAC (6), Type 0x0800 (IPv4)
  const eth = Buffer.from([
    0x00, 0x11, 0x22, 0x33, 0x44, 0x55, // Dst MAC
    0x00, 0xaa, 0xbb, 0xcc, 0xdd, 0xee, // Src MAC
    0x08, 0x00                          // IPv4
  ]);

  // IP Header (20 bytes)
  const ip = Buffer.alloc(20);
  ip[0] = 0x45; // Version 4, IHL 5
  ip[1] = 0x00; // DSCP / ECN
  const totalLength = 20 + payload.length;
  ip.writeUInt16BE(totalLength, 2);
  ip.writeUInt16BE(0x1234, 4); // ID
  ip.writeUInt16BE(0x4000, 6); // Flags: Don't Fragment
  ip[8] = 64;   // TTL
  ip[9] = protoNum; // Protocol (1 = ICMP, 6 = TCP, 17 = UDP)
  ip.writeUInt16BE(0, 10); // Checksum (0 for lab simplicity)

  const parseIp = str => str.split('.').map(Number);
  const src = parseIp(srcIp);
  const dst = parseIp(dstIp);
  ip[12] = src[0]; ip[13] = src[1]; ip[14] = src[2]; ip[15] = src[3];
  ip[16] = dst[0]; ip[17] = dst[1]; ip[18] = dst[2]; ip[19] = dst[3];

  return Buffer.concat([eth, ip, payload]);
}

// Write the 5 sample PCAP captures
// Mission 1: DNS between 192.168.1.10 and 8.8.8.8
const m1 = createPcapBuffer([
  createFrame('192.168.1.10', '8.8.8.8', 17, Buffer.from('DNS_QUERY_TELEMETRY')),
]);
fs.writeFileSync('public/pcaps/mission-01/packet-radar.pcapng', m1);

// Mission 2: ICMP from 192.168.1.45
const m2 = createPcapBuffer([
  createFrame('192.168.1.45', '192.168.1.1', 1, Buffer.from([0x08, 0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01])), // ICMP Echo Request
]);
fs.writeFileSync('public/pcaps/mission-02/protocol-hunt.pcapng', m2);

// Mission 3: DNS response with 10.240.12.88
const m3 = createPcapBuffer([
  createFrame('8.8.8.8', '192.168.1.10', 17, Buffer.from('update-server.cyberlab.internal:10.240.12.88')),
]);
fs.writeFileSync('public/pcaps/mission-03/dns-detective.pcapng', m3);

// Mission 4: TCP SYN to Port 443
const tcpSyn = Buffer.alloc(20);
tcpSyn.writeUInt16BE(54321, 0); // Src Port
tcpSyn.writeUInt16BE(443, 2);   // Dst Port: 443
tcpSyn[12] = 0x50; // Header length
tcpSyn[13] = 0x02; // SYN flag
const m4 = createPcapBuffer([
  createFrame('192.168.1.10', '10.0.0.1', 6, tcpSyn),
]);
fs.writeFileSync('public/pcaps/mission-04/tcp-tracker.pcapng', m4);

// Mission 5: Suspicious stream containing flag
const tcpData = Buffer.concat([
  Buffer.from([0x20, 0xfb, 0x20, 0xfb, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x50, 0x18, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00]),
  Buffer.from('EXFILTRATED_PAYLOAD_DATA: FLAG{PACKET_MASTER_HUNTER_2026}\n')
]);
const m5 = createPcapBuffer([
  createFrame('192.168.1.10', '198.51.100.25', 6, tcpData),
]);
fs.writeFileSync('public/pcaps/mission-05/suspicious-packet.pcapng', m5);

console.log('PCAP files generated successfully in public/pcaps/');
