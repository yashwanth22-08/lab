const fs = require('fs');
const { parsePcap, MISSION_PCAP_MAP } = require('./lib/pcap/parser');

for (let id = 1; id <= 5; id++) {
  const meta = MISSION_PCAP_MAP[id];
  const buf = fs.readFileSync(meta.relPath);
  const { summaries, details } = parsePcap(buf);
  console.log(`Mission ${id} (${meta.filename}): parsed ${summaries.length} packets.`);
  console.log(`  Sample packet 1: #${summaries[0].number} ${summaries[0].protocol} ${summaries[0].source} -> ${summaries[0].destination} (${summaries[0].info})`);
}
